import { NavLink } from 'react-router-dom';

export default function Sidebar({ user, onLogout }) {
  // تبدیل نقش به فارسی
  const getRoleName = (role) => {
    const roleNames = {
      admin: 'مدیر سیستم',
      barista: 'باریستا',
      waiter: 'ویتر',
      customer: 'مشتری',
    };
    return roleNames[role] || role;
  };

  // آیکون نقش
  const getRoleIcon = (role) => {
    const roleIcons = {
      admin: '👑',
      barista: '👨‍🍳',
      waiter: '🤵',
      customer: '👤',
    };
    return roleIcons[role] || '👤';
  };

  const navItems = [
    { to: '/barista', icon: '👨‍🍳', label: 'پنل باریستا', show: user?.role === 'barista' },
    { to: '/orders', icon: '📋', label: 'سفارشات', show: true },
    { to: '/products', icon: '📦', label: 'محصولات', show: true },
    { to: '/reports', icon: '📊', label: 'گزارشات', show: user?.role === 'admin' || user?.role === 'manager' },
    { to: '/promotions', icon: '🎫', label: 'پروموشن‌ها', show: user?.role === 'admin' },
    { to: '/users', icon: '👥', label: 'کاربران', show: user?.role === 'admin' },
    { to: '/wallet', icon: '💰', label: 'کیف پول', show: user?.role === 'customer' },
    { to: '/admin/wallet', icon: '💰', label: 'مدیریت کیف پول', show: user?.role === 'admin' },
  ];

  return (
    <aside className="glass-panel w-64 min-h-screen p-4 flex flex-col">
      {/* لوگو و عنوان */}
      <div className="flex items-center gap-3 mb-8 pb-4 border-b border-white/10">
        <span className="text-4xl">☕</span>
        <div>
          <h1 className="text-lg font-bold text-cafe-accent">مدیریت کافه</h1>
          <p className="text-cafe-light/40 text-xs">پنل مدیریت</p>
        </div>
      </div>

      {/* اطلاعات کاربر */}
      <div className="flex items-center gap-3 bg-white/5 rounded-xl px-4 py-3 mb-6">
        <span className="text-2xl">{getRoleIcon(user?.role)}</span>
        <div className="flex-1 min-w-0">
          <p className="text-cafe-light text-sm font-medium truncate">{user?.email}</p>
          <p className="text-cafe-accent text-xs">{getRoleName(user?.role)}</p>
        </div>
      </div>

      {/* منوی ناوبری */}
      <nav className="flex-1 space-y-2">
        {navItems.map((item) => (
          item.show && (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-cafe-accent/20 border border-cafe-accent/30 text-cafe-accent'
                    : 'text-cafe-light/60 hover:bg-white/5 hover:text-cafe-light'
                }`
              }
            >
              <span className="text-xl">{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </NavLink>
          )
        ))}
      </nav>

      {/* دکمه خروج */}
      <button
        onClick={onLogout}
        className="flex items-center gap-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl transition-all duration-300 mt-4"
      >
        <span>🚪</span>
        <span className="font-medium">خروج</span>
      </button>
    </aside>
  );
}