import { useState } from 'react';
import { getFullImageUrl } from '../../utils/imageUrl';
import ImageCropper from './ImageCropper';

const CATEGORIES = [
  { value: 'coffee', label: 'قهوه', icon: '☕' },
  { value: 'tea', label: 'چای', icon: '🍵' },
  { value: 'cold', label: 'نوشیدنی سرد', icon: '🧊' },
  { value: 'dessert', label: 'دسر', icon: '🍰' },
  { value: 'food', label: 'غذا', icon: '🍔' },
  { value: 'other', label: 'سایر', icon: '📦' },
];

export default function ProductForm({ product, onSubmit, onCancel, loading }) {
  const initialData = product ? {
    title: product.title || '',
    description: product.description || '',
    price: product.price?.toString() || '',
    category: product.category || 'coffee',
    image: null,
  } : {
    title: '',
    description: '',
    price: '',
    category: 'coffee',
    image: null,
  };

  const [formData, setFormData] = useState(initialData);
  const [errors, setErrors] = useState({});
  const [imagePreview, setImagePreview] = useState(product?.image_url ? getFullImageUrl(product.image_url) : null);
  const [showCropper, setShowCropper] = useState(false);
  const [cropData, setCropData] = useState(null);
  const [tempImageSrc, setTempImageSrc] = useState(null);

  // اعتبارسنجی فرم
  const validate = () => {
    const newErrors = {};
    if (!formData.title.trim()) {
      newErrors.title = 'عنوان محصول الزامی است';
    }
    if (!formData.price || isNaN(formData.price) || Number(formData.price) <= 0) {
      newErrors.price = 'قیمت معتبر وارد کنید';
    }
    if (!formData.category) {
      newErrors.category = 'دسته‌بندی را انتخاب کنید';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // هندل تغییرات
  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'image' && files && files[0]) {
      const file = files[0];
      setFormData((prev) => ({ ...prev, image: file }));
      const imageUrl = URL.createObjectURL(file);
      setTempImageSrc(imageUrl);
      setShowCropper(true); // نمایش cropper بعد از انتخاب تصویر
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    // پاک کردن خطا هنگام تایپ
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // هندل تکمیل crop
  const handleCropComplete = (cropPercent) => {
    setCropData(cropPercent);
    setImagePreview(tempImageSrc);
    setShowCropper(false);
  };

  // هندل لغو crop
  const handleCropCancel = () => {
    setShowCropper(false);
    setTempImageSrc(null);
    // اگر تصویری قبلاً انتخاب نشده، فایل را پاک کن
    if (!imagePreview) {
      setFormData((prev) => ({ ...prev, image: null }));
    }
  };

  // هندل ارسال فرم
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      title: formData.title.trim(),
      description: formData.description.trim(),
      price: Number(formData.price),
      category: formData.category,
      image: formData.image, // اضافه کردن تصویر به داده‌های ارسالی
      crop: cropData, // اضافه کردن مختصات crop
    });
  };

  const isEditMode = !!product;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* پس‌زمینه تار */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* مودال فرم */}
      <div className="relative glass-panel p-6 w-full max-w-md">
        {/* هدر */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-cafe-accent">
            {isEditMode ? '✏️ ویرایش محصول' : '➕ افزودن محصول جدید'}
          </h2>
          <button
            onClick={onCancel}
            className="text-cafe-light/50 hover:text-cafe-light transition-colors text-2xl"
          >
            ✕
          </button>
        </div>

        {/* فرم */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* عنوان */}
          <div>
            <label className="block text-cafe-light/70 text-sm mb-2">
              عنوان محصول <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="مثلاً: لاته"
              className={`w-full bg-white/5 border ${
                errors.title ? 'border-red-500' : 'border-white/10'
              } rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50 transition-colors`}
              disabled={loading}
            />
            {errors.title && (
              <p className="text-red-400 text-xs mt-1">{errors.title}</p>
            )}
          </div>

          {/* توضیحات */}
          <div>
            <label className="block text-cafe-light/70 text-sm mb-2">
              توضیحات
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="توضیحات محصول (اختیاری)"
              rows={3}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50 transition-colors resize-none"
              disabled={loading}
            />
          </div>

          {/* قیمت */}
          <div>
            <label className="block text-cafe-light/70 text-sm mb-2">
              قیمت (تومان) <span className="text-red-400">*</span>
            </label>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleChange}
              placeholder="مثلاً: 45000"
              min="0"
              className={`w-full bg-white/5 border ${
                errors.price ? 'border-red-500' : 'border-white/10'
              } rounded-xl px-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50 transition-colors`}
              disabled={loading}
            />
            {errors.price && (
              <p className="text-red-400 text-xs mt-1">{errors.price}</p>
            )}
          </div>

          {/* تصویر محصول */}
          <div>
            <label className="block text-cafe-light/70 text-sm mb-2">
              تصویر محصول
            </label>
            <div className="flex items-center gap-4">
              {imagePreview && (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="پیش‌نمایش"
                    className="w-20 h-20 object-cover rounded-xl border border-white/10"
                  />
                  {cropData && (
                    <div className="absolute -top-1 -right-1 bg-cafe-accent text-cafe-dark text-xs w-5 h-5 rounded-full flex items-center justify-center">
                      ✓
                    </div>
                  )}
                </div>
              )}
              <div className="flex-1 flex flex-col gap-2">
                <input
                  type="file"
                  name="image"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-cafe-light file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-cafe-accent/20 file:text-cafe-accent file:cursor-pointer hover:file:bg-cafe-accent/30 transition-colors"
                  disabled={loading}
                />
                {imagePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setTempImageSrc(imagePreview);
                      setShowCropper(true);
                    }}
                    className="text-xs text-cafe-accent hover:text-cafe-accent/80 transition-colors flex items-center gap-1"
                  >
                    <span>✂️</span> ویرایش برش تصویر
                  </button>
                )}
              </div>
            </div>
            {cropData && (
              <p className="text-xs text-cafe-light/50 mt-2">
                📐 ناحیه برش انتخاب شده است
              </p>
            )}
          </div>

          {/* دسته‌بندی */}
          <div>
            <label className="block text-cafe-light/70 text-sm mb-2">
              دسته‌بندی <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => {
                    setFormData((prev) => ({ ...prev, category: cat.value }));
                    if (errors.category) {
                      setErrors((prev) => ({ ...prev, category: '' }));
                    }
                  }}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl border transition-all duration-200 ${
                    formData.category === cat.value
                      ? 'bg-cafe-accent/20 border-cafe-accent/50 text-cafe-accent'
                      : 'bg-white/5 border-white/10 text-cafe-light/60 hover:border-white/20'
                  }`}
                  disabled={loading}
                >
                  <span className="text-xl">{cat.icon}</span>
                  <span className="text-xs">{cat.label}</span>
                </button>
              ))}
            </div>
            {errors.category && (
              <p className="text-red-400 text-xs mt-1">{errors.category}</p>
            )}
          </div>

          {/* دکمه‌ها */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold py-3 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '⏳ در حال ذخیره...' : isEditMode ? '💾 ذخیره تغییرات' : '➕ افزودن محصول'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-cafe-light py-3 rounded-xl transition-all duration-200"
            >
              انصراف
            </button>
          </div>
        </form>
      </div>

      {/* مودال برش تصویر */}
      {showCropper && tempImageSrc && (
        <ImageCropper
          imageSrc={tempImageSrc}
          onCropComplete={handleCropComplete}
          onCancel={handleCropCancel}
        />
      )}
    </div>
  );
}
