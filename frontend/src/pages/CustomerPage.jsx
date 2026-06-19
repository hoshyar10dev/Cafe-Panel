// Active: 1781126987527@@localhost@5432@cafe_management
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Coffee, BookOpen, Plus, Trash2, Loader2, Clock, ChefHat, CheckCircle, XCircle, ShoppingBag, Minus, ShoppingCart, X, Wallet } from 'lucide-react';
import { getFullImageUrl } from '../utils/imageUrl';

const API_BASE_URL = '/api';

export default function CustomerPage() {
  const { user } = useAuth();
  const [memories, setMemories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  const [newMemory, setNewMemory] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('menu');
  const [cart, setCart] = useState([]);
  const [tableNumber, setTableNumber] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [walletLoading, setWalletLoading] = useState(true);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositDescription, setDepositDescription] = useState('');
  const [useWalletPayment, setUseWalletPayment] = useState(false);
  const [payOrderModal, setPayOrderModal] = useState(null);
  const [payingOrder, setPayingOrder] = useState(false);

  const fetchMemories = useCallback(async () => {
    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/memories`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setMemories(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching memories:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/orders/my-orders`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products`);
      if (response.ok) {
        const data = await response.json();
        setProducts(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const fetchWallet = useCallback(async () => {
    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/wallet/my-wallet`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setWallet(data.data);
      }
    } catch (error) {
      console.error('Error fetching wallet:', error);
    } finally {
      setWalletLoading(false);
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/wallet/transactions?page=1&limit=5`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setTransactions(data.data || []);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([fetchMemories(), fetchOrders(), fetchProducts(), fetchWallet(), fetchTransactions()]);
    };
    loadData();
  }, [fetchMemories, fetchOrders, fetchProducts, fetchWallet, fetchTransactions]);

  const handleAddMemory = async (e) => {
    e.preventDefault();
    if (!newMemory.trim()) return;

    setSubmitting(true);
    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/memories`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content: newMemory })
      });

      if (response.ok) {
        setNewMemory('');
        fetchMemories();
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || 'خطا در ثبت خاطره. لطفاً دوباره تلاش کنید.');
      }
    } catch (error) {
      console.error('Error adding memory:', error);
      alert('خطا در ثبت خاطره.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMemory = async (id) => {
    if (!window.confirm('آیا از حذف این خاطره اطمینان دارید؟')) return;

    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/memories/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setMemories(memories.filter(m => m.id !== id));
      }
    } catch (error) {
      console.error('Error deleting memory:', error);
    }
  };

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const updateQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleOrder = async () => {
    if (!tableNumber) {
      alert('لطفاً شماره میز را وارد کنید.');
      return;
    }

    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customer_id: user?.id,
          table_number: parseInt(tableNumber),
          items: cart.map((item) => ({
            product_id: item.id,
            quantity: item.quantity,
            unit_price: item.price,
          })),
          total_price: totalPrice,
          use_wallet_payment: useWalletPayment && wallet?.balance >= totalPrice,
        }),
      });

      if (response.ok) {
        setOrderSuccess(true);
        setCart([]);
        setTableNumber('');
        setUseWalletPayment(false);
        setShowCart(false);
        fetchOrders();
        fetchWallet();
        setTimeout(() => setOrderSuccess(false), 3000);
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || 'خطا در ثبت سفارش. لطفاً دوباره تلاش کنید.');
      }
    } catch (error) {
      console.error('Order error:', error);
      alert('خطا در ثبت سفارش.');
    }
  };

  const getStatusInfo = (status) => {
    const statusMap = {
      pending: { label: 'در انتظار', icon: Clock, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
      preparing: { label: 'در حال آماده‌سازی', icon: ChefHat, color: 'text-blue-400', bg: 'bg-blue-500/10' },
      ready: { label: 'آماده تحویل', icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/10' },
      delivered: { label: 'تحویل داده شده', icon: CheckCircle, color: 'text-cafe-accent', bg: 'bg-cafe-accent/10' },
      canceled: { label: 'لغو شده', icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10' }
    };
    return statusMap[status] || statusMap.pending;
  };

  const getPaymentStatusInfo = (paymentStatus) => {
    const paymentMap = {
      pending: { label: 'در انتظار پرداخت', color: 'text-yellow-400', bg: 'bg-yellow-500/10', icon: '⏳' },
      paid: { label: 'پرداخت شده', color: 'text-green-400', bg: 'bg-green-500/10', icon: '✅' },
      refunded: { label: 'بازگشت وجه', color: 'text-blue-400', bg: 'bg-blue-500/10', icon: '💰' }
    };
    return paymentMap[paymentStatus] || paymentMap.pending;
  };

  const formatNumber = (num) => new Intl.NumberFormat('fa-IR').format(Math.round(num || 0));

  const handleDeposit = async (e) => {
    e.preventDefault();
    if (!depositAmount || depositAmount <= 0) {
      alert('مبلغ نامعتبر است');
      return;
    }
    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/wallet/deposit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: parseFloat(depositAmount),
          description: depositDescription || 'شارژ کیف پول',
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || 'خطا در شارژ کیف پول');
        return;
      }
      setDepositAmount('');
      setDepositDescription('');
      setShowDepositModal(false);
      await fetchWallet();
      await fetchTransactions();
    } catch (error) {
      console.error('Error depositing:', error);
      alert('خطا در شارژ کیف پول');
    }
  };

  // Handle deposit from pay order modal - keeps pay modal open after deposit
  const handleDepositFromPayModal = async (e) => {
    e.preventDefault();
    if (!depositAmount || depositAmount <= 0) {
      alert('مبلغ نامعتبر است');
      return;
    }
    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/wallet/deposit`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: parseFloat(depositAmount),
          description: depositDescription || 'شارژ کیف پول',
        }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || 'خطا در شارژ کیف پول');
        return;
      }
      setDepositAmount('');
      setDepositDescription('');
      setShowDepositModal(false);
      await fetchWallet();
      await fetchTransactions();
      // Pay order modal stays open
    } catch (error) {
      console.error('Error depositing:', error);
      alert('خطا در شارژ کیف پول');
    }
  };

  const transactionTypeLabels = {
    deposit: 'شارژ',
    order_payment: 'پرداخت سفارش',
    refund: 'بازگشت وجه',
    admin_adjustment: 'تنظیم ادمین',
  };

  const handlePayOrder = async () => {
    if (!payOrderModal) return;
    setPayingOrder(true);
    try {
      const token = localStorage.getItem('cafe_token');
      const response = await fetch(`${API_BASE_URL}/orders/${payOrderModal.id}/pay`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        setPayOrderModal(null);
        await fetchOrders();
        await fetchWallet();
        await fetchTransactions();
      } else {
        const errorData = await response.json().catch(() => ({}));
        alert(errorData.error || 'خطا در پرداخت سفارش');
      }
    } catch (error) {
      console.error('Error paying order:', error);
      alert('خطا در پرداخت سفارش');
    } finally {
      setPayingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-cafe-dark p-6" dir="rtl">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <div className="p-3 bg-cafe-accent/20 rounded-2xl">
            <Coffee className="w-8 h-8 text-cafe-accent" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">پنل مشتری</h1>
            <p className="text-cafe-light/60">مدیریت سفارش‌ها و خاطرات شما</p>
          </div>
        </div>

        <div className="glass-panel p-6 mb-8">
          <h2 className="text-xl font-bold text-cafe-accent mb-2">
            سلام {user?.name ? `${user.name} عزیز` : 'مشتری عزیز'}! ☕
          </h2>
          <p className="text-cafe-light/80">
            به صفحه اختصاصی مشتریان خوش آمدید. در اینجا می‌توانید سفارش‌ها، خاطرات و کیف پول خود را مشاهده و مدیریت کنید.
          </p>
        </div>

        {orderSuccess && (
          <div className="mb-6 p-4 bg-green-500/20 border border-green-500/30 text-green-400 rounded-xl text-center">
            سفارش شما با موفقیت ثبت شد و به زودی آماده می‌شود! ☕
          </div>
        )}

        <div className="flex gap-3 mb-6 flex-wrap">
          <button
            onClick={() => setActiveTab('menu')}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all duration-200 ${activeTab === 'menu'
                ? 'bg-cafe-accent text-cafe-dark'
                : 'bg-white/5 text-cafe-light hover:bg-white/10'
              }`}
          >
            <Coffee className="w-5 h-5" />
            منوی کافه
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all duration-200 ${activeTab === 'orders'
                ? 'bg-cafe-accent text-cafe-dark'
                : 'bg-white/5 text-cafe-light hover:bg-white/10'
              }`}
          >
            <ShoppingBag className="w-5 h-5" />
            سفارش‌های من
          </button>
          <button
            onClick={() => setActiveTab('memories')}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all duration-200 ${activeTab === 'memories'
                ? 'bg-cafe-accent text-cafe-dark'
                : 'bg-white/5 text-cafe-light hover:bg-white/10'
              }`}
          >
            <BookOpen className="w-5 h-5" />
            خاطرات من
          </button>
          <button
            onClick={() => setActiveTab('wallet')}
            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all duration-200 ${activeTab === 'wallet'
                ? 'bg-cafe-accent text-cafe-dark'
                : 'bg-white/5 text-cafe-light hover:bg-white/10'
              }`}
          >
            <Wallet className="w-5 h-5" />
            کیف پول
          </button>
          {cart.length > 0 && (
            <button
              onClick={() => setShowCart(true)}
              className="relative bg-cafe-accent/20 hover:bg-cafe-accent/30 text-cafe-accent px-4 py-3 rounded-xl transition-colors mr-auto flex items-center gap-2"
            >
              <ShoppingCart className="w-5 h-5" />
              <span className="font-bold">{cart.reduce((sum, item) => sum + item.quantity, 0)} آیتم</span>
            </button>
          )}
        </div>

        {activeTab === 'wallet' && (
          <div className="space-y-6">
            {/* Wallet Balance Card */}
            {walletLoading ? (
              <div className="glass-panel p-8 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-cafe-accent mx-auto mb-4" />
                <p className="text-cafe-light/60">در حال بارگذاری کیف پول...</p>
              </div>
            ) : (
              <>
                <div className="glass-panel p-6 text-center">
                  <div className="text-cafe-light/50 text-sm mb-2">موجودی کیف پول</div>
                  <div className="text-4xl font-bold text-cafe-accent mb-4">
                    {formatNumber(wallet?.balance)} تومان
                  </div>
                  <button
                    onClick={() => setShowDepositModal(true)}
                    className="bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold px-6 py-3 rounded-xl transition-all"
                  >
                    + شارژ کیف پول
                  </button>
                </div>

                {/* Transaction History */}
                <div className="glass-panel p-4">
                  <h3 className="text-lg font-bold text-cafe-light mb-4">تاریخچه تراکنش‌ها</h3>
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
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'menu' && (
          <div>
            {productsLoading ? (
              <div className="glass-panel p-8 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-cafe-accent mx-auto mb-4" />
                <p className="text-cafe-light/60">در حال بارگذاری منو...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => {
                  const cartItem = cart.find((item) => item.id === product.id);
                  return (
                    <div
                      key={product.id}
                      className="glass-panel p-4 hover:border-cafe-accent/30 transition-all duration-200"
                    >
                      {product.image_url && (
                        <img
                          src={getFullImageUrl(product.image_url)}
                          alt={product.title}
                          className="w-full h-48 object-cover rounded-xl mb-4"
                          // بقیه متدها مثل onError
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjIwMCIgaGVpZ2h0PSIyMDAiIGZpbGw9IiMxQTE5MTciLz48cGF0aCBkPSJNMTAwIDgwQzEwMCA3NC40NzcyIDEwNC40NzcgNzAgMTEwIDcwSDEzMEMxMzUuNTIzIDcwIDE0MCA3NC40NzcyIDE0MCA4MFYxMjBDMTQwIDEyNS41MjMgMTM1LjUyMyAxMzAgMTMwIDEzMEgxMTBDMTA0LjQ3NyAxMzAgMTAwIDEyNS41MjMgMTAwIDEyMFY4MFoiIGZpbGw9IiMyQzI3MjIiLz48cGF0aCBkPSJNODAgMTAwQzgwIDk0LjQ3NzIgODQuNDc3MiA5MCA5MCA5MEgxMTBDMTE1LjUyMyA5MCAxMjAgOTQuNDc3MiAxMjAgMTAwVjEyMEMxMjAgMTI1LjUyMyAxMTUuNTIzIDEzMCAxMTAgMTMwSDkwQzg0LjQ3NzIgMTMwIDgwIDEyNS41MjMgODAgMTIwVjEwMFoiIGZpbGw9IiMyQzI3MjIiLz48L3N2Zz4=';
                          }}
                        />
                      )}
                      <h3 className="text-lg font-bold text-white mb-2">{product.title}</h3>
                      <p className="text-cafe-light/60 text-sm mb-4 line-clamp-2">
                        {product.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-cafe-accent font-bold text-lg">
                          {Number(product.price).toLocaleString('en-US')} تومان
                        </span>
                        {cartItem ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => updateQuantity(product.id, -1)}
                              className="bg-white/10 hover:bg-white/20 p-1.5 rounded-lg transition-colors"
                            >
                              <Minus className="w-4 h-4 text-white" />
                            </button>
                            <span className="text-white w-6 text-center font-bold">{cartItem.quantity}</span>
                            <button
                              onClick={() => updateQuantity(product.id, 1)}
                              className="bg-white/10 hover:bg-white/20 p-1.5 rounded-lg transition-colors"
                            >
                              <Plus className="w-4 h-4 text-white" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(product)}
                            className="bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark p-2 rounded-lg transition-colors"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            {ordersLoading ? (
              <div className="glass-panel p-8 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-cafe-accent mx-auto mb-4" />
                <p className="text-cafe-light/60">در حال بارگذاری سفارش‌ها...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="glass-panel p-8 text-center">
                <ShoppingBag className="w-12 h-12 text-cafe-light/30 mx-auto mb-4" />
                <p className="text-cafe-light/60">هنوز سفارشی ثبت نکرده‌اید.</p>
                <p className="text-cafe-light/40 text-sm mt-2">از منوی کافه سفارش دهید!</p>
              </div>
            ) : (
              orders.map((order) => {
                const statusInfo = getStatusInfo(order.status);
                const paymentInfo = getPaymentStatusInfo(order.payment_status);
                const StatusIcon = statusInfo.icon;
                return (
                  <div key={order.id} className="glass-panel p-5 hover:border-cafe-accent/30 transition-colors">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${statusInfo.bg}`}>
                          <StatusIcon className={`w-5 h-5 ${statusInfo.color}`} />
                        </div>
                        <div>
                          <span className="text-white font-bold">سفارش #{order.id}</span>
                          <span className={`text-sm mr-3 ${statusInfo.color}`}>{statusInfo.label}</span>
                          <span className={`text-xs mr-2 px-2 py-0.5 rounded-full ${paymentInfo.bg} ${paymentInfo.color}`}>
                            {paymentInfo.icon} {paymentInfo.label}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-cafe-light/40">
                        {new Date(order.created_at).toLocaleDateString('fa-IR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    {order.items && (
                      <div className="border-t border-white/10 pt-3">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between py-2 text-sm">
                            <span className="text-cafe-light/80">{item.product_name} × {item.quantity}</span>
                            <span className="text-cafe-accent">{Number(item.unit_price * item.quantity).toLocaleString('en-US')} تومان</span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between pt-3 mt-3 border-t border-white/10">
                          <span className="text-white font-bold">جمع کل:</span>
                          <span className="text-cafe-accent font-bold text-lg">{Number(order.total_price).toLocaleString('en-US')} تومان</span>
                        </div>
                      </div>
                    )}
                    {order.payment_status === 'pending' && order.status !== 'canceled' && order.status !== 'delivered' && (
                      <div className="border-t border-white/10 pt-3 mt-3">
                        <button
                          onClick={() => setPayOrderModal(order)}
                          className="w-full bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2"
                        >
                          <Wallet className="w-5 h-5" />
                          پرداخت سفارش
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'memories' && (
          <>
            <div className="glass-panel p-6 mb-8">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Plus className="w-5 h-5 text-cafe-accent" />
                ثبت خاطره جدید
              </h3>
              <form onSubmit={handleAddMemory} className="space-y-4">
                <textarea
                  value={newMemory}
                  onChange={(e) => setNewMemory(e.target.value)}
                  placeholder="خاطره یا نظر خود را اینجا بنویسید..."
                  className="w-full bg-cafe-dark/50 border border-cafe-light/20 rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent transition-colors min-h-[120px] resize-none"
                  dir="rtl"
                />
                <button
                  type="submit"
                  disabled={submitting || !newMemory.trim()}
                  className="bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold py-3 px-6 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      در حال ثبت...
                    </>
                  ) : (
                    'ثبت خاطره'
                  )}
                </button>
              </form>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Coffee className="w-5 h-5 text-cafe-accent" />
                خاطرات من
              </h3>

              {loading ? (
                <div className="glass-panel p-8 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-cafe-accent mx-auto mb-4" />
                  <p className="text-cafe-light/60">در حال بارگذاری خاطرات...</p>
                </div>
              ) : memories.length === 0 ? (
                <div className="glass-panel p-8 text-center">
                  <BookOpen className="w-12 h-12 text-cafe-light/30 mx-auto mb-4" />
                  <p className="text-cafe-light/60">هنوز خاطره‌ای ثبت نکرده‌اید.</p>
                  <p className="text-cafe-light/40 text-sm mt-2">اولین خاطره خود را بالا ثبت کنید!</p>
                </div>
              ) : (
                memories.map((memory) => (
                  <div key={memory.id} className="glass-panel p-5 hover:border-cafe-accent/30 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-cafe-light/90 leading-relaxed flex-1 whitespace-pre-wrap">
                        {memory.content}
                      </p>
                      <button
                        onClick={() => handleDeleteMemory(memory.id)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2 rounded-lg transition-colors flex-shrink-0"
                        title="حذف خاطره"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <span className="text-xs text-cafe-light/40">
                        {new Date(memory.created_at).toLocaleDateString('fa-IR', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* Deposit Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowDepositModal(false)}
          />
          <div className="relative glass-panel p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-cafe-light mb-4">
              {payOrderModal ? 'شارژ کیف پول (برای پرداخت سفارش)' : 'شارژ کیف پول'}
            </h2>
            {payOrderModal && (
              <div className="glass-card p-3 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-cafe-light/60">مبلغ مورد نیاز:</span>
                  <span className="text-cafe-accent font-bold">
                    {formatNumber(payOrderModal.total_price - (wallet?.balance || 0))} تومان
                  </span>
                </div>
              </div>
            )}
            <form onSubmit={payOrderModal ? handleDepositFromPayModal : handleDeposit} className="space-y-4">
              <div>
                <label className="block text-cafe-light/70 text-sm mb-1">مبلغ (تومان) *</label>
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  required
                  min="1000"
                  placeholder={payOrderModal ? `حداقل ${formatNumber(payOrderModal.total_price - (wallet?.balance || 0))} تومان` : 'حداقل ۱۰۰۰ تومان'}
                  defaultValue={payOrderModal ? Math.max(1000, payOrderModal.total_price - (wallet?.balance || 0)) : ''}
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
                  onClick={() => setShowDepositModal(false)}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-cafe-light font-bold py-2 rounded-lg transition-all"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Order Modal */}
      {payOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !payingOrder && setPayOrderModal(null)}
          />
          <div className="relative glass-panel p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold text-cafe-light mb-4">پرداخت سفارش</h2>
            <div className="space-y-4">
              <div className="glass-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-cafe-light/60 text-sm">سفارش #{payOrderModal.id}</span>
                  <span className="text-cafe-accent font-bold text-lg">
                    {Number(payOrderModal.total_price).toLocaleString('en-US')} تومان
                  </span>
                </div>
                <div className="text-cafe-light/40 text-xs">
                  {new Date(payOrderModal.created_at).toLocaleDateString('fa-IR', {
                    year: 'numeric', month: 'long', day: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  })}
                </div>
              </div>
              <div className="glass-card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Wallet className="w-5 h-5 text-cafe-accent" />
                  <span className="text-cafe-light font-medium">موجودی کیف پول</span>
                </div>
                <div className="text-cafe-accent font-bold text-xl">
                  {formatNumber(wallet?.balance)} تومان
                </div>
                {wallet?.balance < payOrderModal.total_price && (
                  <div className="text-red-400 text-sm mt-2 flex items-center gap-1">
                    <span>⚠️</span>
                    <span>موجودی کافی نیست (کسری: {formatNumber(payOrderModal.total_price - (wallet?.balance || 0))} تومان)</span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                {wallet?.balance < payOrderModal.total_price ? (
                  <button
                    onClick={() => setShowDepositModal(true)}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                  >
                    <Wallet className="w-5 h-5" />
                    شارژ کیف پول
                  </button>
                ) : (
                  <button
                    onClick={handlePayOrder}
                    disabled={payingOrder}
                    className="flex-1 bg-cafe-accent hover:bg-cafe-accent/80 disabled:opacity-50 disabled:cursor-not-allowed text-cafe-dark font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                  >
                    {payingOrder ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        در حال پرداخت...
                      </>
                    ) : (
                      'پرداخت با کیف پول'
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPayOrderModal(null)}
                  disabled={payingOrder}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-cafe-light font-bold py-3 rounded-xl transition-all"
                >
                  انصراف
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCart && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowCart(false)}
          />
          <div className="relative w-full max-w-md bg-cafe-dark border-l border-white/10 p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">سبد خرید</h2>
              <button
                onClick={() => setShowCart(false)}
                className="text-cafe-light hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="text-cafe-light/60 text-center py-8">سبد خرید خالی است.</p>
            ) : (
              <>
                <div className="space-y-4 mb-6">
                  {cart.map((item) => (
                    <div key={item.id} className="glass-panel p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-white font-medium">{item.title}</h4>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                            className="bg-white/10 hover:bg-white/20 p-1 rounded"
                          >
                            <Minus className="w-4 h-4 text-white" />
                          </button>
                          <span className="text-white w-6 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, 1)}
                            className="bg-white/10 hover:bg-white/20 p-1 rounded"
                          >
                            <Plus className="w-4 h-4 text-white" />
                          </button>
                        </div>
                        <span className="text-cafe-accent font-bold">
                          {Number(item.price * item.quantity).toLocaleString('en-US')} تومان
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-white/10 pt-4 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-white font-bold">جمع کل:</span>
                    <span className="text-cafe-accent font-bold text-xl">
                      {Number(totalPrice).toLocaleString('en-US')} تومان
                    </span>
                  </div>

                  {/* Wallet Payment Option */}
                  {wallet && !walletLoading && (
                    <div className="glass-card p-4 mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-5 h-5 text-cafe-accent" />
                          <span className="text-cafe-light font-medium">پرداخت با کیف پول</span>
                        </div>
                        <span className="text-cafe-accent text-sm">
                          موجودی: {formatNumber(wallet.balance)} تومان
                        </span>
                      </div>
                      {wallet.balance >= totalPrice ? (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={useWalletPayment}
                            onChange={(e) => setUseWalletPayment(e.target.checked)}
                            className="w-4 h-4 rounded accent-cafe-accent"
                          />
                          <span className="text-cafe-light/80 text-sm">
                            پرداخت از کیف پول ({formatNumber(totalPrice)} تومان)
                          </span>
                        </label>
                      ) : (
                        <div className="text-red-400 text-sm">
                          موجودی کیف پول کافی نیست
                        </div>
                      )}
                    </div>
                  )}

                  <input
                    type="number"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="شماره میز"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-cafe-light/40 mb-4 text-center"
                  />
                  <button
                    onClick={handleOrder}
                    className="w-full bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold py-3 rounded-xl transition-colors"
                  >
                    {useWalletPayment ? 'پرداخت و ثبت سفارش' : 'ثبت سفارش'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}