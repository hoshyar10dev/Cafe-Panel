const CATEGORIES = [
  { value: 'all', label: 'همه', icon: '📋' },
  { value: 'coffee', label: 'قهوه', icon: '☕' },
  { value: 'tea', label: 'چای', icon: '🍵' },
  { value: 'cold', label: 'نوشیدنی سرد', icon: '🧊' },
  { value: 'dessert', label: 'دسر', icon: '🍰' },
  { value: 'food', label: 'غذا', icon: '🍔' },
  { value: 'other', label: 'سایر', icon: '📦' },
];

export default function ProductFilters({ searchQuery, onSearchChange, selectedCategory, onCategoryChange }) {
  return (
    <div className="glass-panel p-4 space-y-4">
      {/* جستجو */}
      <div className="relative">
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-cafe-light/40">
          🔍
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="جستجوی محصول..."
          className="w-full bg-white/5 border border-white/10 rounded-xl pr-12 pl-4 py-3 text-cafe-light placeholder-cafe-light/30 focus:outline-none focus:border-cafe-accent/50 transition-colors"
        />
      </div>

      {/* فیلتر دسته‌بندی */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => onCategoryChange(cat.value)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              selectedCategory === cat.value
                ? 'bg-cafe-accent/20 border border-cafe-accent/50 text-cafe-accent'
                : 'bg-white/5 border border-white/10 text-cafe-light/60 hover:border-white/20 hover:text-cafe-light/80'
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}