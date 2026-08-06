import { Outlet } from 'react-router-dom';
import { TopBar } from '../../components/TopBar';

const NAV = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/clients', label: 'Clients' },
  { to: '/plans', label: 'Plans' },
  { to: '/subscriptions', label: 'Subscriptions' },
  { to: '/invoices', label: 'Invoices' },
];

export function AdminLayout() {
  return (
    <>
      <TopBar brand="WP Billing · Admin" nav={NAV} />
      <main>
        <Outlet />
      </main>
    </>
  );
}
