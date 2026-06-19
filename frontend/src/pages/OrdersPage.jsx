import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../hooks/useSocket';
import CreateOrderModal from '../components/orders/CreateOrderModal';

const API_BASE_URL = '/api';

export default function OrdersPage({ user, getAuthHeader }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { socket, on } = useSocket(user);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [canUpdateStatus, setCanUpdateStatus] = useState(false);
  const [statusLogs, setStatusLogs] = useState({});
  const [expandedOrder, setExpandedOrder] = useState(null);
  const isMountedRef = useRef(true);

  // بررسی دسترسی تغییر وضعیت
  useEffect(() => {
    const checkAccess = async () => {
      // باریستا همیشه دسترسی دارد
      if (user?.role === 'barista') {
        setCanUpdateStatus(true);
        return;
      }
      // برای سایر نقش‌ها، تنظیمات را چک کن
      try {
        const res = await fetch(`${API_BASE_URL}/barista/settings`, {
          headers: getAuthHeader(),
        });
        if (res.ok) {
          const data = await res.json();
          setCanUpdateStatus(data.data?.allow_others_to_update || false);
        }
      } catch (err) {
        console.error('Error checking access:', err);
        setCanUpdateStatus(false);
      }
    };
    checkAccess();
  }, [getAuthHeader, user?.role]);

  // دریافت لاگ تغییرات وضعیت یک سفارش
  const fetchStatusLogs = async (orderId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/barista/order-logs/${orderId}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        setStatusLogs((prev) => ({ ...prev, [orderId]: data.data || [] }));
      }
    } catch (err) {
      console.error('Error fetching status logs:', err);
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
          setOrders(data.data || []);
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
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
      );
    });

    on('ORDER_READY', (readyOrder) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === readyOrder.id ? readyOrder : o))
      );
    });
  }, [socket, on]);

  // تغییر وضعیت سفارش
  const updateStatus = async (id, newStatus) => {
    try {
      const response = await fetch(`${API_BASE_URL}/orders/${id}/status`, {
        method: 'PATCH',
        headers: {
          ...getAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'خطا در تغییر وضعیت');
      }
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o))
      );
      // بروزرسانی لاگ‌ها اگر باز هستند
      if (expandedOrder === id) {
        fetchStatusLogs(id);
      }
    } catch (err) {
      console.error('Update status error:', err);
      setError(err.message || 'خطا در تغییر وضعیت سفارش');
    }
  };

  // نمایش/مخفی کردن لاگ‌های یک سفارش
  const toggleLogs = (orderId) => {
    if (expandedOrder === orderId) {
      setExpandedOrder(null);
    } else {
      setExpandedOrder(orderId);
      if (!statusLogs[orderId]) {
        fetchStatusLogs(orderId);
      }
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
        <div className="text-4xl mb-4 animate-spin">☕</div>
        <p className="text-cafe-light/60">در حال بارگذاری سفارشات...</p>
      </div>
    );
  }

  // بررسی مجوز ایجاد سفارش
  const canCreateOrder = user?.role === 'admin' || user?.role === 'waiter';

  const handleOrderSuccess = () => {
    // سفارش جدید به طور خودکار از طریق سوکت اضافه می‌شود، اما می‌توانیم اینجا هم کاری انجام دهیم
  };

  return (
    <div className="space-y-6">
      {/* Header with Create Button */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cafe-light">مدیریت سفارشات</h1>
        {canCreateOrder && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold px-6 py-3 rounded-xl transition-all duration-200 flex items-center gap-2"
          >
            <span>➕</span> ثبت سفارش جدید
          </button>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-bold text-yellow-400">
            {orders.filter((o) => o.status === 'pending').length}
          </div>
          <div className="text-cafe-light/50 text-sm">در انتظار</div>
        </div>
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-bold text-blue-400">
            {orders.filter((o) => o.status === 'preparing').length}
          </div>
          <div className="text-cafe-light/50 text-sm">در حال آماده‌سازی</div>
        </div>
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-bold text-green-400">
            {orders.filter((o) => o.status === 'ready').length}
          </div>
          <div className="text-cafe-light/50 text-sm">آماده تحویل</div>
        </div>
        <div className="glass-card p-4 text-center">
          <div className="text-2xl font-bold text-cafe-accent">
            {orders.length}
          </div>
          <div className="text-cafe-light/50 text-sm">کل سفارشات</div>
        </div>
      </div>

      {/* خطا */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Orders Grid - 3 Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Column 1: Pending Orders */}
        <div className="glass-panel p-4">
          <h2 className="text-lg font-bold text-yellow-400 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-yellow-400 rounded-full"></span>
            در انتظار ({orders.filter((o) => o.status === 'pending').length})
          </h2>
          <div className="space-y-3">
            {orders
              .filter((o) => o.status === 'pending')
              .map((order) => (
                <div key={order.id} className="glass-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-cafe-accent font-bold">میز {order.table_number || order.id}</span>
                    <span className="text-cafe-light/40 text-sm">{getOrderTime(order.created_at)}</span>
                  </div>
                  <ul className="text-cafe-light/70 text-sm mb-4 space-y-1">
                    {getItemNames(order.items).map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                   {canUpdateStatus && (
                     <button
                       onClick={() => updateStatus(order.id, 'preparing')}
                       className="w-full bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 py-2 rounded-lg transition-all duration-200 text-sm font-bold"
                     >
                       شروع آماده‌سازی →
                     </button>
                   )}
                   {!canUpdateStatus && (
                     <div className="text-center text-cafe-light/30 text-xs py-2">
                       🔒 فقط باریستا مجاز به تغییر وضعیت است
                     </div>
                   )}
                   <button
                     onClick={() => toggleLogs(order.id)}
                     className="w-full mt-2 text-cafe-light/40 hover:text-cafe-light/60 text-xs transition-all"
                   >
                     {expandedOrder === order.id ? 'بستن تاریخچه ▲' : '📋 تاریخچه تغییرات'}
                   </button>
                   {expandedOrder === order.id && statusLogs[order.id] && (
                     <div className="mt-2 bg-black/20 rounded-lg p-2 text-xs space-y-1">
                       {statusLogs[order.id].length === 0 ? (
                         <div className="text-cafe-light/30 text-center">تغییری ثبت نشده</div>
                       ) : (
                         statusLogs[order.id].map((log) => (
                           <div key={log.id} className="flex items-center justify-between text-cafe-light/50">
                             <span>{log.changed_by_email || 'نامشخص'}</span>
                             <span>{log.old_status} → {log.new_status}</span>
                             <span>{new Date(log.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</span>
                           </div>
                         ))
                       )}
                     </div>
                   )}
                 </div>
               ))}
             {orders.filter((o) => o.status === 'pending').length === 0 && (
               <div className="text-center text-cafe-light/30 py-8">سفارشی وجود ندارد</div>
             )}
           </div>
         </div>

         {/* Column 2: Preparing Orders */}
        <div className="glass-panel p-4">
          <h2 className="text-lg font-bold text-blue-400 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-blue-400 rounded-full"></span>
            در حال آماده‌سازی ({orders.filter((o) => o.status === 'preparing').length})
          </h2>
          <div className="space-y-3">
            {orders
              .filter((o) => o.status === 'preparing')
              .map((order) => (
                <div key={order.id} className="glass-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-cafe-accent font-bold">میز {order.table_number || order.id}</span>
                    <span className="text-cafe-light/40 text-sm">{getOrderTime(order.created_at)}</span>
                  </div>
                  <ul className="text-cafe-light/70 text-sm mb-4 space-y-1">
                    {getItemNames(order.items).map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                   {canUpdateStatus && (
                     <button
                       onClick={() => updateStatus(order.id, 'ready')}
                       className="w-full bg-green-500/20 hover:bg-green-500/30 text-green-400 py-2 rounded-lg transition-all duration-200 text-sm font-bold"
                     >
                       آماده شد ✓
                     </button>
                   )}
                   {!canUpdateStatus && (
                     <div className="text-center text-cafe-light/30 text-xs py-2">
                       🔒 فقط باریستا مجاز به تغییر وضعیت است
                     </div>
                   )}
                   <button
                     onClick={() => toggleLogs(order.id)}
                     className="w-full mt-2 text-cafe-light/40 hover:text-cafe-light/60 text-xs transition-all"
                   >
                     {expandedOrder === order.id ? 'بستن تاریخچه ▲' : '📋 تاریخچه تغییرات'}
                   </button>
                   {expandedOrder === order.id && statusLogs[order.id] && (
                     <div className="mt-2 bg-black/20 rounded-lg p-2 text-xs space-y-1">
                       {statusLogs[order.id].length === 0 ? (
                         <div className="text-cafe-light/30 text-center">تغییری ثبت نشده</div>
                       ) : (
                         statusLogs[order.id].map((log) => (
                           <div key={log.id} className="flex items-center justify-between text-cafe-light/50">
                             <span>{log.changed_by_email || 'نامشخص'}</span>
                             <span>{log.old_status} → {log.new_status}</span>
                             <span>{new Date(log.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</span>
                           </div>
                         ))
                       )}
                     </div>
                   )}
                 </div>
               ))}
             {orders.filter((o) => o.status === 'preparing').length === 0 && (
               <div className="text-center text-cafe-light/30 py-8">سفارشی وجود ندارد</div>
             )}
           </div>
         </div>

         {/* Column 3: Ready Orders */}
        <div className="glass-panel p-4">
          <h2 className="text-lg font-bold text-green-400 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 bg-green-400 rounded-full"></span>
            آماده تحویل ({orders.filter((o) => o.status === 'ready').length})
          </h2>
          <div className="space-y-3">
            {orders
              .filter((o) => o.status === 'ready')
              .map((order) => (
                <div key={order.id} className="glass-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-cafe-accent font-bold">میز {order.table_number || order.id}</span>
                    <span className="text-cafe-light/40 text-sm">{getOrderTime(order.created_at)}</span>
                  </div>
                  <ul className="text-cafe-light/70 text-sm mb-4 space-y-1">
                    {getItemNames(order.items).map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                   {canUpdateStatus && (
                     <button
                       onClick={() => updateStatus(order.id, 'delivered')}
                       className="w-full bg-cafe-accent/20 hover:bg-cafe-accent/30 text-cafe-accent py-2 rounded-lg transition-all duration-200 text-sm font-bold"
                     >
                       تحویل شد 🎉
                     </button>
                   )}
                   {!canUpdateStatus && (
                     <div className="text-center text-cafe-light/30 text-xs py-2">
                       🔒 فقط باریستا مجاز به تغییر وضعیت است
                     </div>
                   )}
                   <button
                     onClick={() => toggleLogs(order.id)}
                     className="w-full mt-2 text-cafe-light/40 hover:text-cafe-light/60 text-xs transition-all"
                   >
                     {expandedOrder === order.id ? 'بستن تاریخچه ▲' : '📋 تاریخچه تغییرات'}
                   </button>
                   {expandedOrder === order.id && statusLogs[order.id] && (
                     <div className="mt-2 bg-black/20 rounded-lg p-2 text-xs space-y-1">
                       {statusLogs[order.id].length === 0 ? (
                         <div className="text-cafe-light/30 text-center">تغییری ثبت نشده</div>
                       ) : (
                         statusLogs[order.id].map((log) => (
                           <div key={log.id} className="flex items-center justify-between text-cafe-light/50">
                             <span>{log.changed_by_email || 'نامشخص'}</span>
                             <span>{log.old_status} → {log.new_status}</span>
                             <span>{new Date(log.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</span>
                           </div>
                         ))
                       )}
                     </div>
                   )}
                 </div>
               ))}
             {orders.filter((o) => o.status === 'ready').length === 0 && (
               <div className="text-center text-cafe-light/30 py-8">سفارشی وجود ندارد</div>
             )}
          </div>
        </div>
      </div>

      {/* Create Order Modal */}
      {canCreateOrder && (
        <CreateOrderModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={handleOrderSuccess}
          getAuthHeader={getAuthHeader}
        />
      )}
    </div>
  );
}
