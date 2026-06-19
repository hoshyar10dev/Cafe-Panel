import { useState, useEffect } from 'react';
import { useReports } from '../hooks/useReports';
import DatePickerModule from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import DateObject from "react-date-object";
import AreaChart from '../components/charts/AreaChart';
import BarChart from '../components/charts/BarChart';
import LineChart from '../components/charts/LineChart';
import DonutChart from '../components/charts/DonutChart';
import HorizontalBarChart from '../components/charts/HorizontalBarChart';

const DatePicker = DatePickerModule.default;

// نگاشت دسته‌بندی‌ها به فارسی
const categoryNames = {
  coffee: 'قهوه',
  tea: 'چای',
  cold_drinks: 'نوشیدنی سرد',
  hot_drinks: 'نوشیدنی گرم',
  dessert: 'دسر',
  cake: 'کیک',
  sandwich: 'ساندویچ',
  other: 'سایر',
};

// نگاشت ماه‌های میلادی به شمسی
const persianMonths = [
  'فروردین', 'اردیبهشت', 'خرداد',
  'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر',
  'دی', 'بهمن', 'اسفند',
];

// نگاشت وضعیت سفارش به فارسی
const statusLabels = {
  pending: 'در انتظار',
  preparing: 'در حال آماده‌سازی',
  ready: 'آماده تحویل',
  delivered: 'تحویل شده',
  canceled: 'لغو شده',
};

