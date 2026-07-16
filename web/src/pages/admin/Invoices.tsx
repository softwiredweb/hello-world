import { useState } from 'react';
import { api } from '../../lib/api';
import { date, money } from '../../lib/format';
import { useAsync } from '../../lib/useAsync';
import { Notice, Spinner, StatusPill } from '../../components/ui';
import type { Invoice } from '../../lib/types';

export function Invoices() {
  const { data, error, loading, reload } = useAsync(() => api<Invoice[]>('/billing/invoices'));
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const runMonthly = async () => {
    setErr('');
    setBusy(true);
    try {
      const r = await api<{ invoiceIds: string[] }>('/billing/run-monthly', { method: 'POST' });
      setMsg(`Monthly run complete: ${r.invoiceIds.length} invoice(s) created.`);
      setTimeout(() => setMsg(''), 5000);
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
        <h1 className="page-title" style={{ margin: 0 }}>
          Invoices
        </h1>
        <button className="small" onClick={runMonthly} disabled={busy}>
          {busy ? 'Running…' : 'Run monthly billing'}
        </button>
      </div>
      <Notice kind="ok">{msg}</Notice>
      <Notice kind="err">{err}</Notice>

      {loading ? (
        <Spinner />
      ) : error ? (
        <Notice kind="err">{error}</Notice>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Number</th>
              <th>Client</th>
              <th>Date</th>
              <th>Total</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {data && data.length ? (
              data.map((i) => (
                <tr key={i.id}>
                  <td>
                    <code>{i.number}</code>
                  </td>
                  <td>{i.client?.name ?? '—'}</td>
                  <td>{date(i.issueDate)}</td>
                  <td>{money(i.totalCents, i.currency)}</td>
                  <td>
                    <StatusPill status={i.status} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="empty" colSpan={5}>
                  No invoices yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </>
  );
}
