import { useState, useEffect, useContext } from 'react';
import AuthContext from '../contexts/AuthContext';

export default function WalletPage({ getAuthHeader }) {
  const { hasRole } = useContext(AuthContext);
  const isCustomer = hasRole('customer');
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDepositForm, setShowDepositForm] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositDescription, setDepositDescription] = useState('');
  const [txPage, setTxPage] = useState(1);
  const [txTotalPages, setTxTotalPages] = useState(1);

  const formatNumber = (num) => new Intl.NumberFormat('fa-IR').format(Math.round(num || 0));

  useEffect(() => {
    let mounted = true;

    const fetchWallet = async () => {
      try {
        const res = await fetch('/api/wallet/my-wallet', {
          headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('خطا در دریافت کیف پول');
        const data = await res.json();
        if (mounted) setWallet(data.data);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    const fetchTransactions = async (page = 1) => {
      try {
        const res = await fetch(`/api/wallet/transactions?page=${page}&limit=10`, {
          headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('خطا در دریافت تراکنش‌ها');
        const data = await res.json();
        if (mounted) {
          setTransactions(data.data || []);
          setTxTotalPages(data.pagination?.pages || 1);
        }
      } catch (err) {
        if (mounted) setError(err.message);
      }
    };

    fetchWallet();
    fetchTransactions(1);

    return () => {
      mounted = false;
    };
  }, [getAuthHeader]);

  useEffect(() => {
    if (txPage <= 1) return;

    let mounted = true;

    const fetchTransactions = async (page) => {
      try {
        const res = await fetch(`/api/wallet/transactions?page=${page}&limit=10`, {
          headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('خطا در دریافت تراکنش‌ها');
        const data = await res.json();
        if (mounted) {
          setTransactions(data.data || []);
          setTxTotalPages(data.pagination?.pages || 1);
        }
      } catch (err) {
        if (mounted) setError(err.message);
      }
    };

    fetchTransactions(txPage);

    return () => {
      mounted = false;
    };
  }, [txPage, getAuthHeader]);

  const handleDeposit = async (e) => {
    e.preventDefault();
    if (!depositAmount || depositAmount <= 0) {
      setError('مبلغ نامعتبر است');
      return;
    }
    try {
      const res = await fetch('/api/wallet/deposit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(),
        },
        body: JSON.stringify({
          amount: parseFloat(depositAmount),
          description: depositDescription || 'شارژ کیف پول',
        }),
      });
      if (!res.ok) throw new Error('خطا در شارژ کیف پول');

      // Refresh wallet balance
      const walletRes = await fetch('/api/wallet/my-wallet', {
        headers: getAuthHeader(),
      });
      if (walletRes.ok) {
        const walletData = await walletRes.json();
        setWallet(walletData.data);
      }

      // Refresh transactions
      const txRes = await fetch('/api/wallet/transactions?page=1&limit=10', {
        headers: getAuthHeader(),
      });
      if (txRes.ok) {
        const txData = await txRes.json();
        setTransactions(txData.data || []);
        setTxTotalPages(txData.pagination?.pages || 1);
      }

      setTxPage(1);
      setDepositAmount('');
      setDepositDescription('');
      setShowDepositForm(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const transactionTypeLabels = {
    deposit: 'شارژ',
    order_payment: 'پرداخت سفارش',
    refund: 'بازگشت وجه',
    admin_adjustment: 'تنظیم ادمین',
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
        <h1 className="text-2xl font-bold text-cafe-light">کیف پول من</h1>
        {isCustomer && (
          <button
            onClick={() => setShowDepositForm(true)}
            className="bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold px-4 py-2 rounded-lg transition-all"
          >
            + شارژ کیف پول
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Wallet Balance Card */}
      {wallet && (
        <div className="glass-card p-6 text-center">
          <div className="text-cafe-light/50 text-sm mb-2">موجودی کیف پول</div>
          <div className="text-4xl font-bold text-cafe-accent mb-2">
            {formatNumber(wallet.balance)} تومان
          </div>
          <div className="text-cafe-light/30 text-xs">
            آخرین بروزرسانی: {new Date(wallet.updated_at).toLocaleDateString('fa-IR')}
          </div>
        </div>
      )}

      {/* Deposit Modal */}
      {showDepositForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-panel p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-cafe-light mb-4">شارژ کیف پول</h2>
            <form onSubmit={handleDeposit} className="space-y-4">
              <div>
                <label className="block text-cafe-light/70 text-sm mb-1">مبلغ (تومان) *</label>
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  required
                  min="1000"
                  placeholder="حداقل ۱۰۰۰ تومان"
                />
              </div>
              <div>
                <label className="block text-cafe-light/70 text-sm mb-1">توضیحات</label>
                <input
                  type="text"
                  value={depositDescription}
                  onChange={(e) => setDepositDescription(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  placeholder="اختیاری"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold py-2 rounded-lg transition-all"
                >
                  شارژ
                </button>
                <button
                  type="button"
                  onClick={() => setShowDepositForm(false)}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-cafe-light font-bold py-2 rounded-lg transition-all"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction History */}
      <div className="glass-panel p-4">
        <h2 className="text-lg font-bold text-cafe-light mb-4">تاریخچه تراکنش‌ها</h2>
        <div className="space-y-3">
          {transactions.map((tx) => (
            <div key={tx.id} className="glass-card p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                    tx.amount > 0
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-red-500/20 text-red-400'
                  }`}
                >
                  {tx.amount > 0 ? '+' : '-'}
                </div>
                <div>
                  <div className="text-cafe-light font-medium">
                    {transactionTypeLabels[tx.transaction_type] || tx.transaction_type}
                  </div>
                  {tx.description && (
                    <div className="text-cafe-light/40 text-xs">{tx.description}</div>
                  )}
                </div>
              </div>
              <div className="text-left">
                <div
                  className={`font-bold ${
                    tx.amount > 0 ? 'text-green-400' : 'text-red-400'
                  }`}
                >
                  {tx.amount > 0 ? '+' : ''}{formatNumber(Math.abs(tx.amount))} تومان
                </div>
                <div className="text-cafe-light/30 text-xs">
                  {new Date(tx.created_at).toLocaleDateString('fa-IR')}
                </div>
              </div>
            </div>
          ))}
          {transactions.length === 0 && (
            <div className="text-center text-cafe-light/40 py-8">
              هنوز تراکنشی ثبت نشده است
            </div>
          )}
        </div>

        {/* Pagination */}
        {txTotalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              onClick={async () => {
                const newPage = txPage - 1;
                if (newPage >= 1) {
                  setTxPage(newPage);
                  try {
                    const res = await fetch(`/api/wallet/transactions?page=${newPage}&limit=10`, {
                      headers: getAuthHeader(),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      setTransactions(data.data || []);
                      setTxTotalPages(data.pagination?.pages || 1);
                    }
                  } catch (err) {
                    setError(err.message);
                  }
                }
              }}
              disabled={txPage === 1}
              className="bg-white/10 hover:bg-white/20 disabled:opacity-30 text-cafe-light px-3 py-2 rounded-lg transition-all text-sm"
            >
              قبلی
            </button>
            <span className="text-cafe-light/50 text-sm">
              {txPage} از {txTotalPages}
            </span>
            <button
              onClick={async () => {
                const newPage = txPage + 1;
                if (newPage <= txTotalPages) {
                  setTxPage(newPage);
                  try {
                    const res = await fetch(`/api/wallet/transactions?page=${newPage}&limit=10`, {
                      headers: getAuthHeader(),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      setTransactions(data.data || []);
                      setTxTotalPages(data.pagination?.pages || 1);
                    }
                  } catch (err) {
                    setError(err.message);
                  }
                }
              }}
              disabled={txPage === txTotalPages}
              className="bg-white/10 hover:bg-white/20 disabled:opacity-30 text-cafe-light px-3 py-2 rounded-lg transition-all text-sm"
            >
              بعدی
            </button>
          </div>
        )}
      </div>
    </div>
  );
}