const statusColors = ['#f59e0b', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export default function ReportsPage({ getAuthHeader }) {
  const {
    salesSummary,
    dailySales = [],
    monthlySales = [],
    yearlySales = [],
    topProducts = [],
    salesByCategory = [],
    ordersByStatus = [],
    loading,
    error,
    fetchAllReports,
  } = useReports(getAuthHeader);

  const [dateFrom, setDateFrom] = useState(null);
  const [dateTo, setDateTo] = useState(null);
  const [chartTab, setChartTab] = useState('daily'); // daily | monthly | yearly

  useEffect(() => {
    fetchAllReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilter = () => {
    let from = null;
    let to = null;
    if (dateFrom) {
      from = dateFrom.toDate().toISOString().split('T')[0];
    }
    if (dateTo) {
      to = dateTo.toDate().toISOString().split('T')[0];
    }
    fetchAllReports(from, to);
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('fa-IR').format(Math.round(num || 0));
  };

  const formatCurrency = (num) => {
    return `${formatNumber(num)} تومان`;
  };

  // تبدیل تاریخ میلادی به شمسی برای نمایش
  const toPersianDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      const pd = new DateObject({ date: d, calendar: persian, locale: persian_fa });
      return pd.format('YYYY/MM/DD');
    } catch {
      return dateStr;
    }
  };

  // تبدیل sale_month (YYYY-MM) به نام ماه شمسی
  const monthToPersian = (monthStr) => {
    try {
      const [year, month] = monthStr.split('-');
      const d = new Date(parseInt(year), parseInt(month) - 1, 1);
      const pd = new DateObject({ date: d, calendar: persian, locale: persian_fa });
      return `${persianMonths[pd.month.index - 1]} ${pd.year}`;
    } catch {
      return monthStr;
    }
  };

  // تبدیل داده‌های salesByCategory برای DonutChart
  const categoryChartData = salesByCategory.map((cat) => ({
    ...cat,
    category_fa: categoryNames[cat.category] || cat.category,
  }));

  // تبدیل داده‌های ordersByStatus برای DonutChart
  const statusChartData = ordersByStatus.map((s) => ({
    ...s,
    status_fa: statusLabels[s.status] || s.status,
  }));

  if (loading) {
    return (
      <div className="glass-panel p-12 text-center">
        <div className="text-4xl mb-4 animate-spin">📊</div>
        <p className="text-cafe-light/60">در حال بارگذاری گزارشات...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cafe-light">گزارشات و آمار فروش</h1>
      </div>

      {/* Date Filter */}
      <div className="glass-panel p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-cafe-light/70 text-sm">از تاریخ:</label>
            <DatePicker
              value={dateFrom}
              onChange={setDateFrom}
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-right"
              inputClass="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light text-sm w-36 text-center"
              portal
              placeholder="انتخاب تاریخ"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-cafe-light/70 text-sm">تا تاریخ:</label>
            <DatePicker
              value={dateTo}
              onChange={setDateTo}
              calendar={persian}
              locale={persian_fa}
              calendarPosition="bottom-right"
              inputClass="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-cafe-light text-sm w-36 text-center"
              portal
              placeholder="انتخاب تاریخ"
            />
          </div>
          <button
            onClick={handleFilter}
            className="bg-cafe-accent hover:bg-cafe-accent/80 text-cafe-dark font-bold px-6 py-2 rounded-lg transition-all duration-200"
          >
            اعمال فیلتر
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      {salesSummary && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="glass-card p-4 text-center">
            <div className="text-2xl font-bold text-cafe-accent">
              {formatNumber(salesSummary.total_orders)}
            </div>
            <div className="text-cafe-light/50 text-sm">کل سفارشات</div>
          </div>
          <div className="glass-card p-4 text-center">
            <div className="text-2xl font-bold text-green-400">
              {formatCurrency(salesSummary.total_revenue)}
            </div>
            <div className="text-cafe-light/50 text-sm">مجموع درآمد</div>
          </div>
          <div className="glass-card p-4 text-center">
            <div className="text-2xl font-bold text-blue-400">
              {formatCurrency(salesSummary.avg_order_value)}
            </div>
            <div className="text-cafe-light/50 text-sm">میانگین سفارش</div>
          </div>
          <div className="glass-card p-4 text-center">
            <div className="text-2xl font-bold text-yellow-400">
              {formatNumber(salesSummary.delivered_orders)}
            </div>
            <div className="text-cafe-light/50 text-sm">تحویل شده</div>
          </div>
          <div className="glass-card p-4 text-center">
            <div className="text-2xl font-bold text-red-400">
              {formatNumber(salesSummary.canceled_orders)}
            </div>
            <div className="text-cafe-light/50 text-sm">لغو شده</div>
          </div>
        </div>
      )}

      {/* Sales Chart with Tabs */}
      <div className="glass-panel p-4">
        {/* Tabs */}
        <div className="flex items-center gap-2 mb-4">
          <button
            onClick={() => setChartTab('daily')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${chartTab === 'daily'
              ? 'bg-cafe-accent text-cafe-dark'
              : 'bg-white/10 text-cafe-light/60 hover:bg-white/20'
              }`}
          >
            📅 فروش روزانه
          </button>
          <button
            onClick={() => setChartTab('monthly')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${chartTab === 'monthly'
              ? 'bg-cafe-accent text-cafe-dark'
              : 'bg-white/10 text-cafe-light/60 hover:bg-white/20'
              }`}
          >
            📆 فروش ماهانه
          </button>
          <button
            onClick={() => setChartTab('yearly')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${chartTab === 'yearly'
              ? 'bg-cafe-accent text-cafe-dark'
              : 'bg-white/10 text-cafe-light/60 hover:bg-white/20'
              }`}
          >
            🗓️ فروش سالانه
          </button>
        </div>

        {/* Daily Chart - Area Chart */}
        {chartTab === 'daily' && (
          <div>
            <h2 className="text-lg font-bold text-cafe-light mb-4">فروش روزانه (۷ روز اخیر)</h2>
            <AreaChart
              data={dailySales}
              dataKey="daily_revenue"
              labelKey="sale_date"
              color="#f59e0b"
              height={220}
              formatValue={formatCurrency}
              formatLabel={toPersianDate}
            />
          </div>
        )}

        {/* Monthly Chart - Bar Chart */}
        {chartTab === 'monthly' && (
          <div>
            <h2 className="text-lg font-bold text-cafe-light mb-4">فروش ماهانه (۱۲ ماه اخیر)</h2>
            <BarChart
              data={monthlySales}
              dataKey="monthly_revenue"
              labelKey="sale_month"
              color="#3b82f6"
              height={240}
              formatValue={formatCurrency}
              formatLabel={monthToPersian}
            />
          </div>
        )}

        {/* Yearly Chart - Line Chart */}
        {chartTab === 'yearly' && (
          <div>
            <h2 className="text-lg font-bold text-cafe-light mb-4">فروش سالانه</h2>
            <LineChart
              data={yearlySales}
              dataKey="yearly_revenue"
              labelKey="sale_year"
              color="#10b981"
              height={220}
              formatValue={formatCurrency}
              formatLabel={(year) => `سال ${formatNumber(year)}`}
            />
          </div>
        )}
      </div>

      {/* Top Products & Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Products - Horizontal Bar Chart */}
        {topProducts?.length > 0 && (
          <div className="glass-panel p-4">
            <h2 className="text-lg font-bold text-cafe-light mb-4">🏆 پرفروش‌ترین محصولات</h2>
            <HorizontalBarChart
              data={topProducts}
              dataKey="total_revenue"
              labelKey="product_name"
              secondaryKey="total_sold"
              color="#f59e0b"
              formatValue={formatCurrency}
              formatSecondary={(val) => `${formatNumber(val)} عدد`}
              maxItems={8}
            />
          </div>
        )}

        {/* Sales by Category - Donut Chart */}
        {salesByCategory?.length > 0 && (
          <div className="glass-panel p-4">
            <h2 className="text-lg font-bold text-cafe-light mb-4">📂 فروش بر اساس دسته‌بندی</h2>
            <DonutChart
              data={categoryChartData}
              dataKey="total_revenue"
              labelKey="category_fa"
              formatValue={formatCurrency}
              showLegend={true}
              showCenterLabel={true}
              centerLabel={formatCurrency(salesSummary?.total_revenue || 0)}
            />
          </div>
        )}
      </div>

      {/* Orders by Status - Donut Chart */}
      {ordersByStatus?.length > 0 && (
        <div className="glass-panel p-4">
          <h2 className="text-lg font-bold text-cafe-light mb-4">📊 آمار سفارشات بر اساس وضعیت</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <DonutChart
              data={statusChartData}
              dataKey="count"
              labelKey="status_fa"
              colors={statusColors}
              formatValue={(val) => `${formatNumber(val)} سفارش`}
              showLegend={true}
              showCenterLabel={true}
              centerLabel={`${formatNumber(salesSummary?.total_orders || 0)} سفارش`}
            />
            {/* Status details table */}
            <div className="space-y-3">
              {ordersByStatus.map((status) => {
                const statusColorMap = {
                  pending: 'text-yellow-400',
                  preparing: 'text-blue-400',
                  ready: 'text-green-400',
                  delivered: 'text-cafe-accent',
                  canceled: 'text-red-400',
                };
                return (
                  <div key={status.status} className="glass-card p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`text-lg font-bold ${statusColorMap[status.status] || 'text-cafe-light'}`}>
                        {formatNumber(status.count)}
                      </span>
                      <span className="text-cafe-light/70 text-sm">
                        {statusLabels[status.status] || status.status}
                      </span>
                    </div>
                    <span className="text-cafe-light/40 text-xs">
                      {formatCurrency(status.total_value)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}