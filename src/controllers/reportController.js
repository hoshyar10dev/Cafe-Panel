const pool = require('../config/database');

// آمار فروش کلی
const getSalesSummary = async (req, res) => {
  try {
    const { from, to } = req.query;

    let dateFilter = '';
    const params = [];

    if (from && to) {
      dateFilter = 'WHERE o.created_at >= $1 AND o.created_at <= $2';
      params.push(from, to);
    }

    const query = `
      SELECT
        COUNT(DISTINCT o.id) as total_orders,
        COALESCE(SUM(o.total_price), 0) as total_revenue,
        COALESCE(AVG(o.total_price), 0) as avg_order_value,
        COUNT(DISTINCT CASE WHEN o.status = 'delivered' THEN o.id END) as delivered_orders,
        COUNT(DISTINCT CASE WHEN o.status = 'canceled' THEN o.id END) as canceled_orders
      FROM orders o
      ${dateFilter}
    `;

    const result = await pool.query(query, params);
    res.status(200).json({ data: result.rows[0] });
  } catch (error) {
    console.error('Error fetching sales summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// فروش روزانه
const getDailySales = async (req, res) => {
  try {
    const { days = 7 } = req.query;

    const result = await pool.query(`
      SELECT
        DATE(o.created_at) as sale_date,
        COUNT(DISTINCT o.id) as order_count,
        COALESCE(SUM(o.total_price), 0) as daily_revenue,
        COALESCE(AVG(o.total_price), 0) as avg_order_value
      FROM orders o
      WHERE o.created_at >= CURRENT_DATE - INTERVAL '${parseInt(days)} days'
        AND o.status != 'canceled'
      GROUP BY DATE(o.created_at)
      ORDER BY sale_date ASC
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching daily sales:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// پرفروش‌ترین محصولات
const getTopProducts = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const result = await pool.query(`
      SELECT
        p.id as product_id,
        p.title as product_name,
        p.category,
        SUM(oi.quantity) as total_sold,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0) as total_revenue
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status != 'canceled'
      GROUP BY p.id, p.title, p.category
      ORDER BY total_sold DESC
      LIMIT ${parseInt(limit)}
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching top products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// فروش بر اساس دسته‌بندی
const getSalesByCategory = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.category,
        COUNT(DISTINCT oi.order_id) as order_count,
        SUM(oi.quantity) as total_items_sold,
        COALESCE(SUM(oi.quantity * oi.unit_price), 0) as total_revenue
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status != 'canceled'
      GROUP BY p.category
      ORDER BY total_revenue DESC
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching sales by category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// آمار سفارشات بر اساس وضعیت
const getOrdersByStatus = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        status,
        COUNT(*) as count,
        COALESCE(SUM(total_price), 0) as total_value
      FROM orders
      GROUP BY status
      ORDER BY count DESC
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching orders by status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// فروش ماهانه (۱۲ ماه اخیر)
const getMonthlySales = async (req, res) => {
  try {
    const { months = 12 } = req.query;

    const result = await pool.query(`
      SELECT
        TO_CHAR(DATE_TRUNC('month', o.created_at), 'YYYY-MM') as sale_month,
        COUNT(DISTINCT o.id) as order_count,
        COALESCE(SUM(o.total_price), 0) as monthly_revenue,
        COALESCE(AVG(o.total_price), 0) as avg_order_value
      FROM orders o
      WHERE o.created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '${parseInt(months)} months'
        AND o.status != 'canceled'
      GROUP BY DATE_TRUNC('month', o.created_at)
      ORDER BY sale_month ASC
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching monthly sales:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// فروش سالانه
const getYearlySales = async (req, res) => {
  try {
    const { years = 5 } = req.query;

    const result = await pool.query(`
      SELECT
        EXTRACT(YEAR FROM o.created_at) as sale_year,
        COUNT(DISTINCT o.id) as order_count,
        COALESCE(SUM(o.total_price), 0) as yearly_revenue,
        COALESCE(AVG(o.total_price), 0) as avg_order_value
      FROM orders o
      WHERE EXTRACT(YEAR FROM o.created_at) >= EXTRACT(YEAR FROM CURRENT_DATE) - ${parseInt(years)}
        AND o.status != 'canceled'
      GROUP BY EXTRACT(YEAR FROM o.created_at)
      ORDER BY sale_year ASC
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching yearly sales:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getSalesSummary,
  getDailySales,
  getMonthlySales,
  getYearlySales,
  getTopProducts,
  getSalesByCategory,
  getOrdersByStatus
};
