import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../hooks/useSocket';

const API_BASE_URL = '/api';

export default function BaristaPage({ user, getAuthHeader }) {
  const { socket, on } = useSocket(user);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [allowOthers, setAllowOthers] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const isMountedRef = useRef(true);

  // دریافت تنظیمات باریستا
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/barista/settings`, {
          headers: getAuthHeader(),
        });
        if (res.ok) {
          const data = await res.json();
          setAllowOthers(data.data?.allow_others_to_update || false);
        }
      } catch (err) {
        console.error('Error fetching barista settings:', err);
      }
    };
    fetchSettings();
  }, [getAuthHeader]);

  // تغییر تنظیمات دسترسی
  const toggleAllowOthers = async () => {
    try {
      setSettingsLoading(true);
      const newValue = !allowOthers;
      const res = await fetch(`${API_BASE_URL}/barista/settings`, {
        method: 'PUT',
        headers: {
          ...getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ allow_others_to_update: newValue }),
      });
      if (!res.ok) throw new Error('خطا در بروزرسانی تنظیمات');
      setAllowOthers(newValue);
      setSuccessMsg(newValue 
        ? '✅ دسترسی تغییر وضعیت برای مدیر و ویتر فعال شد' 
        : '🔒 دسترسی تغییر وضعیت فقط برای باریستا محدود شد'
      );
    } catch (err) {
      setError('خطا در تغییر تنظیمات: ' + err.message);
    } finally {
      setSettingsLoading(false);
    }
  };

  // بارگذاری اولیه سفارشات
  useEffect(() => {
    isMountedRef.current = true;

    const loadOrders = async () => {
      try {
        if (isMountedRef.current) setLoading(true);
        const response = await fetch(`${API_BASE_URL}/orders`, {
          headers: getAuthHeader(),
        });
        if (!response.ok) throw new Error('خطا در دریافت سفارشات');
        const data = await response.json();
        if (isMountedRef.current) {
          // فقط سفارشات در انتظار و در حال آماده‌سازی
          const filtered = (data.data || []).filter(
            (o) => o.status === 'pending' || o.status === 'preparing'
          );
          setOrders(filtered);
          setError(null);
        }
      } catch (err) {
        console.error('Fetch orders error:', err);
        if (isMountedRef.current) setError('خطا در بارگذاری سفارشات');
      } finally {
        if (isMountedRef.current) setLoading(false);
      }
    };

    loadOrders();

    return () => {
      isMountedRef.current = false;
    };
  }, [getAuthHeader]);

  // گوش دادن به رویدادهای زنده سوکت
  useEffect(() => {
    if (!socket?.current) return;

    on('NEW_ORDER', (newOrder) => {
      setOrders((prev) => [newOrder, ...prev]);
    });

    on('ORDER_UPDATED', (updatedOrder) => {
      // اگر وضعیت به delivered یا canceled تغییر کرد، از لیست حذف شود
      if (updatedOrder.status === 'delivered' || updatedOrder.status === 'canceled') {
        setOrders((prev) => prev.filter((o) => o.id !== updatedOrder.id));
      } else {
        setOrders((prev) =>
          prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
        );
      }
    });

    on('ORDER_READY', (readyOrder) => {
      // سفارش آماده شده از لیست باریستا حذف شود
      setOrders((prev) => prev.filter((o) => o.id !== readyOrder.id));
    });
  }, [socket, on]);

  // تغییر وضعیت سفارش
  const updateStatus = async (id, newStatus) => {
    try {
      setSuccessMsg(null);
      const response = await fetch(`${API_BASE_URL}/orders/${id}/status`, {
        method: 'PATCH',
        headers: {
          ...getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error('خطا در تغییر وضعیت');
      
      // نمایش پیام موفقیت
      const statusLabels = {
        preparing: 'در حال آماده‌سازی',
        ready: 'آماده تحویل',
      };
      setSuccessMsg(`سفارش با موفقیت به "${statusLabels[newStatus]}" تغییر کرد`);
      
      // به‌روزرسانی محلی
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o))
      );
    } catch (err) {
      console.error('Update status error:', err);
      setError('خطا در تغییر وضعیت سفارش');
    }
  };

  // استخراج نام آیتم‌ها از order items
  const getItemNames = (items) => {
    if (!items) return [];
    return items.map((item) => `${item.product_name || `آیتم #${item.product_id}`} (×${item.quantity})`);
  };

  // استخراج زمان از created_at
  const getOrderTime = (createdAt) => {
    if (!createdAt) return '--:--';
    const date = new Date(createdAt);
    return date.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <div className="text-4xl mb-4 animate-spin"></div>
        <p className="text-cafe-light/60">در حال بارگذاری سفارشات...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-cafe-light">پنل باریستا</h1>
          <p className="text-cafe-light/50 text-sm mt-1">مدیریت سفارشات نوشیدنی</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-3xl">👨‍🍳</span>
          <span className="text-cafe-accent font-bold">{user?.name || user?.email}</span>
        </div>
      </div>

      {/* Access Control Toggle */}
      <div className="glass-card p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{allowOthers ? '🔓' : '🔒'}</span>
          <div>
            <div className="text-cafe-light font-bold text-sm">
              دسترسی تغییر وضعیت سفارشات
            </div>
            <div className="text-cafe-light/50 text-xs mt-1">
              {allowOthers 
                ? 'مدیر و ویتر می‌توانند وضعیت سفارشات را تغییر دهند' 
                : 'فقط باریستا مجاز به تغییر وضعیت سفارشات است'}
            </div>
          </div>
        </div>
        <button
          onClick={toggleAllowOthers}
          disabled={settingsLoading}
          className={`relative w-14 h-7 rounded-full transition-all duration-300 ${
            allowOthers 
              ? 'bg-green-500' 
              : 'bg-white/20'
          } ${settingsLoading ? 'opacity-50' : ''}`}
        >
          <span 
            className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow-md transition-all duration-300 ${
              allowOthers ? 'right-0.5' : 'left-0.5'
            }`}
          />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-bold text-yellow-400">
            {orders.filter((o) => o.status === 'pending').length}
          </div>
          <div className="text-cafe-light/50 text-sm">سفارش جدید</div>
        </div>
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-bold text-blue-400">
            {orders.filter((o) => o.status === 'preparing').length}
          </div>
          <div className="text-cafe-light/50 text-sm">در حال آماده‌سازی</div>
        </div>
      </div>

      {/* خطا */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* پیام موفقیت */}
      {successMsg && (
        <div className="bg-green-500/20 border border-green-500/30 text-green-400 px-4 py-3 rounded-xl">
          {successMsg}
        </div>
      )}

      {/* Orders Grid - 2 Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Column 1: Pending Orders */}
        <div className="glass-panel p-4">
          <h2 className="text-lg font-bold text-yellow-400 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></span>
            سفارشات جدید ({orders.filter((o) => o.status === 'pending').length})
          </h2>
          <div className="space-y-3">
            {orders
              .filter((o) => o.status === 'pending')
              .map((order) => (
                <div key={order.id} className="glass-card p-4 border-r-4 border-yellow-400/50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-cafe-accent font-bold">میز {order.table_number || order.id}</span>
                    <span className="text-cafe-light/40 text-sm">{getOrderTime(order.created_at)}</span>
                  </div>
                  <ul className="text-cafe-light/70 text-sm mb-4 space-y-1">
                    {getItemNames(order.items).map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                  <button
                    onClick={() => updateStatus(order.id, 'preparing')}
                    className="w-full bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 py-2 rounded-lg transition-all duration-200 text-sm font-bold"
                  >
                    شروع آماده‌سازی →
                  </button>
                </div>
              ))}
            {orders.filter((o) => o.status === 'pending').length === 0 && (
              <div className="text-center text-cafe-light/30 py-8">
                <span className="text-3xl block mb-2">✅</span>
                سفارش جدیدی وجود ندارد
              </div>
            )}
          </div>
        </div>

        {/* Column 2: Preparing Orders */}
        <div className="glass-panel p-4">
          <h2 className="text-lg font-bold text-blue-400 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-blue-400 rounded-full animate-pulse"></span>
            در حال آماده‌سازی ({orders.filter((o) => o.status === 'preparing').length})
          </h2>
          <div className="space-y-3">
            {orders
              .filter((o) => o.status === 'preparing')
              .map((order) => (
                <div key={order.id} className="glass-card p-4 border-r-4 border-blue-400/50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-cafe-accent font-bold">میز {order.table_number || order.id}</span>
                    <span className="text-cafe-light/40 text-sm">{getOrderTime(order.created_at)}</span>
                  </div>
                  <ul className="text-cafe-light/70 text-sm mb-4 space-y-1">
                    {getItemNames(order.items).map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                  <button
                    onClick={() => updateStatus(order.id, 'ready')}
                    className="w-full bg-green-500/20 hover:bg-green-500/30 text-green-400 py-2 rounded-lg transition-all duration-200 text-sm font-bold"
                  >
                    آماده شد ✓
                  </button>
                </div>
              ))}
            {orders.filter((o) => o.status === 'preparing').length === 0 && (
              <div className="text-center text-cafe-light/30 py-8">
                <span className="text-3xl block mb-2">☕</span>
                سفارشی در حال آماده‌سازی نیست
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}