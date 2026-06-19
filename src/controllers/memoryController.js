const pool = require('../config/database');

// ثبت خاطره جدید
const createMemory = async (req, res) => {
  try {
    const { content } = req.body;
    const customer_id = req.user?.id;

    console.log('Create memory request:', { customer_id, content, user: req.user });

    if (!customer_id) {
      return res.status(401).json({ error: 'کاربر شناسایی نشده است. لطفاً دوباره وارد شوید.' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'متن خاطره الزامی است.' });
    }

    const result = await pool.query(
      'INSERT INTO memories (customer_id, memory_text, order_date) VALUES ($1, $2, CURRENT_DATE) RETURNING *',
      [customer_id, content]
    );

    res.status(201).json({ message: 'خاطره با موفقیت ثبت شد', data: result.rows[0] });
  } catch (error) {
    console.error('Error creating memory:', error.message);
    console.error('Full error:', error);
    res.status(500).json({ error: 'خطای داخلی سرور: ' + error.message });
  }
};

// دریافت خاطرات مشتری
const getMemories = async (req, res) => {
  try {
    const customer_id = req.user.id;

    const result = await pool.query(
      `SELECT id, memory_text as content, created_at 
       FROM memories 
       WHERE customer_id = $1 
       ORDER BY created_at DESC`,
      [customer_id]
    );

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching memories:', error);
    res.status(500).json({ error: 'خطای داخلی سرور' });
  }
};

const deleteMemory = async (req, res) => {
  try {
    const { id } = req.params;
    const customer_id = req.user.id;

    const result = await pool.query(
      'DELETE FROM memories WHERE id = $1 AND customer_id = $2 RETURNING *',
      [id, customer_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'خاطره یافت نشد یا دسترسی مجاز نیست.' });
    }

    res.status(200).json({ message: 'خاطره با موفقیت حذف شد' });
  } catch (error) {
    console.error('Error deleting memory:', error);
    res.status(500).json({ error: 'خطای داخلی سرور' });
  }
};

module.exports = { createMemory, getMemories, deleteMemory };
