// Shared front-end helpers for all portal pages.

/** Call the JSON API. Redirects to /login on 401 unless disabled. */
async function api(path, { method = 'GET', body, redirectOn401 = true } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && redirectOn401) {
    location.href = '/login';
    throw new Error('unauthenticated');
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && data.error) || res.statusText);
  return data;
}

/** Format integer cents as currency. */
function money(cents, currency = 'usd') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: (currency || 'usd').toUpperCase(),
  }).format((cents || 0) / 100);
}

/** Gate a page to a role; redirect to the right home if it doesn't match. */
async function requireRole(role) {
  const me = await api('/auth/me');
  if (me.role !== role) {
    location.href = me.role === 'ADMIN' ? '/' : '/portal';
    throw new Error('wrong-role');
  }
  return me;
}

async function logout() {
  try {
    await api('/auth/logout', { method: 'POST', redirectOn401: false });
  } finally {
    location.href = '/login';
  }
}

function esc(s) {
  return String(s == null ? '' : s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}

function statusPill(status) {
  const good = ['ACTIVE', 'PAID', 'SUCCEEDED'];
  const bad = ['PAST_DUE', 'FAILED', 'UNCOLLECTIBLE', 'CANCELED'];
  const cls = good.includes(status) ? 'good' : bad.includes(status) ? 'bad' : '';
  return `<span class="pill ${cls}">${esc(status)}</span>`;
}
