const pool = require('../config/database');
const redisClient = require('../config/redis');

// Create a new promotion (Admin only)
const createPromotion = async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      code,
      description,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      max_usage_count,
      valid_from,
      valid_until,
      is_active,
    } = req.body;

    await client.query('BEGIN');

    const result = await client.query(
      `INSERT INTO promotions 
       (code, description, discount_type, discount_value, min_order_amount, 
        max_discount_amount, max_usage_count, valid_from, valid_until, is_active, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        code.toUpperCase(),
        description,
        discount_type,
        discount_value,
        min_order_amount || 0,
        max_discount_amount,
        max_usage_count,
        valid_from || new Date(),
        valid_until,
        is_active !== undefined ? is_active : true,
        req.user.id,
      ]
    );

    await client.query('COMMIT');

    res.status(201).json({
      message: 'Promotion created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating promotion:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Promotion code already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

// Get all promotions
const getAllPromotions = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM promotions ORDER BY created_at DESC');
    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching promotions:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update promotion
const updatePromotion = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const {
      code,
      description,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      max_usage_count,
      valid_from,
      valid_until,
      is_active,
    } = req.body;

    await client.query('BEGIN');

    const result = await client.query(
      `UPDATE promotions SET
       code = COALESCE($1, code),
       description = COALESCE($2, description),
       discount_type = COALESCE($3, discount_type),
       discount_value = COALESCE($4, discount_value),
       min_order_amount = COALESCE($5, min_order_amount),
       max_discount_amount = COALESCE($6, max_discount_amount),
       max_usage_count = COALESCE($7, max_usage_count),
       valid_from = COALESCE($8, valid_from),
       valid_until = COALESCE($9, valid_until),
       is_active = COALESCE($10, is_active)
       WHERE id = $11
       RETURNING *`,
      [
        code?.toUpperCase(),
        description,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_amount,
        max_usage_count,
        valid_from,
        valid_until,
        is_active,
        id,
      ]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Promotion not found' });
    }

    await client.query('COMMIT');

    res.status(200).json({
      message: 'Promotion updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating promotion:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Promotion code already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

// Delete promotion
const deletePromotion = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM promotions WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Promotion not found' });
    }

    res.status(200).json({ message: 'Promotion deleted successfully' });
  } catch (error) {
    console.error('Error deleting promotion:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Validate and apply promotion code
const validatePromotion = async (req, res) => {
  try {
    const { code, order_amount } = req.body;

    if (!code || !order_amount) {
      return res.status(400).json({ error: 'Code and order_amount are required' });
    }

    const result = await pool.query(
      `SELECT * FROM promotions 
       WHERE UPPER(code) = UPPER($1) 
       AND is_active = true 
       AND valid_from <= NOW() 
       AND (valid_until IS NULL OR valid_until >= NOW())`,
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invalid or expired promotion code' });
    }

    const promotion = result.rows[0];

    // Check minimum order amount
    if (parseFloat(order_amount) < parseFloat(promotion.min_order_amount)) {
      return res.status(400).json({
        error: `Minimum order amount is ${promotion.min_order_amount.toLocaleString('fa-IR')} تومان`,
      });
    }

    // Check usage limit
    if (promotion.max_usage_count && promotion.used_count >= promotion.max_usage_count) {
      return res.status(400).json({ error: 'This promotion code has reached its usage limit' });
    }

    // Calculate discount
    let discountAmount = 0;
    if (promotion.discount_type === 'percentage') {
      discountAmount = (parseFloat(order_amount) * parseFloat(promotion.discount_value)) / 100;
      if (promotion.max_discount_amount && discountAmount > parseFloat(promotion.max_discount_amount)) {
        discountAmount = parseFloat(promotion.max_discount_amount);
      }
    } else {
      discountAmount = parseFloat(promotion.discount_value);
    }

    // Ensure discount doesn't exceed order amount
    discountAmount = Math.min(discountAmount, parseFloat(order_amount));

    res.status(200).json({
      valid: true,
      promotion: {
        id: promotion.id,
        code: promotion.code,
        description: promotion.description,
        discount_type: promotion.discount_type,
        discount_value: promotion.discount_value,
      },
      discount_amount: Math.round(discountAmount),
      final_amount: Math.round(parseFloat(order_amount) - discountAmount),
    });
  } catch (error) {
    console.error('Error validating promotion:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get promotion usage statistics
const getPromotionStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        p.id,
        p.code,
        p.discount_type,
        p.discount_value,
        p.used_count,
        p.max_usage_count,
        COALESCE(SUM(pu.discount_amount), 0) as total_discount_given,
        COUNT(pu.id) as actual_usage
      FROM promotions p
      LEFT JOIN promotion_usage pu ON p.id = pu.promotion_id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching promotion stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  createPromotion,
  getAllPromotions,
  updatePromotion,
  deletePromotion,
  validatePromotion,
  getPromotionStats,
};