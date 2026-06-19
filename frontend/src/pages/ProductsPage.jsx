import { useState } from 'react';
import { useProducts } from '../hooks/useProducts';
import ProductList from '../components/products/ProductList';
import ProductForm from '../components/products/ProductForm';
import ConfirmDialog from '../components/products/ConfirmDialog';

export default function ProductsPage({ user, getAuthHeader }) {
  const isAdmin = user?.role === 'admin';
  const { products, loading, error, createProduct, updateProduct, deleteProduct } = useProducts(getAuthHeader, isAdmin);

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // نمایش پیام موفقیت
  const showSuccess = (message) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // هندل افزودن محصول
  const handleCreate = async (productData) => {
    try {
      setFormLoading(true);
      await createProduct(productData);
      setShowForm(false);
      showSuccess('محصول با موفقیت ایجاد شد');
    } catch (err) {
      alert(err.message || 'خطا در ایجاد محصول');
    } finally {
      setFormLoading(false);
    }
  };

  // هندل ویرایش محصول
  const handleUpdate = async (productData) => {
    try {
      setFormLoading(true);
      await updateProduct(editingProduct.id, productData);
      setEditingProduct(null);
      showSuccess('محصول با موفقیت ویرایش شد');
    } catch (err) {
      alert(err.message || 'خطا در ویرایش محصول');
    } finally {
      setFormLoading(false);
    }
  };

  // هندل حذف محصول
  const handleDelete = async () => {
    try {
      setDeleteLoading(true);
      await deleteProduct(deletingProduct.id);
      setDeletingProduct(null);
      showSuccess('محصول با موفقیت حذف شد');
    } catch (err) {
      alert(err.message || 'خطا در حذف محصول');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* هدر صفحه */}
      <div className="glass-panel p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-cafe-accent flex items-center gap-2">
              <span>📦</span>
              <span>مدیریت محصولات</span>
            </h1>
            <p className="text-cafe-light/50 text-sm mt-1">
              مشاهده، افزودن، ویرایش و حذف محصولات منو
            </p>
          </div>

          {isAdmin && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold px-6 py-3 rounded-xl transition-all duration-200"
            >
              <span>➕</span>
              <span>افزودن محصول جدید</span>
            </button>
          )}
        </div>
      </div>

      {/* پیام خطا */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* پیام موفقیت */}
      {successMessage && (
        <div className="bg-green-500/20 border border-green-500/30 text-green-400 px-4 py-3 rounded-xl animate-pulse">
          ✓ {successMessage}
        </div>
      )}

      {/* لیست محصولات */}
      <ProductList
        products={products}
        loading={loading}
        onEdit={(product) => setEditingProduct(product)}
        onDelete={(product) => setDeletingProduct(product)}
        isAdmin={isAdmin}
      />

      {/* مودال افزودن محصول */}
      {showForm && (
        <ProductForm
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          loading={formLoading}
        />
      )}

      {/* مودال ویرایش محصول */}
      {editingProduct && (
        <ProductForm
          product={editingProduct}
          onSubmit={handleUpdate}
          onCancel={() => setEditingProduct(null)}
          loading={formLoading}
        />
      )}

      {/* مودال تأیید حذف */}
      {deletingProduct && (
        <ConfirmDialog
          title="حذف محصول"
          message={`آیا از حذف "${deletingProduct.title}" مطمئن هستید؟ این عمل قابل بازگشت نیست.`}
          onConfirm={handleDelete}
          onCancel={() => setDeletingProduct(null)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
}