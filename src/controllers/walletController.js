const pool = require('../config/database');

// Get wallet balance for current user
const getWallet = async (req, res) => {
  try {
    const customerId = req.user.id;

    let result = await pool.query(
      'SELECT * FROM customer_wallets WHERE customer_id = $1',
      [customerId]
    );

    // If wallet doesn't exist, create one automatically
    if (result.rows.length === 0) {
      const insertResult = await pool.query(
        'INSERT INTO customer_wallets (customer_id, balance) VALUES ($1, 0) RETURNING *',
        [customerId]
      );
      result = insertResult;
    }

    res.status(200).json({ data: result.rows[0] });
  } catch (error) {
    console.error('Error fetching wallet:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Deposit money to wallet
const depositToWallet = async (req, res) => {
  const client = await pool.connect();
  try {
    const customerId = req.user.id;
    const { amount, description } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    await client.query('BEGIN');

    // Get wallet, create if not exists
    let walletResult = await client.query(
      'SELECT * FROM customer_wallets WHERE customer_id = $1 FOR UPDATE',
      [customerId]
    );

    if (walletResult.rows.length === 0) {
      // Create wallet automatically
      const insertResult = await client.query(
        'INSERT INTO customer_wallets (customer_id, balance) VALUES ($1, 0) RETURNING *',
        [customerId]
      );
      walletResult = insertResult;
    }

    const wallet = walletResult.rows[0];
    const newBalance = parseFloat(wallet.balance) + parseFloat(amount);

    // Update wallet balance
    await client.query(
      'UPDATE customer_wallets SET balance = $1 WHERE id = $2',
      [newBalance, wallet.id]
    );

    // Record transaction
    await client.query(
      `INSERT INTO wallet_transactions (wallet_id, amount, transaction_type, description)
       VALUES ($1, $2, 'deposit', $3)`,
      [wallet.id, amount, description || 'شارژ کیف پول']
    );

    await client.query('COMMIT');

    res.status(200).json({
      message: 'Wallet deposited successfully',
      data: {
        wallet_id: wallet.id,
        amount: parseFloat(amount),
        new_balance: newBalance,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error depositing to wallet:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

// Pay for order using wallet
const payWithWallet = async (req, res) => {
  const client = await pool.connect();
  try {
    const customerId = req.user.id;
    const { order_id, amount } = req.body;

    if (!order_id || !amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid order_id or amount' });
    }

    await client.query('BEGIN');

    // Get wallet
    const walletResult = await client.query(
      'SELECT * FROM customer_wallets WHERE customer_id = $1 FOR UPDATE',
      [customerId]
    );

    if (walletResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Wallet not found' });
    }

    const wallet = walletResult.rows[0];

    // Check sufficient balance
    if (parseFloat(wallet.balance) < parseFloat(amount)) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Insufficient wallet balance',
        current_balance: wallet.balance,
      });
    }

    const newBalance = parseFloat(wallet.balance) - parseFloat(amount);

    // Update wallet balance
    await client.query(
      'UPDATE customer_wallets SET balance = $1 WHERE id = $2',
      [newBalance, wallet.id]
    );

    // Record transaction
    await client.query(
      `INSERT INTO wallet_transactions (wallet_id, amount, transaction_type, order_id, description)
       VALUES ($1, $2, 'order_payment', $3, $4)`,
      [wallet.id, -amount, order_id, `پرداخت سفارش #${order_id}`]
    );

    await client.query('COMMIT');

    res.status(200).json({
      message: 'Payment successful',
      data: {
        wallet_id: wallet.id,
        amount: parseFloat(amount),
        new_balance: newBalance,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error paying with wallet:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

// Get wallet transaction history
const getTransactionHistory = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT wt.*, o.status as order_status, o.total_price as order_total
       FROM wallet_transactions wt
       JOIN customer_wallets cw ON wt.wallet_id = cw.id
       LEFT JOIN orders o ON wt.order_id = o.id
       WHERE cw.customer_id = $1
       ORDER BY wt.created_at DESC
       LIMIT $2 OFFSET $3`,
      [customerId, limit, offset]
    );

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM wallet_transactions wt
       JOIN customer_wallets cw ON wt.wallet_id = cw.id
       WHERE cw.customer_id = $1`,
      [customerId]
    );

    const total = parseInt(countResult.rows[0].count);

    res.status(200).json({
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching transaction history:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Admin: Adjust wallet balance (add or remove)
const adminAdjustWallet = async (req, res) => {
  const client = await pool.connect();
  try {
    const { customer_id, amount, description } = req.body;

    if (!customer_id || !amount) {
      return res.status(400).json({ error: 'customer_id and amount are required' });
    }

    await client.query('BEGIN');

    // Get wallet
    const walletResult = await client.query(
      'SELECT * FROM customer_wallets WHERE customer_id = $1 FOR UPDATE',
      [customer_id]
    );

    if (walletResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Wallet not found' });
    }

    const wallet = walletResult.rows[0];
    const newBalance = parseFloat(wallet.balance) + parseFloat(amount);

    // Update wallet balance
    await client.query(
      'UPDATE customer_wallets SET balance = $1 WHERE id = $2',
      [newBalance, wallet.id]
    );

    // Record transaction
    await client.query(
      `INSERT INTO wallet_transactions (wallet_id, amount, transaction_type, description)
       VALUES ($1, $2, 'admin_adjustment', $3)`,
      [wallet.id, amount, description || 'تنظیم توسط ادمین']
    );

    await client.query('COMMIT');

    res.status(200).json({
      message: 'Wallet adjusted successfully',
      data: {
        wallet_id: wallet.id,
        adjustment: parseFloat(amount),
        new_balance: newBalance,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error adjusting wallet:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

// Get all wallets (Admin)
const getAllWallets = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT cw.*, u.name, u.email
      FROM customer_wallets cw
      JOIN users u ON cw.customer_id = u.id
      ORDER BY cw.balance DESC
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching wallets:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getWallet,
  depositToWallet,
  payWithWallet,
  getTransactionHistory,
  adminAdjustWallet,
  getAllWallets,
};