import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { useAsync } from '../../lib/useAsync';
import { Notice, Spinner } from '../../components/ui';
import type { ReportSummary } from '../../lib/types';

export function Dashboard() {
  const { data, error, loading } = useAsync(() => api<ReportSummary>('/reports/summary'));

  if (loading) return <Spinner />;
  if (error) return <Notice kind="err">{error}</Notice>;
  if (!data) return null;

  const cards: [string, string | number][] = [
    ['MRR', money(data.mrrCents)],
    ['ARR', money(data.arrCents)],
    ['Active clients', data.activeClients],
    ['Active subscriptions', data.activeSubscriptions],
    ['Collected', money(data.collectedCents)],
    ['Outstanding', money(data.outstandingCents)],
  ];

  return (
    <>
      <h1 className="page-title">Dashboard</h1>
      <div className="cards">
        {cards.map(([label, value]) => (
          <div className="card" key={label}>
            <div className="label">{label}</div>
            <div className="value">{value}</div>
          </div>
        ))}
      </div>
    </>
  );
}
