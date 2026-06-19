const pool = require('../config/database');

// دریافت تنظیمات باریستا
const getSettings = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM barista_settings ORDER BY id LIMIT 1');
    
    if (result.rows.length === 0) {
      // اگر تنظیمات وجود ندارد، مقدار پیش‌فرض برگردان
      return res.status(200).json({
        data: { allow_others_to_update: false }
      });
    }

    res.status(200).json({
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching barista settings:', error);
    res.status(500).json({ error: 'خطا در دریافت تنظیمات' });
  }
};

// تغییر تنظیمات باریستا (فقط باریستا)
const updateSettings = async (req, res) => {
  try {
    // فقط باریستا می‌تواند تنظیمات را تغییر دهد
    if (req.user.role !== 'barista') {
      return res.status(403).json({ 
        error: 'فقط باریستا مجاز به تغییر تنظیمات است' 
      });
    }

    const { allow_others_to_update } = req.body;

    const result = await pool.query(
      'UPDATE barista_settings SET allow_others_to_update = $1, updated_at = NOW() WHERE id = 1 RETURNING *',
      [allow_others_to_update]
    );

    if (result.rows.length === 0) {
      // اگر رکورد وجود ندارد، ایجاد کن
      const insertResult = await pool.query(
        'INSERT INTO barista_settings (id, allow_others_to_update) VALUES (1, $1) RETURNING *',
        [allow_others_to_update]
      );
      return res.status(200).json({
        message: 'تنظیمات با موفقیت بروزرسانی شد',
        data: insertResult.rows[0]
      });
    }

    res.status(200).json({
      message: 'تنظیمات با موفقیت بروزرسانی شد',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating barista settings:', error);
    res.status(500).json({ error: 'خطا در بروزرسانی تنظیمات' });
  }
};

// دریافت لاگ تغییرات وضعیت یک سفارش
const getOrderStatusLogs = async (req, res) => {
  try {
    const { orderId } = req.params;

    const result = await pool.query(`
      SELECT osl.*, u.email as changed_by_email, u.role as changed_by_role
      FROM order_status_logs osl
      LEFT JOIN users u ON osl.changed_by = u.id
      WHERE osl.order_id = $1
      ORDER BY osl.created_at DESC
    `, [orderId]);

    res.status(200).json({
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching order status logs:', error);
    res.status(500).json({ error: 'خطا در دریافت تاریخچه تغییرات' });
  }
};

module.exports = {
  getSettings,
  updateSettings,
  getOrderStatusLogs
};