import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Coffee, User, Lock, Loader2, ArrowRight, Mail, Eye, EyeOff } from 'lucide-react';

function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isLogin) {
        const result = await login(email, password);
        if (result.success) {
          const userRole = result.user?.role;
          if (userRole === 'customer') {
            navigate('/customer');
          } else if (['admin', 'barista', 'waiter'].includes(userRole)) {
            navigate('/orders');
          } else {
            navigate('/');
          }
        } else {
          setError(result.error);
        }
      } else {
        if (!name) {
          setError('لطفاً نام خود را وارد کنید');
          setLoading(false);
          return;
        }
        const result = await register(name, email, password, 'customer');
        if (result.success) {
          setSuccess('ثبت‌نام با موفقیت انجام شد. لطفاً وارد شوید.');
          setIsLogin(true);
          setName('');
          setPassword('');
        } else {
          setError(result.error);
        }
      }
    } catch {
      setError('خطا در ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center bg-cafe-dark p-4">
      {/* پس‌زمینه تزئینی */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-cafe-accent/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-cafe-green/10 rounded-full blur-3xl"></div>
      </div>

      <div className="glass-panel p-8 w-full max-w-md relative z-10">
        {/* لوگو و عنوان */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-cafe-accent/20 mb-4">
            <Coffee className="w-8 h-8 text-cafe-accent" />
          </div>
          <h1 className="text-2xl font-bold text-white">سیستم مدیریت کافه</h1>
          <p className="text-cafe-light/50 text-sm mt-2">
            {isLogin ? 'ورود به حساب کاربری' : 'ایجاد حساب کاربری جدید'}
          </p>
        </div>

        {/* تب‌های ورود/ثبت‌نام */}
        <div className="flex gap-2 mb-6 bg-white/5 p-1 rounded-xl">
          <button
            onClick={() => { setIsLogin(true); setError(''); setSuccess(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
              isLogin ? 'bg-cafe-accent text-cafe-dark' : 'text-cafe-light/60 hover:text-cafe-light'
            }`}
          >
            ورود
          </button>
          <button
            onClick={() => { setIsLogin(false); setError(''); setSuccess(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
              !isLogin ? 'bg-cafe-accent text-cafe-dark' : 'text-cafe-light/60 hover:text-cafe-light'
            }`}
          >
            ثبت‌نام
          </button>
        </div>

        {/* فرم */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* فیلد نام (فقط ثبت‌نام) */}
          {!isLogin && (
            <div>
              <label className="block text-cafe-light/70 text-sm mb-2">نام</label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <User className="w-5 h-5 text-cafe-light/40" />
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="نام خود را وارد کنید"
                  className="w-full pr-10 pl-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-cafe-light/40 focus:outline-none focus:ring-2 focus:ring-cafe-accent/50 transition-all"
                />
              </div>
            </div>
          )}

          {/* فیلد ایمیل */}
          <div>
            <label className="block text-cafe-light/70 text-sm mb-2">ایمیل</label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <Mail className="w-5 h-5 text-cafe-light/40" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@cafe.com"
                required
                className="w-full pr-10 pl-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-cafe-light/40 focus:outline-none focus:ring-2 focus:ring-cafe-accent/50 transition-all"
                dir="ltr"
              />
            </div>
          </div>

          {/* فیلد رمز عبور */}
          <div>
            <label className="block text-cafe-light/70 text-sm mb-2">رمز عبور</label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <Lock className="w-5 h-5 text-cafe-light/40" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full pr-10 pl-10 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-cafe-light/40 focus:outline-none focus:ring-2 focus:ring-cafe-accent/50 transition-all"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 pl-3 flex items-center text-cafe-light/40 hover:text-cafe-light/60"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* پیام خطا */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm text-center">
              ⚠️ {error}
            </div>
          )}

          {/* پیام موفقیت */}
          {success && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 text-green-400 text-sm text-center">
              ✓ {success}
            </div>
          )}

          {/* دکمه ارسال */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                در حال پردازش...
              </>
            ) : isLogin ? (
              'ورود به سیستم'
            ) : (
              'ایجاد حساب کاربری'
            )}
          </button>
        </form>

        {/* لینک بازگشت به منو */}
        <div className="mt-6 text-center">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-cafe-light/40 hover:text-cafe-light/60 transition-colors">
            <ArrowRight className="w-4 h-4" />
            بازگشت به منوی کافه
          </Link>
        </div>

        {/* اطلاعات تست */}
        {isLogin && (
          <div className="mt-6 p-4 rounded-lg bg-white/5 border border-white/10">
            <p className="text-xs text-cafe-light/60 text-center mb-2">حساب‌های تست:</p>
            <div className="space-y-1 text-xs text-cafe-light/50">
              <p>ادمین: admin@cafe.com / admin123</p>
              <p>باریستا: barista@cafe.com / barista123</p>
              <p>ویتر: waiter@cafe.com / waiter123</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default LoginPage;