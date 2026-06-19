import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { isAuthenticated, hasRole, loading, user, logout } = useAuth();

  // نمایش لودینگ هنگام بارگذاری اولیه
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cafe-dark" dir="rtl">
        <div className="glass-panel p-8 text-center">
          <div className="text-4xl mb-4 animate-spin">☕</div>
          <p className="text-cafe-light">در حال بارگذاری...</p>
        </div>
      </div>
    );
  }

  // اگر کاربر لاگین نکرده، به صفحه لاگین هدایت شود
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // اگر نقش‌های مجاز مشخص شده و کاربر نقش مجاز ندارد
  if (allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cafe-dark p-4" dir="rtl">
        <div className="glass-panel p-8 text-center max-w-md">
          <div className="text-6xl mb-4">🚫</div>
          <h2 className="text-2xl font-bold text-cafe-light mb-2">دسترسی محدود</h2>
          <p className="text-cafe-light/60 mb-4">
            شما با نقش <span className="text-cafe-accent font-bold">{user?.role}</span> اجازه دسترسی به این بخش را ندارید.
          </p>
          <div className="bg-white/5 rounded-xl p-4 mb-4">
            <p className="text-cafe-light/50 text-sm">نقش‌های مجاز:</p>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {allowedRoles.map((role) => (
                <span
                  key={role}
                  className="bg-cafe-accent/20 text-cafe-accent px-3 py-1 rounded-full text-sm"
                >
                  {getRoleName(role)}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 mx-auto bg-red-500/20 hover:bg-red-500/30 text-red-400 px-6 py-2 rounded-xl transition-all duration-300"
          >
            <span>🚪</span>
            <span className="text-sm font-medium">خروج و بازگشت به صفحه ورود</span>
          </button>
        </div>
      </div>
    );
  }

  // نمایش محتوای محافظت شده
  return children;
};

// تابع تبدیل نام نقش به فارسی
const getRoleName = (role) => {
  const roleNames = {
    admin: 'مدیر',
    barista: 'باریستا',
    waiter: 'ویتر',
    customer: 'مشتری',
    manager: 'مدیر',
  };
  return roleNames[role] || role;
};

export default ProtectedRoute;