const GOOD = ['ACTIVE', 'PAID', 'SUCCEEDED'];
const BAD = ['PAST_DUE', 'FAILED', 'UNCOLLECTIBLE', 'CANCELED'];

export function StatusPill({ status }: { status: string }) {
  const cls = GOOD.includes(status) ? 'good' : BAD.includes(status) ? 'bad' : '';
  return <span className={`pill ${cls}`}>{status}</span>;
}

export function LinkedPill({ linked }: { linked: boolean }) {
  return linked ? <span className="pill good">linked</span> : <span className="pill">—</span>;
}

export function Notice({ kind, children }: { kind: 'ok' | 'err'; children: React.ReactNode }) {
  if (!children) return null;
  return <div className={`notice ${kind}`}>{children}</div>;
}

export function Spinner() {
  return <div className="spinner">Loading…</div>;
}
