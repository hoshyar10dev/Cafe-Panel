import { useState } from 'react';
import { useProducts } from '../../hooks/useProducts';

export default function CreateOrderModal({ isOpen, onClose, onSuccess, getAuthHeader, user }) {
  const { products, loading: productsLoading } = useProducts(getAuthHeader, true);
  const [cart, setCart] = useState([]);
  const [tableNumber, setTableNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [promotionCode, setPromotionCode] = useState('');
  const [promoResult, setPromoResult] = useState(null);
  const [promoError, setPromoError] = useState(null);
  const [useWallet, setUseWallet] = useState(false);
  const [walletBalance, setWalletBalance] = useState(null);
  const [loadingWallet, setLoadingWallet] = useState(false);

  // محاسبه قیمت کل
  const totalPrice = cart.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
  const discountAmount = promoResult?.discount_amount || 0;
  const finalPrice = Math.max(0, totalPrice - discountAmount);

  // افزودن به سبد
  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          product_id: product.id,
          quantity: 1,
          unit_price: product.price,
          name: product.title,
        },
      ];
    });
  };

  // تغییر تعداد
  const updateQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product_id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : item;
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  // حذف از سبد
  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  };

  // اعمال کد تخفیف
  const applyPromotion = async () => {
    if (!promotionCode.trim()) {
      setPromoError('لطفاً کد تخفیف را وارد کنید');
      return;
    }
    if (totalPrice <= 0) {
      setPromoError('ابتدا محصولی به سبد اضافه کنید');
      return;
    }
    setPromoError(null);
    try {
      const res = await fetch('/api/promotions/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(),
        },
        body: JSON.stringify({
          code: promotionCode.trim(),
          order_amount: totalPrice,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPromoError(data.error || 'کد تخفیف نامعتبر است');
        setPromoResult(null);
        return;
      }
      setPromoResult(data.data);
    } catch {
      setPromoError('خطا در بررسی کد تخفیف');
      setPromoResult(null);
    }
  };

  // برداشتن کد تخفیف
  const removePromotion = () => {
    setPromotionCode('');
    setPromoResult(null);
    setPromoError(null);
  };

  // بررسی موجودی کیف پول
  const checkWallet = async () => {
    setLoadingWallet(true);
    try {
      const res = await fetch('/api/wallet/my-wallet', {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        setWalletBalance(data.data?.balance || 0);
      }
    } catch {
      setWalletBalance(0);
    } finally {
      setLoadingWallet(false);
    }
  };

  // ثبت سفارش
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tableNumber || cart.length === 0) {
      setError('لطفاً شماره میز و حداقل یک محصول را انتخاب کنید.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const body = {
        table_number: parseInt(tableNumber, 10),
        total_price: totalPrice,
        items: cart.map(({ product_id, quantity, unit_price }) => ({
          product_id,
          quantity,
          unit_price,
        })),
      };

      if (promoResult) {
        body.promotion_code = promotionCode.trim();
      }

      if (useWallet && walletBalance > 0) {
        body.use_wallet_payment = true;
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          ...getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'خطا در ثبت سفارش');
      }

      onSuccess();
      resetForm();
      onClose();
    } catch (err) {
      console.error('Create order error:', err);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // بستن مودال با ریست کردن state
  const handleClose = () => {
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setCart([]);
    setTableNumber('');
    setError(null);
    setSearchTerm('');
    setPromotionCode('');
    setPromoResult(null);
    setPromoError(null);
    setUseWallet(false);
    setWalletBalance(null);
  };

  if (!isOpen) return null;

  // فیلتر محصولات بر اساس جستجو
  const filteredProducts = products.filter((p) =>
    p.title && p.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden">
        {/* هدر مودال */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <h2 className="text-xl font-bold text-cafe-accent flex items-center gap-2">
            <span>📝</span> ثبت سفارش جدید
          </h2>
          <button
            onClick={handleClose}
            className="text-cafe-light/50 hover:text-cafe-light transition-colors text-2xl"
          >
            ✕
          </button>
        </div>

        {/* بدنه مودال */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* ستون راست: لیست محصولات */}
          <div className="flex-1 p-6 border-l border-white/10 flex flex-col">
            <h3 className="text-cafe-light font-bold mb-4 flex items-center gap-2">
              <span>📦</span> انتخاب محصولات
            </h3>
            
            {/* جستجو */}
            <input
              type="text"
              placeholder="جستجوی محصول..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50 mb-4"
            />

            {/* لیست محصولات */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
              {productsLoading ? (
                <div className="text-center text-cafe-light/50 py-8">در حال بارگذاری...</div>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center text-cafe-light/50 py-8">محصولی یافت نشد</div>
              ) : (
                filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className="w-full flex items-center justify-between bg-white/5 hover:bg-white/10 border border-white/5 hover:border-cafe-accent/30 rounded-xl p-3 transition-all duration-200 text-right"
                  >
                    <div>
                      <div className="text-cafe-light font-medium">{product.title}</div>
                      <div className="text-cafe-light/50 text-sm mt-1">
                        {Number(product.price).toLocaleString('en-US')} تومان
                      </div>
                    </div>
                    <span className="text-2xl">➕</span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* ستون چپ: سبد خرید و فرم */}
          <div className="w-full md:w-96 p-6 flex flex-col bg-white/5">
            <h3 className="text-cafe-light font-bold mb-4 flex items-center gap-2">
              <span>🛒</span> سبد سفارش
            </h3>

            {/* شماره میز */}
            <div className="mb-4">
              <label className="block text-cafe-light/70 text-sm mb-2">شماره میز *</label>
              <input
                type="number"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="مثال: 5"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50"
              />
            </div>

            {/* آیتم‌های سبد */}
            <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-2 custom-scrollbar">
              {cart.length === 0 ? (
                <div className="text-center text-cafe-light/40 py-8 text-sm">
                  سبد خرید خالی است
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.product_id}
                    className="bg-white/5 border border-white/10 rounded-xl p-3"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-cafe-light text-sm font-medium truncate flex-1">
                        {item.name}
                      </span>
                      <button
                        onClick={() => removeFromCart(item.product_id)}
                        className="text-red-400 hover:text-red-300 text-sm mr-2"
                      >
                        🗑️
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 bg-black/20 rounded-lg p-1">
                        <button
                          onClick={() => updateQuantity(item.product_id, -1)}
                          className="w-7 h-7 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-md text-cafe-light transition-colors"
                        >
                          −
                        </button>
                        <span className="text-cafe-light font-bold w-6 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product_id, 1)}
                          className="w-7 h-7 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-md text-cafe-light transition-colors"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-cafe-accent font-bold text-sm">
                        {Number(item.unit_price * item.quantity).toLocaleString('en-US')} تومان
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* کد تخفیف */}
            {cart.length > 0 && (
              <div className="mb-4">
                <label className="block text-cafe-light/70 text-sm mb-2">کد تخفیف</label>
                {promoResult ? (
                  <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-green-400 font-bold text-sm">✅ {promoResult.promotion_code}</span>
                        <div className="text-green-400/70 text-xs mt-1">
                          تخفیف: {Number(promoResult.discount_amount).toLocaleString('en-US')} تومان
                        </div>
                      </div>
                      <button
                        onClick={removePromotion}
                        className="text-red-400 hover:text-red-300 text-sm"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promotionCode}
                      onChange={(e) => setPromotionCode(e.target.value.toUpperCase())}
                      placeholder="کد تخفیف"
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50 text-sm"
                    />
                    <button
                      onClick={applyPromotion}
                      className="bg-cafe-accent/20 hover:bg-cafe-accent/30 text-cafe-accent px-3 py-2 rounded-xl text-sm transition-all"
                    >
                      اعمال
                    </button>
                  </div>
                )}
                {promoError && (
                  <div className="text-red-400 text-xs mt-1">{promoError}</div>
                )}
              </div>
            )}

            {/* کیف پول */}
            {user?.role === 'customer' && cart.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between">
                  <label className="text-cafe-light/70 text-sm">پرداخت با کیف پول</label>
                  <div className="flex items-center gap-2">
                    {walletBalance === null ? (
                      <button
                        onClick={checkWallet}
                        disabled={loadingWallet}
                        className="text-cafe-accent text-xs hover:underline"
                      >
                        {loadingWallet ? 'در حال بررسی...' : 'بررسی موجودی'}
                      </button>
                    ) : (
                      <>
                        <span className="text-cafe-light/40 text-xs">
                          {Number(walletBalance).toLocaleString('en-US')} تومان
                        </span>
                        <input
                          type="checkbox"
                          checked={useWallet}
                          onChange={(e) => setUseWallet(e.target.checked)}
                          className="w-4 h-4"
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* خطا */}
            {error && (
              <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-3 py-2 rounded-lg text-sm mb-4">
                {error}
              </div>
            )}

            {/* جمع کل و دکمه ثبت */}
            <div className="border-t border-white/10 pt-4">
              <div className="space-y-1 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-cafe-light/50">جمع کل:</span>
                  <span className="text-cafe-light">
                    {Number(totalPrice).toLocaleString('en-US')} تومان
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-green-400/70">تخفیف:</span>
                    <span className="text-green-400">
                      -{Number(discountAmount).toLocaleString('en-US')} تومان
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-cafe-light/70">مبلغ قابل پرداخت:</span>
                  <span className="text-xl font-bold text-cafe-accent">
                    {Number(finalPrice).toLocaleString('en-US')} <span className="text-sm text-cafe-light/50">تومان</span>
                  </span>
                </div>
              </div>
              <button
                onClick={handleSubmit}
                disabled={submitting || cart.length === 0 || !tableNumber}
                className="w-full bg-cafe-accent hover:bg-cafe-accent/80 disabled:bg-cafe-accent/30 disabled:cursor-not-allowed text-cafe-dark font-bold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <span className="animate-spin">⏳</span> در حال ثبت...
                  </>
                ) : (
                  <>
                    <span>✅</span> ثبت سفارش
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}