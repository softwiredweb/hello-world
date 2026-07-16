import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

export function TopBar({ brand, nav }: { brand: string; nav?: NavItem[] }) {
  const { me, logout } = useAuth();
  const navigate = useNavigate();

  async function onLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topbar">
      <span className="brand">{brand}</span>
      {nav && (
        <nav>
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      )}
      <span className="spacer" />
      <span className="who">{me?.email}</span>
      <button className="ghost small" onClick={onLogout}>
        Sign out
      </button>
    </header>
  );
}
