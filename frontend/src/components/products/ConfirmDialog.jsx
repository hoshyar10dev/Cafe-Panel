export default function ConfirmDialog({ title, message, onConfirm, onCancel, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* پس‌زمینه تار */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* مودال تأیید */}
      <div className="relative glass-panel p-6 w-full max-w-sm">
        {/* آیکون */}
        <div className="text-center mb-4">
          <span className="text-5xl">⚠️</span>
        </div>

        {/* عنوان */}
        <h3 className="text-xl font-bold text-cafe-light text-center mb-2">
          {title}
        </h3>

        {/* پیام */}
        <p className="text-cafe-light/60 text-center mb-6">
          {message}
        </p>

        {/* دکمه‌ها */}
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 font-bold py-3 rounded-xl transition-all duration-200 disabled:opacity-50"
          >
            {loading ? '⏳ در حال حذف...' : '🗑️ بله، حذف شود'}
          </button>
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-cafe-light py-3 rounded-xl transition-all duration-200"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}