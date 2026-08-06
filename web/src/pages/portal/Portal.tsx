import { useState } from 'react';
import { api } from '../../lib/api';
import { date, money } from '../../lib/format';
import { useAsync } from '../../lib/useAsync';
import { TopBar } from '../../components/TopBar';
import { Notice, Spinner, StatusPill } from '../../components/ui';
import type { Invoice, PortalAccount, Subscription } from '../../lib/types';

export function Portal() {
  const { data, error, loading } = useAsync(async () => {
    const [account, subs, invoices] = await Promise.all([
      api<PortalAccount>('/portal/account'),
      api<Subscription[]>('/portal/subscriptions'),
      api<Invoice[]>('/portal/invoices'),
    ]);
    return { account, subs, invoices };
  });
  const [err, setErr] = useState('');

  async function manageBilling() {
    setErr('');
    try {
      const { url } = await api<{ url: string }>('/portal/billing-portal', { method: 'POST' });
      location.href = url;
    } catch (ex) {
      setErr((ex as Error).message);
    }
  }

  return (
    <>
      <TopBar brand="My Account" />
      <main>
        {loading ? (
          <Spinner />
        ) : error ? (
          <Notice kind="err">{error}</Notice>
        ) : data ? (
          <>
            <h1 className="page-title">My Account</h1>
            <Notice kind="err">{err}</Notice>

            <section>
              <h2 className="section">Account</h2>
              <div className="panel">
                <div className="row" style={{ alignItems: 'flex-start' }}>
                  <div className="field">
                    <label>Name</label>
                    <div>{data.account.name}</div>
                  </div>
                  <div className="field">
                    <label>Company</label>
                    <div>{data.account.companyName || '—'}</div>
                  </div>
                  <div className="field">
                    <label>Email</label>
                    <div>{data.account.email}</div>
                  </div>
                  <div className="field">
                    <label>Status</label>
                    <div>
                      <StatusPill status={data.account.status} />
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: 14 }}>
                  {data.account.billingConnected ? (
                    <button onClick={manageBilling}>Manage billing &amp; payment method</button>
                  ) : (
                    <span className="pill">Billing not set up yet — contact support</span>
                  )}
                </div>
              </div>
            </section>

            <section style={{ marginTop: 30 }}>
              <h2 className="section">My subscriptions</h2>
              <table>
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Amount</th>
                    <th>Renews</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.subs.length ? (
                    data.subs.map((s) => (
                      <tr key={s.id}>
                        <td>{s.plan.name}</td>
                        <td>{money(s.plan.amountCents, s.plan.currency)}</td>
                        <td>{date(s.currentPeriodEnd)}</td>
                        <td>
                          <StatusPill status={s.status} />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="empty" colSpan={4}>
                        No subscriptions.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            <section style={{ marginTop: 30 }}>
              <h2 className="section">Invoices</h2>
              <table>
                <thead>
                  <tr>
                    <th>Number</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.invoices.length ? (
                    data.invoices.map((i) => (
                      <tr key={i.id}>
                        <td>
                          <code>{i.number}</code>
                        </td>
                        <td>{date(i.issueDate)}</td>
                        <td>{money(i.totalCents, i.currency)}</td>
                        <td>
                          <StatusPill status={i.status} />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="empty" colSpan={4}>
                        No invoices yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </>
        ) : null}
      </main>
    </>
  );
}
