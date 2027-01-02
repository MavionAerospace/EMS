import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  LogOut, LayoutDashboard, Users, Briefcase, Calendar, Bell,
  BarChart2, FileCheck, UserCircle, Clock, Menu, X, ListTodo,FolderKanban
} from 'lucide-react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  useEffect(() => {
    const fetchNotifications = async () => {
      if (!token) return;
      try {
        const res = await axios.get('/api/announcements/unread-count', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUnreadCount(res.data.count || 0);

        const recRes = await axios.get('/api/announcements/recent', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRecentNotifications(recRes.data || []);
      } catch (error) {
        console.error('Failed to fetch notifications', error);
      }
    };
    fetchNotifications();
  }, [token]);

  const handleBellClick = async () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications && unreadCount > 0) {
      try {
        await axios.post(
          '/api/announcements/mark-read',
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setUnreadCount(0);
      } catch (error) {
        console.error(error);
      }
    }
  };

  const isSpecialAccountant =
    (user?.email || '').toLowerCase() === 'accounts@mavionaerospace.com';

  const adminNav = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
    { name: 'Employees', icon: Users, path: '/admin/employees-list' },
    { name: 'Tasks', icon: Briefcase, path: '/admin/assign-task' },
    { name: 'Performance', icon: BarChart2, path: '/admin/performance' },
    { name: 'Projects', icon: FolderKanban, path: '/projects' },
    { name: 'Attendance', icon: Calendar, path: '/attendance' },
    { name: 'EOD Reports', icon: FileCheck, path: '/admin/eod-reports' },
    { name: 'HR Requests', icon: Clock, path: '/admin/requests' },
    { name: 'Announcements', icon: Bell, path: '/admin/announcements' },
    { name: 'To-Do List', icon: ListTodo, path: '/todo' },
  ];

  if (user?.role === 'admin' && user?.name !== 'CEO') {
    adminNav.push(
      { name: 'My Workspace', icon: UserCircle, path: '/employee' },
      { name: 'My Profile', icon: UserCircle, path: '/profile' }
    );
  }

  const employeeNav = [
    { name: 'My Workspace', icon: LayoutDashboard, path: '/employee' },
    { name: 'My Performance', icon: BarChart2, path: '/employee/performance' },
    { name: 'Projects', icon: FolderKanban, path: '/projects' },
    { name: 'HR & Requests', icon: Clock, path: '/employee/requests' },
    { name: 'Announcements', icon: Bell, path: '/employee/announcements' },
    { name: 'To-Do List', icon: ListTodo, path: '/todo' },
    { name: 'My Profile', icon: UserCircle, path: '/profile' },
  ];

  if (isSpecialAccountant && user?.role !== 'admin') {
    employeeNav.splice(2, 0, {
      name: 'EOD Reports',
      icon: FileCheck,
      path: '/admin/eod-reports',
    });
  }

  const navItems = user?.role === 'admin' ? adminNav : employeeNav;

  return (
    <div
      className="flex h-screen w-full overflow-hidden font-sans bg-cover bg-center bg-fixed"
      style={{ backgroundImage: "url('/images/ems-nature-bg.png')" }}
    >
      <div className="fixed inset-0 bg-slate-950/20 pointer-events-none" />

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64
          bg-slate-950/90 backdrop-blur-2xl
          border-r border-white/10
          flex flex-col text-white
          transform transition-transform duration-300
          lg:relative lg:translate-x-0
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="h-24 flex items-center justify-between px-6 border-b border-white/10">
          <div className="group cursor-pointer">
            <img
              src="/mavion-logo.png"
              alt="Mavion Logo"
              className="h-12 w-auto object-contain transition-all duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_0_8px_rgba(251,146,60,0.8)]"
            />
          </div>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden text-slate-300 hover:text-orange-400"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-7">
          <p className="px-6 text-xs font-bold text-slate-400 uppercase tracking-[3px] mb-5">
            Menu
          </p>

          <nav className="space-y-2 px-3">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3.5
                    rounded-xl text-sm font-semibold
                    transition-all duration-300
                    ${
                      isActive
                        ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white hover:translate-x-1'
                    }
                  `}
                >
                  <item.icon
                    size={20}
                    className={isActive ? 'text-white' : 'text-slate-400'}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full p-3 rounded-xl
              text-slate-300 hover:text-white hover:bg-orange-500/20
              transition-all duration-300"
          >
            <LogOut size={20} />
            <span className="text-sm font-semibold">Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 h-full">
        <header
          className="h-20 shrink-0 flex items-center justify-between
          px-4 sm:px-8
          bg-white/15 backdrop-blur-xl
          border-b border-white/25 shadow-lg
          relative z-50"
        >
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden text-white hover:text-orange-300"
            >
              <Menu size={26} />
            </button>

            <h2 className="text-lg sm:text-xl font-bold text-white drop-shadow-md">
              {user?.role === 'admin' ? 'Admin Portal' : 'Employee Portal'}
            </h2>
          </div>

          <div className="flex items-center gap-4 sm:gap-6">
            {/* Bell */}
            <div className="relative">
              <button
                onClick={handleBellClick}
                className="relative text-white hover:text-orange-300 transition p-1"
              >
                <Bell size={23} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-slate-800 animate-pulse" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 bg-slate-900/95 backdrop-blur-xl rounded-xl shadow-2xl border border-white/10 z-[100] animate-fade-in-up overflow-hidden">
                  <div className="p-4 border-b border-white/10 bg-slate-800/50 flex justify-between items-center">
                    <h3 className="font-bold text-white">Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto custom-scrollbar">
                    {recentNotifications.length === 0 ? (
                      <div className="p-4 text-center text-sm text-slate-400">
                        No notifications yet.
                      </div>
                    ) : (
                      recentNotifications.map((n) => (
                        <div
                          key={`${n.kind}-${n.id}`}
                          className="p-4 border-b border-white/5 hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            {n.kind === 'task' ? (
                              <Briefcase size={12} className="text-orange-400 shrink-0" />
                            ) : (
                              <Bell size={12} className="text-orange-400 shrink-0" />
                            )}
                            <p className="font-semibold text-sm text-white truncate">
                              {n.title}
                            </p>
                          </div>
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                            {n.content}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-2">
                            {new Date(n.date).toLocaleDateString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link
                    to={user?.role === 'admin' ? '/admin/announcements' : '/employee/announcements'}
                    onClick={() => setShowNotifications(false)}
                    className="block p-3 text-center text-sm font-semibold text-orange-400 hover:text-orange-300 bg-slate-800/50 hover:bg-slate-800 transition-colors"
                  >
                    View All Announcements
                  </Link>
                </div>
              )}
            </div>

            <div className="h-8 w-px bg-white/30 hidden sm:block" />

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-white">{user?.name}</p>
                <p className="text-xs text-white/70 capitalize">
                  {user?.role?.replace('_', ' ')}
                </p>
              </div>

              <div
                className="h-11 w-11 rounded-full
                bg-gradient-to-br from-orange-400 to-orange-600
                flex items-center justify-center text-white font-bold
                border-2 border-white/50 shadow-lg"
              >
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto animate-fade-in-up">{children}</div>
        </main>
      </div>
    </div>
  );
}
