import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Coffee, LogIn, Loader2 } from 'lucide-react';

function PublicMenuPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    let mounted = true;
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        if (!res.ok) throw new Error('خطا در دریافت محصولات');
        const data = await res.json();
        if (mounted) setProducts(data.data || []);
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchProducts();
    return () => { mounted = false; };
  }, []);

  const categories = ['all', ...new Set(products.map((p) => p.category).filter(Boolean))];
  const filtered = activeCategory === 'all' ? products : products.filter((p) => p.category === activeCategory);

  const formatNumber = (num) => new Intl.NumberFormat('fa-IR').format(Math.round(num || 0));

  const categoryLabels = {
    all: 'همه',
    hot_drinks: 'نوشیدنی گرم',
    cold_drinks: 'نوشیدنی سرد',
    cakes: 'کیک و دسر',
    snacks: 'میان‌وعده',
  };

  return (
    <div dir="rtl" className="min-h-screen bg-cafe-dark">
      {/* هدر */}
      <header className="sticky top-0 z-50 backdrop-blur-lg bg-cafe-dark/80 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-cafe-accent/20 flex items-center justify-center">
              <Coffee className="w-5 h-5 text-cafe-accent" />
            </div>
            <h1 className="text-lg font-bold text-white">کافه ما</h1>
          </div>
          <Link
            to="/login"
            className="flex items-center gap-2 bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold px-4 py-2 rounded-lg transition-all text-sm"
          >
            <LogIn className="w-4 h-4" />
            ورود
          </Link>
        </div>
      </header>

      {/* بنر */}
      <section className="relative py-16 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-cafe-accent/5 to-transparent"></div>
        <div className="relative z-10 max-w-2xl mx-auto px-4">
          <div className="text-6xl mb-4">☕</div>
          <h2 className="text-3xl font-bold text-white mb-3">به کافه ما خوش آمدید</h2>
          <p className="text-cafe-light/60">بهترین نوشیدنی‌ها و دسرها با کیفیت عالی</p>
        </div>
      </section>

      {/* دسته‌بندی */}
      <div className="max-w-6xl mx-auto px-4 mb-8">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                activeCategory === cat
                  ? 'bg-cafe-accent text-cafe-dark'
                  : 'bg-white/5 text-cafe-light/60 hover:bg-white/10'
              }`}
            >
              {categoryLabels[cat] || cat}
            </button>
          ))}
        </div>
      </div>

      {/* محصولات */}
      <main className="max-w-6xl mx-auto px-4 pb-16">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-cafe-accent animate-spin mb-4" />
            <p className="text-cafe-light/60">در حال بارگذاری...</p>
          </div>
        ) : error ? (
          <div className="text-center py-20 text-red-400">{error}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-cafe-light/40">محصولی یافت نشد</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((product) => (
              <div
                key={product.id}
                className="glass-card overflow-hidden group hover:scale-[1.02] transition-transform duration-300"
              >
                <div className="aspect-square bg-white/5 overflow-hidden">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl text-cafe-light/20">
                      ☕
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-white font-bold mb-1">{product.title}</h3>
                  {product.description && (
                    <p className="text-cafe-light/50 text-xs mb-3 line-clamp-2">{product.description}</p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-cafe-accent font-bold text-sm">
                      {formatNumber(product.price)} تومان
                    </span>
                    <span className="text-cafe-light/30 text-xs">
                      {categoryLabels[product.category] || product.category}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* فوتر */}
      <footer className="border-t border-white/10 py-6 text-center">
        <p className="text-cafe-light/30 text-xs">
          نسخه ۱.۰ | ساخته شده با React + Tailwind CSS v4
        </p>
      </footer>
    </div>
  );
}

export default PublicMenuPage;