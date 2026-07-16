import { useState } from 'react';
import { api } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import { LinkedPill, Notice, Spinner, StatusPill } from '../../components/ui';
import type { Client } from '../../lib/types';

export function Clients() {
  const { data, error, loading, reload } = useAsync(() => api<Client[]>('/clients'));
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [invite, setInvite] = useState('');

  function flash(m: string) {
    setMsg(m);
    setErr('');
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

  const addClient = (e: React.FormEvent) => {
    e.preventDefault();
    return run(async () => {
      await api('/clients', {
        method: 'POST',
        body: { name, email, companyName: company || undefined },
      });
      setName('');
      setEmail('');
      setCompany('');
      flash('Client added.');
      reload();
    });
  };

  const syncStripe = (id: string) =>
    run(async () => {
      await api(`/clients/${id}/sync-stripe`, { method: 'POST' });
      flash('Client synced to Stripe.');
      reload();
    });

  const sendInvite = (id: string) =>
    run(async () => {
      const { inviteUrl } = await api<{ inviteUrl: string }>(`/clients/${id}/invite`, {
        method: 'POST',
      });
      setInvite(location.origin + inviteUrl);
    });

  const genInvoice = (clientId: string) =>
    run(async () => {
      await api('/billing/invoices/generate', { method: 'POST', body: { clientId } });
      flash('Invoice generated.');
    });

  return (
    <>
      <h1 className="page-title">Clients</h1>
      <Notice kind="ok">{msg}</Notice>
      <Notice kind="err">{err}</Notice>

      {invite && (
        <div className="notice ok">
          Invite link (send to the client):{' '}
          <code>{invite}</code>{' '}
          <button
            className="small ghost"
            onClick={() => navigator.clipboard?.writeText(invite).then(() => flash('Copied.'))}
          >
            Copy
          </button>{' '}
          <button className="small ghost" onClick={() => setInvite('')}>
            Dismiss
          </button>
        </div>
      )}

      <div className="panel" style={{ marginBottom: 18 }}>
        <form className="row" onSubmit={addClient}>
          <div className="field">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label>Company</label>
            <input value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
          <button type="submit">Add client</button>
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
              <th>Email</th>
              <th>Status</th>
              <th>Stripe</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {data && data.length ? (
              data.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email}</td>
                  <td>
                    <StatusPill status={c.status} />
                  </td>
                  <td>
                    <LinkedPill linked={Boolean(c.stripeCustomerId)} />
                  </td>
                  <td>
                    <div className="actions">
                      <button className="small ghost" onClick={() => syncStripe(c.id)}>
                        Sync Stripe
                      </button>
                      <button className="small ghost" onClick={() => sendInvite(c.id)}>
                        Invite
                      </button>
                      <button className="small ghost" onClick={() => genInvoice(c.id)}>
                        Invoice
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="empty" colSpan={5}>
                  No clients yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </>
  );
}
