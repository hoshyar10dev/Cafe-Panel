import { useState } from 'react';

const API_BASE_URL = '/api';

export function useReports(getAuthHeader) {
  const [salesSummary, setSalesSummary] = useState(null);
  const [dailySales, setDailySales] = useState([]);
  const [monthlySales, setMonthlySales] = useState([]);
  const [yearlySales, setYearlySales] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [salesByCategory, setSalesByCategory] = useState([]);
  const [ordersByStatus, setOrdersByStatus] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSalesSummary = async (from, to) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (from) params.append('from', from);
      if (to) params.append('to', to);
      
      const response = await fetch(`${API_BASE_URL}/reports/sales?${params}`, {
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در دریافت آمار فروش');
      const data = await response.json();
      setSalesSummary(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchDailySales = async (days = 7) => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports/sales/daily?days=${days}`, {
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در دریافت فروش روزانه');
      const data = await response.json();
      setDailySales(data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchMonthlySales = async (months = 12) => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports/sales/monthly?months=${months}`, {
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در دریافت فروش ماهانه');
      const data = await response.json();
      setMonthlySales(data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchYearlySales = async (years = 5) => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports/sales/yearly?years=${years}`, {
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در دریافت فروش سالانه');
      const data = await response.json();
      setYearlySales(data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchTopProducts = async (limit = 10) => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports/products?limit=${limit}`, {
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در دریافت پرفروش‌ترین محصولات');
      const data = await response.json();
      setTopProducts(data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchSalesByCategory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports/categories`, {
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در دریافت فروش بر اساس دسته‌بندی');
      const data = await response.json();
      setSalesByCategory(data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchOrdersByStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports/status`, {
        headers: getAuthHeader(),
      });
      if (!response.ok) throw new Error('خطا در دریافت آمار وضعیت سفارشات');
      const data = await response.json();
      setOrdersByStatus(data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchAllReports = async (from, to) => {
    await Promise.all([
      fetchSalesSummary(from, to),
      fetchDailySales(),
      fetchMonthlySales(),
      fetchYearlySales(),
      fetchTopProducts(),
      fetchSalesByCategory(),
      fetchOrdersByStatus(),
    ]);
  };

  return {
    salesSummary,
    dailySales,
    monthlySales,
    yearlySales,
    topProducts,
    salesByCategory,
    ordersByStatus,
    loading,
    error,
    fetchSalesSummary,
    fetchDailySales,
    fetchMonthlySales,
    fetchYearlySales,
    fetchTopProducts,
    fetchSalesByCategory,
    fetchOrdersByStatus,
    fetchAllReports,
  };
}