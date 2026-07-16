import { useState } from 'react';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { useAsync } from '../../lib/useAsync';
import { Notice, Spinner, StatusPill } from '../../components/ui';
import type { Client, Plan, Subscription } from '../../lib/types';

export function Subscriptions() {
  const { data, error, loading, reload } = useAsync(async () => {
    const [subs, clients, plans] = await Promise.all([
      api<Subscription[]>('/subscriptions'),
      api<Client[]>('/clients'),
      api<Plan[]>('/plans'),
    ]);
    return { subs, clients, plans };
  });

  const [clientId, setClientId] = useState('');
  const [planId, setPlanId] = useState('');
  const [syncStripe, setSyncStripe] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await api('/subscriptions', {
        method: 'POST',
        body: {
          clientId: clientId || data?.clients[0]?.id,
          planId: planId || data?.plans[0]?.id,
          syncStripe,
        },
      });
      setMsg('Subscription created.');
      setTimeout(() => setMsg(''), 4000);
      reload();
    } catch (ex) {
      setErr((ex as Error).message);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <Notice kind="err">{error}</Notice>;

  return (
    <>
      <h1 className="page-title">Subscriptions</h1>
      <Notice kind="ok">{msg}</Notice>
      <Notice kind="err">{err}</Notice>

      <div className="panel" style={{ marginBottom: 18 }}>
        <form className="row" onSubmit={create}>
          <div className="field">
            <label>Client</label>
            <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
              {data?.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Plan</label>
            <select value={planId} onChange={(e) => setPlanId(e.target.value)}>
              {data?.plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {money(p.amountCents, p.currency)}
                </option>
              ))}
            </select>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 0 }}>
            <input
              type="checkbox"
              style={{ width: 'auto' }}
              checked={syncStripe}
              onChange={(e) => setSyncStripe(e.target.checked)}
            />
            Charge via Stripe
          </label>
          <button type="submit" disabled={!data?.clients.length || !data?.plans.length}>
            Subscribe
          </button>
        </form>
      </div>

      <table>
        <thead>
          <tr>
            <th>Client</th>
            <th>Plan</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {data && data.subs.length ? (
            data.subs.map((s) => (
              <tr key={s.id}>
                <td>{s.client?.name ?? '—'}</td>
                <td>{s.plan?.name ?? '—'}</td>
                <td>{money(s.plan?.amountCents, s.plan?.currency)}</td>
                <td>
                  <StatusPill status={s.status} />
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="empty" colSpan={4}>
                No subscriptions yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
