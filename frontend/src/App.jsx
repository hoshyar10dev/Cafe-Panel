import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/layout/Sidebar';
import OrdersPage from './pages/OrdersPage';
import ProductsPage from './pages/ProductsPage';
import ReportsPage from './pages/ReportsPage';
import UsersPage from './pages/UsersPage';
import BaristaPage from './pages/BaristaPage';
import LoginPage from './pages/LoginPage';
import PublicMenuPage from './pages/PublicMenuPage';
import CustomerPage from './pages/CustomerPage';
import PromotionsPage from './pages/PromotionsPage';
import WalletPage from './pages/WalletPage';
import AdminWalletPage from './pages/AdminWalletPage';

// Layout برای کارکنان (ادمین، باریستا، ویتر)
function StaffLayout({ user, logout }) {
  return (
    <div dir="rtl" className="min-h-screen flex bg-cafe-dark">
      <Sidebar user={user} onLogout={logout} />
      <main className="flex-1 p-6 overflow-auto">
        <Outlet />
        <p className="mt-8 text-center text-cafe-light/40 text-sm">
          نسخه ۱.۰ | ساخته شده با React + Tailwind CSS v4 + Socket.io
        </p>
      </main>
    </div>
  );
}

function App() {
  const { user, logout, getAuthHeader, isAuthenticated } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        {/* صفحه عمومی منو - مسیر پیش‌فرض */}
        <Route path="/" element={<PublicMenuPage />} />

        {/* مسیرهای ورود و ثبت‌نام */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<Navigate to="/login" replace />} />

        {/* مسیر مشتری */}
        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRoles={['customer']}>
              <CustomerPage />
            </ProtectedRoute>
          }
        />

        {/* مسیرهای کارکنان */}
        <Route
          element={
            <ProtectedRoute allowedRoles={['admin', 'barista', 'waiter']}>
              <StaffLayout user={user} logout={logout} />
            </ProtectedRoute>
          }
        >
          <Route path="/orders" element={<OrdersPage user={user} getAuthHeader={getAuthHeader} />} />
          <Route path="/products" element={<ProductsPage user={user} getAuthHeader={getAuthHeader} />} />
          <Route path="/reports" element={<ReportsPage user={user} getAuthHeader={getAuthHeader} />} />
          <Route path="/users" element={<UsersPage user={user} getAuthHeader={getAuthHeader} />} />
          <Route path="/barista" element={<BaristaPage user={user} getAuthHeader={getAuthHeader} />} />
          <Route path="/promotions" element={<PromotionsPage getAuthHeader={getAuthHeader} />} />
          <Route path="/wallet" element={<WalletPage getAuthHeader={getAuthHeader} />} />
          <Route path="/admin/wallet" element={<AdminWalletPage getAuthHeader={getAuthHeader} />} />
        </Route>

        {/* مسیر پیش‌فرض برای مسیرهای نامعتبر */}
        <Route
          path="*"
          element={
            isAuthenticated ? (
              user?.role === 'customer' ? (
                <Navigate to="/customer" replace />
              ) : (
                <Navigate to="/orders" replace />
              )
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;