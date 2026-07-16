import { useState } from 'react';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { useAsync } from '../../lib/useAsync';
import { LinkedPill, Notice, Spinner } from '../../components/ui';
import type { Plan } from '../../lib/types';

export function Plans() {
  const { data, error, loading, reload } = useAsync(() => api<Plan[]>('/plans'));
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [interval, setInterval] = useState<'MONTH' | 'YEAR'>('MONTH');

  function flash(m: string) {
    setMsg(m);
    setTimeout(() => setMsg(''), 4000);
  }
  async function run(fn: () => Promise<void>) {
    try {
      setErr('');
      await fn();
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const addPlan = (e: React.FormEvent) => {
    e.preventDefault();
    return run(async () => {
      await api('/plans', {
        method: 'POST',
        body: { name, amountCents: Math.round(parseFloat(amount) * 100), interval },
      });
      setName('');
      setAmount('');
      flash('Plan added.');
      reload();
    });
  };

  const syncStripe = (id: string) =>
    run(async () => {
      await api(`/plans/${id}/sync-stripe`, { method: 'POST' });
      flash('Plan synced to Stripe.');
      reload();
    });

  return (
    <>
      <h1 className="page-title">Plans</h1>
      <Notice kind="ok">{msg}</Notice>
      <Notice kind="err">{err}</Notice>

      <div className="panel" style={{ marginBottom: 18 }}>
        <form className="row" onSubmit={addPlan}>
          <div className="field">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field" style={{ flex: '0 0 150px' }}>
            <label>Price (USD)</label>
            <input
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="field" style={{ flex: '0 0 130px' }}>
            <label>Interval</label>
            <select value={interval} onChange={(e) => setInterval(e.target.value as 'MONTH' | 'YEAR')}>
              <option value="MONTH">Monthly</option>
              <option value="YEAR">Yearly</option>
            </select>
          </div>
          <button type="submit">Add plan</button>
        </form>
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <Notice kind="err">{error}</Notice>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Amount</th>
              <th>Interval</th>
              <th>Stripe</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data && data.length ? (
              data.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{money(p.amountCents, p.currency)}</td>
                  <td>{p.interval}</td>
                  <td>
                    <LinkedPill linked={Boolean(p.stripePriceId)} />
                  </td>
                  <td>
                    <button className="small ghost" onClick={() => syncStripe(p.id)}>
                      Sync Stripe
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="empty" colSpan={5}>
                  No plans yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </>
  );
}
