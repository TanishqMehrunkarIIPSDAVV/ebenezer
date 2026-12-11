import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, LayoutDashboard, FileText, Upload, Users, Building2, LogOut, Menu } from 'lucide-react';
import { clearCredentials } from '../../features/auth/authSlice.js';
import { useNotificationsQuery } from '../../services/api.js';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/reports', label: 'My Reports', icon: FileText },
  { to: '/reports/upload', label: 'Upload Report', icon: Upload },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/departments', label: 'Departments', icon: Building2 }
];

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { data: notifications } = useNotificationsQuery();

  function logout() {
    dispatch(clearCredentials());
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <aside className={`fixed inset-y-0 left-0 z-30 bg-[#0F172A] text-white transition-all ${collapsed ? 'w-16' : 'w-64'}`}>
        <div className="flex h-16 items-center justify-between px-4">
          {!collapsed && <div><p className="text-xs font-semibold text-amber-400">EDRS</p><p className="text-sm font-bold">Ebenezer School</p></div>}
          <button aria-label="Toggle sidebar" className="rounded p-2 hover:bg-slate-800" onClick={() => setCollapsed((value) => !value)}><Menu size={20} /></button>
        </div>
        <nav className="space-y-1 px-2" aria-label="Primary navigation">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${isActive ? 'bg-blue-700 text-white' : 'text-slate-200 hover:bg-slate-800'}`}>
              <Icon size={19} /><span className={collapsed ? 'sr-only' : ''}>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className={`min-h-screen transition-all ${collapsed ? 'ml-16' : 'ml-64'}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <p className="text-sm font-semibold text-slate-600">Ebenezer Digital Reporting System</p>
          <div className="flex items-center gap-4">
            <button aria-label="Notifications" className="relative rounded-full p-2 hover:bg-slate-100">
              <Bell size={20} />
              {notifications?.data?.unreadCount > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-600" />}
            </button>
            <span className="hidden text-sm sm:block">{user?.fullName}</span>
            <button aria-label="Log out" onClick={logout} className="rounded p-2 text-slate-600 hover:bg-slate-100"><LogOut size={19} /></button>
          </div>
        </header>
        <main className="p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
