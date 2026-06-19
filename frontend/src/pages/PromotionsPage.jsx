import { useState, useEffect, useCallback } from 'react';

export default function PromotionsPage({ getAuthHeader }) {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState(null);
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discount_type: 'percentage',
    discount_value: '',
    min_order_amount: '',
    max_discount_amount: '',
    max_usage_count: '',
    valid_from: '',
    valid_until: '',
    is_active: true,
  });

  const fetchPromotions = useCallback(async () => {
    try {
      const res = await fetch('/api/promotions', {
        headers: getAuthHeader(),
      });
      if (!res.ok) throw new Error('خطا در دریافت پروموشن‌ها');
      const data = await res.json();
      setPromotions(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [getAuthHeader]);

  // Initial fetch on mount - inlined to avoid cascading setState in effect
  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        const res = await fetch('/api/promotions', {
          headers: getAuthHeader(),
        });
        if (!res.ok) throw new Error('خطا در دریافت پروموشن‌ها');
        const data = await res.json();
        if (!ignore) {
          setPromotions(data.data || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, [getAuthHeader]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = editingPromotion
        ? `/api/promotions/${editingPromotion.id}`
        : '/api/promotions';
      const method = editingPromotion ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(),
        },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error('خطا در ذخیره پروموشن');

      await fetchPromotions();
      resetForm();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('آیا از حذف این پروموشن اطمینان دارید؟')) return;
    try {
      const res = await fetch(`/api/promotions/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader(),
      });
      if (!res.ok) throw new Error('خطا در حذف پروموشن');
      await fetchPromotions();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEdit = (promo) => {
    setEditingPromotion(promo);
    setFormData({
      code: promo.code || '',
      description: promo.description || '',
      discount_type: promo.discount_type || 'percentage',
      discount_value: promo.discount_value || '',
      min_order_amount: promo.min_order_amount || '',
      max_discount_amount: promo.max_discount_amount || '',
      max_usage_count: promo.max_usage_count || '',
      valid_from: promo.valid_from ? new Date(promo.valid_from).toISOString().split('T')[0] : '',
      valid_until: promo.valid_until ? new Date(promo.valid_until).toISOString().split('T')[0] : '',
      is_active: promo.is_active ?? true,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setEditingPromotion(null);
    setFormData({
      code: '',
      description: '',
      discount_type: 'percentage',
      discount_value: '',
      min_order_amount: '',
      max_discount_amount: '',
      max_usage_count: '',
      valid_from: '',
      valid_until: '',
      is_active: true,
    });
    setShowForm(false);
  };

  const formatNumber = (num) => new Intl.NumberFormat('fa-IR').format(Math.round(num || 0));

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <div className="text-4xl mb-4 animate-spin">🎫</div>
        <p className="text-cafe-light/60">در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cafe-light">مدیریت پروموشن‌ها</h1>
        <button
          onClick={() => setShowForm(true)}
          className="bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold px-4 py-2 rounded-lg transition-all"
        >
          + پروموشن جدید
        </button>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-panel p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-cafe-light mb-4">
              {editingPromotion ? 'ویرایش پروموشن' : 'پروموشن جدید'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-cafe-light/70 text-sm mb-1">کد تخفیف *</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  required
                  placeholder="مثلاً SUMMER20"
                />
              </div>

              <div>
                <label className="block text-cafe-light/70 text-sm mb-1">توضیحات</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  rows="2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-cafe-light/70 text-sm mb-1">نوع تخفیف *</label>
                  <select
                    value={formData.discount_type}
                    onChange={(e) => setFormData({ ...formData, discount_type: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  >
                    <option value="percentage">درصدی</option>
                    <option value="fixed">مبلغ ثابت</option>
                  </select>
                </div>
                <div>
                  <label className="block text-cafe-light/70 text-sm mb-1">
                    مقدار تخفیف {formData.discount_type === 'percentage' ? '(٪)' : '(تومان)'} *
                  </label>
                  <input
                    type="number"
                    value={formData.discount_value}
                    onChange={(e) => setFormData({ ...formData, discount_value: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                    required
                    min="0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-cafe-light/70 text-sm mb-1">حداقل مبلغ سفارش (تومان)</label>
                  <input
                    type="number"
                    value={formData.min_order_amount}
                    onChange={(e) => setFormData({ ...formData, min_order_amount: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-cafe-light/70 text-sm mb-1">حداکثر تخفیف (تومان)</label>
                  <input
                    type="number"
                    value={formData.max_discount_amount}
                    onChange={(e) => setFormData({ ...formData, max_discount_amount: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                    min="0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-cafe-light/70 text-sm mb-1">حداکثر تعداد استفاده</label>
                  <input
                    type="number"
                    value={formData.max_usage_count}
                    onChange={(e) => setFormData({ ...formData, max_usage_count: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-cafe-light/70 text-sm mb-1">فعال</label>
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="checkbox"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <span className="text-cafe-light text-sm">فعال باشد</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-cafe-light/70 text-sm mb-1">از تاریخ</label>
                  <input
                    type="date"
                    value={formData.valid_from}
                    onChange={(e) => setFormData({ ...formData, valid_from: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  />
                </div>
                <div>
                  <label className="block text-cafe-light/70 text-sm mb-1">تا تاریخ</label>
                  <input
                    type="date"
                    value={formData.valid_until}
                    onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold py-2 rounded-lg transition-all"
                >
                  {editingPromotion ? 'ذخیره تغییرات' : 'ایجاد پروموشن'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-cafe-light font-bold py-2 rounded-lg transition-all"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Promotions List */}
      <div className="grid gap-4">
        {promotions.map((promo) => (
          <div key={promo.id} className="glass-card p-4 flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-cafe-accent">{promo.code}</span>
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    promo.is_active ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                  }`}
                >
                  {promo.is_active ? 'فعال' : 'غیرفعال'}
                </span>
                <span className="text-xs px-2 py-1 rounded-full bg-white/10 text-cafe-light/60">
                  {promo.discount_type === 'percentage' ? `${promo.discount_value}٪` : `${formatNumber(promo.discount_value)} تومان`}
                </span>
              </div>
              {promo.description && (
                <p className="text-cafe-light/50 text-sm mt-1">{promo.description}</p>
              )}
              <div className="flex items-center gap-4 mt-2 text-xs text-cafe-light/40">
                <span>حداقل سفارش: {formatNumber(promo.min_order_amount)} تومان</span>
                <span>استفاده شده: {promo.used_count || 0}</span>
                {promo.max_usage_count && <span>از {formatNumber(promo.max_usage_count)}</span>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleEdit(promo)}
                className="bg-white/10 hover:bg-white/20 text-cafe-light px-3 py-2 rounded-lg transition-all text-sm"
              >
                ویرایش
              </button>
              <button
                onClick={() => handleDelete(promo.id)}
                className="bg-red-500/20 hover:bg-red-500/30 text-red-400 px-3 py-2 rounded-lg transition-all text-sm"
              >
                حذف
              </button>
            </div>
          </div>
        ))}
        {promotions.length === 0 && (
          <div className="glass-panel p-8 text-center text-cafe-light/40">
            هنوز پروموشنی ایجاد نشده است
          </div>
        )}
      </div>
    </div>
  );
}