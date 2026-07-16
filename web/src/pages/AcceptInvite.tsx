import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../auth/AuthContext';
import { Notice } from '../components/ui';

export function AcceptInvite() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const { refresh } = useAuth();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(token ? '' : 'Missing invite token.');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api('/auth/accept-invite', {
        method: 'POST',
        redirectOn401: false,
        body: { token, password },
      });
      await refresh();
      navigate('/portal', { replace: true });
    } catch (ex) {
      setError((ex as Error).message || 'Could not set password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="center">
      <div className="panel auth-card">
        <h1>Welcome</h1>
        <div className="sub">Set a password to activate your account</div>
        <Notice kind="err">{error}</Notice>
        <form onSubmit={onSubmit}>
          <div className="field">
            <label>New password</label>
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Confirm password</label>
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={busy || !token} style={{ width: '100%' }}>
            {busy ? 'Activating…' : 'Activate account'}
          </button>
        </form>
      </div>
    </div>
  );
}
