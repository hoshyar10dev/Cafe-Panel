import { useState, useEffect, useContext } from 'react';
import AuthContext from '../contexts/AuthContext';

export default function AdminWalletPage({ getAuthHeader }) {
  const { hasRole } = useContext(AuthContext);
  const isAdmin = hasRole('admin');

  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAdjustForm, setShowAdjustForm] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustDescription, setAdjustDescription] = useState('');
  const [adjustType, setAdjustType] = useState('add'); // add or subtract

  const formatNumber = (num) => new Intl.NumberFormat('fa-IR').format(Math.round(num || 0));

  useEffect(() => {
    if (!isAdmin) return;

    let mounted = true;

    const fetchAllWallets = async () => {
      try {
        const res = await fetch('/api/wallet/admin/all', {
          headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('خطا در دریافت لیست کیف پول‌ها');
        const data = await res.json();
        if (mounted) setWallets(data.data || []);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchAllWallets();

    return () => {
      mounted = false;
    };
  }, [isAdmin, getAuthHeader]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustAmount || adjustAmount <= 0) {
      setError('مبلغ نامعتبر است');
      return;
    }
    if (!selectedWallet) {
      setError('کیف پول انتخاب نشده است');
      return;
    }

    const finalAmount = adjustType === 'subtract' ? -parseFloat(adjustAmount) : parseFloat(adjustAmount);

    try {
      const res = await fetch('/api/wallet/admin/adjust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(),
        },
        body: JSON.stringify({
          user_id: selectedWallet.user_id,
          amount: finalAmount,
          description: adjustDescription || 'تنظیم موجودی توسط ادمین',
        }),
      });
      if (!res.ok) throw new Error('خطا در تنظیم موجودی');

      // Refresh wallets
      const walletRes = await fetch('/api/wallet/admin/all', {
        headers: getAuthHeader(),
      });
      if (walletRes.ok) {
        const walletData = await walletRes.json();
        setWallets(walletData.data || []);
      }

      setAdjustAmount('');
      setAdjustDescription('');
      setShowAdjustForm(false);
      setSelectedWallet(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const openAdjustForm = (wallet, type) => {
    setSelectedWallet(wallet);
    setAdjustType(type);
    setShowAdjustForm(true);
  };

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <div className="text-4xl mb-4 animate-spin">💰</div>
        <p className="text-cafe-light/60">در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cafe-light">مدیریت کیف پول مشتریان</h1>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Wallets List */}
      <div className="glass-panel p-4">
        <h2 className="text-lg font-bold text-cafe-light mb-4">لیست کیف پول‌ها</h2>
        <div className="space-y-3">
          {wallets.map((wallet) => (
            <div key={wallet.id} className="glass-card p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-cafe-accent/20 flex items-center justify-center text-2xl">
                  💰
                </div>
                <div>
                  <div className="text-cafe-light font-bold">{wallet.user_name || wallet.user_email}</div>
                  <div className="text-cafe-light/40 text-xs">{wallet.user_email}</div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-left">
                  <div className="text-2xl font-bold text-cafe-accent">
                    {formatNumber(wallet.balance)} تومان
                  </div>
                  <div className="text-cafe-light/30 text-xs">
                    آخرین بروزرسانی: {new Date(wallet.updated_at).toLocaleDateString('fa-IR')}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => openAdjustForm(wallet, 'add')}
                    className="bg-green-500/20 hover:bg-green-500/30 text-green-400 px-3 py-2 rounded-lg transition-all text-sm"
                  >
                    + افزایش
                  </button>
                  <button
                    onClick={() => openAdjustForm(wallet, 'subtract')}
                    className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-3 py-2 rounded-lg transition-all text-sm"
                  >
                    - کاهش
                  </button>
                </div>
              </div>
            </div>
          ))}
          {wallets.length === 0 && (
            <div className="text-center text-cafe-light/40 py-8">
              هنوز کیف پولی ثبت نشده است
            </div>
          )}
        </div>
      </div>

      {/* Adjust Modal */}
      {showAdjustForm && selectedWallet && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-panel p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-cafe-light mb-4">
              {adjustType === 'add' ? 'افزایش موجودی' : 'کاهش موجودی'}
            </h2>
            <div className="bg-white/5 rounded-lg p-3 mb-4">
              <div className="text-cafe-light/50 text-sm">کاربر: {selectedWallet.user_name || selectedWallet.user_email}</div>
              <div className="text-cafe-accent font-bold">موجودی فعلی: {formatNumber(selectedWallet.balance)} تومان</div>
            </div>
            <form onSubmit={handleAdjust} className="space-y-4">
              <div>
                <label className="block text-cafe-light/70 text-sm mb-1">مبلغ (تومان) *</label>
                <input
                  type="number"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  required
                  min="1"
                  placeholder="مبلغ را وارد کنید"
                />
              </div>
              <div>
                <label className="block text-cafe-light/70 text-sm mb-1">توضیحات</label>
                <input
                  type="text"
                  value={adjustDescription}
                  onChange={(e) => setAdjustDescription(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  placeholder="اختیاری"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className={`flex-1 ${
                    adjustType === 'add'
                      ? 'bg-green-500 hover:bg-green-600'
                      : 'bg-red-500 hover:bg-red-600'
                  } text-white font-bold py-2 rounded-lg transition-all`}
                >
                  {adjustType === 'add' ? 'افزایش' : 'کاهش'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAdjustForm(false);
                    setSelectedWallet(null);
                  }}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-cafe-light font-bold py-2 rounded-lg transition-all"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}