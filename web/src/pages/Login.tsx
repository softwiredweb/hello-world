import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Notice } from '../components/ui';

export function Login() {
  const { me, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Already signed in → go to the right home.
  useEffect(() => {
    if (me) navigate(me.role === 'ADMIN' ? '/' : '/portal', { replace: true });
  }, [me, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'ADMIN' ? '/' : '/portal', { replace: true });
    } catch (ex) {
      setError((ex as Error).message || 'Sign in failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="center">
      <div className="panel auth-card">
        <h1>WordPress Billing</h1>
        <div className="sub">Sign in to your account</div>
        <Notice kind="err">{error}</Notice>
        <form onSubmit={onSubmit}>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
