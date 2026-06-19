import { useState, useEffect, useCallback } from 'react';

const API_BASE_URL = '/api';

export function useProducts(getAuthHeader, isAdmin) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // دریافت همه محصولات
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/products`);
      if (!response.ok) throw new Error('خطا در دریافت محصولات');
      const data = await response.json();
      setProducts(data.data || []);
    } catch (err) {
      console.error('Fetch products error:', err);
      setError('خطا در بارگذاری محصولات');
    } finally {
      setLoading(false);
    }
  }, []);

  // بارگذاری اولیه
  useEffect(() => {
    const loadData = async () => {
      await fetchProducts();
    };
    loadData();
  }, [fetchProducts]);

  // ایجاد محصول جدید
  const createProduct = async (productData) => {
    if (!isAdmin) {
      throw new Error('فقط مدیر سیستم می‌تواند محصول ایجاد کند');
    }
    try {
      const formData = new FormData();
      formData.append('title', productData.title);
      formData.append('description', productData.description || '');
      formData.append('price', productData.price);
      formData.append('category', productData.category);
      if (productData.image) {
        formData.append('image', productData.image);
      }
      // اضافه کردن مختصات crop اگر وجود دارد
      if (productData.crop) {
        formData.append('crop', JSON.stringify(productData.crop));
      }

      const response = await fetch(`${API_BASE_URL}/products`, {
        method: 'POST',
        headers: {
          ...getAuthHeader(),
        },
        body: formData,
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'خطا در ایجاد محصول');
      }
      const result = await response.json();
      setProducts((prev) => [...prev, result.data]);
      return result.data;
    } catch (err) {
      console.error('Create product error:', err);
      throw err;
    }
  };

  // ویرایش محصول
  const updateProduct = async (id, productData) => {
    if (!isAdmin) {
      throw new Error('فقط مدیر سیستم می‌تواند محصول را ویرایش کند');
    }
    try {
      const formData = new FormData();
      formData.append('title', productData.title);
      formData.append('description', productData.description || '');
      formData.append('price', productData.price);
      formData.append('category', productData.category);
      if (productData.image) {
        formData.append('image', productData.image);
      }
      // اضافه کردن مختصات crop اگر وجود دارد
      if (productData.crop) {
        formData.append('crop', JSON.stringify(productData.crop));
      }

      const response = await fetch(`${API_BASE_URL}/products/${id}`, {
        method: 'PUT',
        headers: {
          ...getAuthHeader(),
        },
        body: formData,
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'خطا در ویرایش محصول');
      }
      const result = await response.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? result.data : p))
      );
      return result.data;
    } catch (err) {
      console.error('Update product error:', err);
      throw err;
    }
  };

  // حذف محصول
  const deleteProduct = async (id) => {
    if (!isAdmin) {
      throw new Error('فقط مدیر سیستم می‌تواند محصول را حذف کند');
    }
    try {
      const response = await fetch(`${API_BASE_URL}/products/${id}`, {
        method: 'DELETE',
        headers: getAuthHeader(),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'خطا در حذف محصول');
      }
      setProducts((prev) => prev.filter((p) => p.id !== id));
      return true;
    } catch (err) {
      console.error('Delete product error:', err);
      throw err;
    }
  };

  return {
    products,
    loading,
    error,
    fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
  };
}