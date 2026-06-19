const pool = require('../config/database');
const bcrypt = require('bcryptjs');

// دریافت لیست همه کاربران (فقط admin)
const getAllUsers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ایجاد کاربر جدید (فقط admin)
const createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'نام، ایمیل و رمز عبور الزامی است.' });
    }

    const validRoles = ['admin', 'barista', 'waiter', 'customer'];
    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({ error: 'نقش کاربری معتبر نیست.' });
    }

    // بررسی تکراری نبودن ایمیل
    const userExists = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ error: 'کاربری با این ایمیل قبلاً ثبت شده است.' });
    }

    // هش کردن پسورد
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // ذخیره در دیتابیس
    const newUser = await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
      [name, email, hashedPassword, role]
    );

    res.status(201).json({
      message: 'کاربر با موفقیت ایجاد شد',
      data: newUser.rows[0]
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// ویرایش کاربر (فقط admin)
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, password } = req.body;

    // بررسی وجود کاربر
    const userExists = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    if (userExists.rows.length === 0) {
      return res.status(404).json({ error: 'کاربر مورد نظر یافت نشد.' });
    }

    const validRoles = ['admin', 'barista', 'waiter', 'customer'];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ error: 'نقش کاربری معتبر نیست.' });
    }

    const existingUser = userExists.rows[0];
    const finalName = name || existingUser.name;
    const finalEmail = email || existingUser.email;
    const finalRole = role || existingUser.role;

    if (password) {
      // اگر پسورد جدید داده شده، آن را هش کن
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const updatedUser = await pool.query(
        'UPDATE users SET name = $1, email = $2, role = $3, password_hash = $4 WHERE id = $5 RETURNING id, name, email, role, created_at',
        [finalName, finalEmail, finalRole, hashedPassword, id]
      );
      return res.status(200).json({
        message: 'کاربر با موفقیت ویرایش شد',
        data: updatedUser.rows[0]
      });
    }

    // بدون تغییر پسورد
    const updatedUser = await pool.query(
      'UPDATE users SET name = $1, email = $2, role = $3 WHERE id = $4 RETURNING id, name, email, role, created_at',
      [finalName, finalEmail, finalRole, id]
    );

    res.status(200).json({
      message: 'کاربر با موفقیت ویرایش شد',
      data: updatedUser.rows[0]
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// حذف کاربر (فقط admin)
const deleteUser = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const userId = parseInt(id);

    // بررسی وجود کاربر
    const userExists = await client.query('SELECT * FROM users WHERE id = $1', [userId]);
    if (userExists.rows.length === 0) {
      return res.status(404).json({ error: 'کاربر مورد نظر یافت نشد.' });
    }

    // جلوگیری از حذف خود
    if (userId === req.user.id) {
      return res.status(400).json({ error: 'شما نمی‌توانید خودتان را حذف کنید.' });
    }

    // شروع تراکنش
    await client.query('BEGIN');

    // حذف order_items از طریق ON DELETE CASCADE از orders
    // حذف wallet_transactions (ارجاع به customer_wallets)
    await client.query('DELETE FROM wallet_transactions WHERE wallet_id IN (SELECT id FROM customer_wallets WHERE customer_id = $1)', [userId]);

    // حذف promotion_usage
    await client.query('DELETE FROM promotion_usage WHERE customer_id = $1', [userId]);

    // حذف customer_wallets (ON DELETE CASCADE wallet_transactions را حذف می‌کند)
    await client.query('DELETE FROM customer_wallets WHERE customer_id = $1', [userId]);

    // حذف orders (order_items با ON DELETE CASCADE حذف می‌شود)
    await client.query('DELETE FROM orders WHERE customer_id = $1', [userId]);

    // حذف memories (ON DELETE CASCADE)
    await client.query('DELETE FROM memories WHERE customer_id = $1', [userId]);

    // حذف کاربر
    await client.query('DELETE FROM users WHERE id = $1', [userId]);

    await client.query('COMMIT');

    res.status(200).json({ message: 'کاربر با موفقیت حذف شد' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error deleting user:', error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  } finally {
    client.release();
  }
};

module.exports = {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser
};