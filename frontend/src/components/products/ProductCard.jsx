import { getFullImageUrl } from '../../utils/imageUrl';

export default function ProductCard({ product, onEdit, onDelete, isAdmin }) {
  // تبدیل قیمت به فرمت با جداکننده هزارگان
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US').format(Number(price)) + ' تومان';
  };

  // آیکون دسته‌بندی
  const getCategoryIcon = (category) => {
    const icons = {
      coffee: '☕',
      tea: '🍵',
      cold: '🧊',
      dessert: '🍰',
      food: '🍔',
      other: '📦',
    };
    return icons[category] || '📦';
  };

  // نام فارسی دسته‌بندی
  const getCategoryName = (category) => {
    const names = {
      coffee: 'قهوه',
      tea: 'چای',
      cold: 'نوشیدنی سرد',
      dessert: 'دسر',
      food: 'غذا',
      other: 'سایر',
    };
    return names[category] || category;
  };

  return (
    <div className="glass-card p-5 flex flex-col gap-3">
      {/* تصویر محصول */}
      {product.image_url ? (
        <div className="w-full h-40 rounded-xl overflow-hidden mb-2">
          <img
            src={getFullImageUrl(product.image_url)}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="w-full h-40 rounded-xl bg-white/5 flex items-center justify-center mb-2">
          <span className="text-5xl">{getCategoryIcon(product.category)}</span>
        </div>
      )}

      {/* هدر کارت */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h3 className="text-cafe-light font-bold text-lg">{product.title}</h3>
            <span className="text-cafe-accent/70 text-xs bg-cafe-accent/10 px-2 py-0.5 rounded-full">
              {getCategoryName(product.category)}
            </span>
          </div>
        </div>
      </div>

      {/* توضیحات */}
      {product.description && (
        <p className="text-cafe-light/60 text-sm leading-relaxed line-clamp-2">
          {product.description}
        </p>
      )}

      {/* قیمت */}
      <div className="mt-auto pt-3 border-t border-white/5">
        <span className="text-cafe-accent font-bold text-lg">
          {formatPrice(product.price)}
        </span>
      </div>

      {/* دکمه‌های عملیات (فقط برای ادمین) */}
      {isAdmin && (
        <div className="flex gap-2 pt-2">
          <button
            onClick={() => onEdit(product)}
            className="flex-1 flex items-center justify-center gap-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 py-2 rounded-lg transition-all duration-200 text-sm font-medium"
          >
            <span>✏️</span>
            <span>ویرایش</span>
          </button>
          <button
            onClick={() => onDelete(product)}
            className="flex-1 flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 py-2 rounded-lg transition-all duration-200 text-sm font-medium"
          >
            <span>🗑️</span>
            <span>حذف</span>
          </button>
        </div>
      )}
    </div>
  );
}