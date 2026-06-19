import { useState, useMemo } from 'react';
import ProductCard from './ProductCard';
import ProductFilters from './ProductFilters';

export default function ProductList({ products, loading, onEdit, onDelete, isAdmin }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // فیلتر محصولات
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // فیلتر جستجو
      const matchesSearch =
        searchQuery === '' ||
        product.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchQuery.toLowerCase());

      // فیلتر دسته‌بندی
      const matchesCategory =
        selectedCategory === 'all' || product.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <div className="text-4xl mb-4 animate-spin">☕</div>
        <p className="text-cafe-light/60">در حال بارگذاری محصولات...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* فیلترها */}
      <ProductFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />

      {/* آمار */}
      <div className="flex items-center justify-between">
        <p className="text-cafe-light/60 text-sm">
          {filteredProducts.length} محصول از {products.length} محصول
        </p>
      </div>

      {/* گرید محصولات */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onEdit={onEdit}
              onDelete={onDelete}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      ) : (
        <div className="glass-panel p-12 text-center">
          <span className="text-5xl block mb-4">📦</span>
          <p className="text-cafe-light/60 text-lg">
            {products.length === 0
              ? 'هنوز محصولی ثبت نشده است'
              : 'محصولی با این فیلترها یافت نشد'}
          </p>
        </div>
      )}
    </div>
  );
}