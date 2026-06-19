const pool = require('../config/database');
const redisClient = require('../config/redis');

// Create a new order
const createOrder = async (req, res, io) => {
  const client = await pool.connect();
  try {
    const { total_price, table_number, items, promotion_code, use_wallet_payment } = req.body;

    // 🔒 امنیت: customer_id همیشه از کاربر احراز هویت شده گرفته می‌شود
    const customer_id = req.user.id;

    await client.query('BEGIN');

    let finalPrice = parseFloat(total_price);
    let discountAmount = 0;
    let promotionId = null;
    let walletPaid = false;

    // Apply promotion if code provided
    if (promotion_code) {
      const promoResult = await client.query(
        `SELECT * FROM promotions 
         WHERE UPPER(code) = UPPER($1) 
         AND is_active = true 
         AND valid_from <= NOW() 
         AND (valid_until IS NULL OR valid_until >= NOW())
         FOR UPDATE`,
        [promotion_code]
      );

      if (promoResult.rows.length > 0) {
        const promotion = promoResult.rows[0];

        // Check usage limit
        if (!promotion.max_usage_count || promotion.used_count < promotion.max_usage_count) {
          // Check minimum order amount
          if (finalPrice >= parseFloat(promotion.min_order_amount)) {
            // Calculate discount
            if (promotion.discount_type === 'percentage') {
              discountAmount = (finalPrice * parseFloat(promotion.discount_value)) / 100;
              if (promotion.max_discount_amount && discountAmount > parseFloat(promotion.max_discount_amount)) {
                discountAmount = parseFloat(promotion.max_discount_amount);
              }
            } else {
              discountAmount = parseFloat(promotion.discount_value);
            }

            discountAmount = Math.min(discountAmount, finalPrice);
            finalPrice = finalPrice - discountAmount;
            promotionId = promotion.id;

            // Update usage count
            await client.query(
              'UPDATE promotions SET used_count = used_count + 1 WHERE id = $1',
              [promotion.id]
            );
          }
        }
      }
    }

    // Wallet payment
    if (use_wallet_payment) {
      const walletResult = await client.query(
        'SELECT * FROM customer_wallets WHERE customer_id = $1 FOR UPDATE',
        [customer_id]
      );

      if (walletResult.rows.length > 0) {
        const wallet = walletResult.rows[0];
        const walletBalance = parseFloat(wallet.balance);

        if (walletBalance >= finalPrice) {
          const newBalance = walletBalance - finalPrice;

          // Update wallet
          await client.query(
            'UPDATE customer_wallets SET balance = $1 WHERE id = $2',
            [newBalance, wallet.id]
          );

          // Record transaction
          await client.query(
            `INSERT INTO wallet_transactions (wallet_id, amount, transaction_type, description)
             VALUES ($1, $2, 'order_payment', $3)`,
            [wallet.id, -finalPrice, `پرداخت سفارش از کیف پول`]
          );

          walletPaid = true;
        } else {
          // ❌ موجودی کافی نیست - خطا برگردان
          await client.query('ROLLBACK');
          return res.status(400).json({
            error: 'موجودی کیف پول کافی نیست',
            wallet_balance: walletBalance,
            required_amount: Math.round(finalPrice),
          });
        }
      } else {
        // کیف پول وجود ندارد
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'کیف پول یافت نشد' });
      }
    }

    // Create order with payment_status based on wallet payment
    const paymentStatus = walletPaid ? 'paid' : 'pending';
    const orderResult = await client.query(
      'INSERT INTO orders (customer_id, total_price, table_number, status, payment_status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [customer_id, finalPrice, table_number, 'pending', paymentStatus]
    );
    const newOrder = orderResult.rows[0];

    // Insert order items
    for (const item of items) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES ($1, $2, $3, $4)',
        [newOrder.id, item.product_id, item.quantity, item.unit_price]
      );
    }

    // Record promotion usage
    if (promotionId && customer_id && discountAmount > 0) {
      await client.query(
        `INSERT INTO promotion_usage (promotion_id, customer_id, order_id, discount_amount)
         VALUES ($1, $2, $3, $4)`,
        [promotionId, customer_id, newOrder.id, discountAmount]
      );
    }

    await client.query('COMMIT');

    // Fetch full order details with items to emit
    const fullOrderResult = await pool.query(`
      SELECT o.*, json_agg(json_build_object(
        'product_id', oi.product_id,
        'product_name', p.title,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price
      )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = $1
      GROUP BY o.id
    `, [newOrder.id]);

    const orderToEmit = fullOrderResult.rows[0];

    // 🔥 ارسال رویداد سفارش جدید به همه نقش‌های مرتبط
    if (io) {
      io.to('barista').to('waiter').to('admin').to('manager').emit('NEW_ORDER', orderToEmit);
    }

    res.status(201).json({
      message: 'Order created successfully',
      data: orderToEmit,
      discount: discountAmount > 0 ? {
        promotion_code,
        discount_amount: Math.round(discountAmount),
        final_price: Math.round(finalPrice),
      } : null,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

// Update order status
const updateOrderStatus = async (req, res, io) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'preparing', 'ready', 'delivered', 'canceled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    // 🔒 بررسی دسترسی: اگر کاربر باریستا نیست، تنظیمات را چک کن
    if (req.user.role !== 'barista') {
      const settingsResult = await client.query(
        'SELECT allow_others_to_update FROM barista_settings WHERE id = 1'
      );
      
      const allowOthers = settingsResult.rows.length > 0 
        ? settingsResult.rows[0].allow_others_to_update 
        : false;
      
      if (!allowOthers) {
        return res.status(403).json({ 
          error: 'فقط باریستا مجاز به تغییر وضعیت سفارشات است. از باریستا بخواهید دسترسی را فعال کند.' 
        });
      }
    }

    await client.query('BEGIN');

    // 🔒 بررسی وضعیت فعلی سفارش برای جلوگیری از لغو سفارش تحویل داده شده
    const currentOrderResult = await client.query(
      'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (currentOrderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found' });
    }

    const currentOrder = currentOrderResult.rows[0];

    if (currentOrder.status === 'delivered' && status === 'canceled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'سفارش تحویل داده شده قابل لغو نیست' });
    }

    // 💰 بازگشت وجه در صورت لغو سفارش و پرداخت با کیف پول
    let newPaymentStatus = currentOrder.payment_status;
    if (status === 'canceled' && currentOrder.status !== 'canceled') {
      const walletTxResult = await client.query(
        `SELECT wt.*, cw.customer_id 
         FROM wallet_transactions wt
         JOIN customer_wallets cw ON wt.wallet_id = cw.id
         WHERE wt.order_id = $1 AND wt.transaction_type = 'order_payment'`,
        [id]
      );

      if (walletTxResult.rows.length > 0) {
        const tx = walletTxResult.rows[0];
        const refundAmount = Math.abs(parseFloat(tx.amount));

        // بازگشت وجه به کیف پول
        await client.query(
          `UPDATE customer_wallets 
           SET balance = balance + $1 
           WHERE id = $2`,
          [refundAmount, tx.wallet_id]
        );

        // ثبت تراکنش بازگشت وجه
        await client.query(
          `INSERT INTO wallet_transactions (wallet_id, amount, transaction_type, order_id, description)
           VALUES ($1, $2, 'refund', $3, $4)`,
          [tx.wallet_id, refundAmount, id, `بازگشت وجه سفارش لغو شده #${id}`]
        );

        newPaymentStatus = 'refunded';
      }
    }

    // دریافت وضعیت فعلی برای ثبت لاگ
    const currentStatus = currentOrder.status;

    const result = await client.query(
      'UPDATE orders SET status = $1, payment_status = $2 WHERE id = $3 RETURNING *',
      [status, newPaymentStatus, id]
    );

    const updatedOrder = result.rows[0];

    // 📝 ثبت لاگ تغییر وضعیت
    await client.query(
      `INSERT INTO order_status_logs (order_id, changed_by, old_status, new_status)
       VALUES ($1, $2, $3, $4)`,
      [id, req.user.id, currentStatus, status]
    );

    await client.query('COMMIT');

    // 🔥 اصلاح سوکت در تغییر وضعیت:
    if (io) {
      if (status === 'preparing') {
        io.to('waiter').to('barista').emit('ORDER_UPDATED', updatedOrder);
      } else if (status === 'ready') {
        io.to('waiter').to('barista').emit('ORDER_READY', updatedOrder);
      } else {
        io.to('waiter').to('barista').emit('ORDER_UPDATED', updatedOrder);
      }
      io.to(`order_${id}`).emit('ORDER_UPDATED', updatedOrder);
    }

    res.status(200).json({
      message: 'Order status updated successfully',
      data: updatedOrder
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating order status:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
};

// Get all orders
const getAllOrders = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.*, json_agg(json_build_object(
        'product_id', oi.product_id,
        'product_name', p.title,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price
      )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Pay for an existing order using wallet
const payOrder = async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const customer_id = req.user.id;

    await client.query('BEGIN');

    // Get order and lock it
    const orderResult = await client.query(
      'SELECT * FROM orders WHERE id = $1 AND customer_id = $2 FOR UPDATE',
      [id, customer_id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'سفارش یافت نشد' });
    }

    const order = orderResult.rows[0];

    if (order.payment_status !== 'pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'این سفارش قبلاً پرداخت شده است' });
    }

    if (order.status === 'canceled' || order.status === 'delivered') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'امکان پرداخت این سفارش وجود ندارد' });
    }

    // Get wallet
    const walletResult = await client.query(
      'SELECT * FROM customer_wallets WHERE customer_id = $1 FOR UPDATE',
      [customer_id]
    );

    if (walletResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'کیف پول یافت نشد' });
    }

    const wallet = walletResult.rows[0];
    const walletBalance = parseFloat(wallet.balance);
    const orderPrice = parseFloat(order.total_price);

    if (walletBalance < orderPrice) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'موجودی کیف پول کافی نیست',
        wallet_balance: walletBalance,
        required_amount: Math.round(orderPrice),
      });
    }

    // Deduct from wallet
    const newBalance = walletBalance - orderPrice;
    await client.query(
      'UPDATE customer_wallets SET balance = $1 WHERE id = $2',
      [newBalance, wallet.id]
    );

    // Record wallet transaction
    await client.query(
      `INSERT INTO wallet_transactions (wallet_id, amount, transaction_type, order_id, description)
       VALUES ($1, $2, 'order_payment', $3, $4)`,
      [wallet.id, -orderPrice, id, `پرداخت سفارش #${id} از کیف پول`]
    );

    // Update order payment status
    const updatedOrder = await client.query(
      'UPDATE orders SET payment_status = $1 WHERE id = $2 RETURNING *',
      ['paid', id]
    );

    await client.query('COMMIT');

    res.status(200).json({
      message: 'پرداخت با موفقیت انجام شد',
      data: updatedOrder.rows[0],
      new_balance: newBalance,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error paying order:', error);
    res.status(500).json({ error: 'خطا در پرداخت سفارش' });
  } finally {
    client.release();
  }
};

// Get customer's own order history
const getCustomerOrders = async (req, res) => {
  try {
    const customer_id = req.user.id;

    const result = await pool.query(`
      SELECT o.*, json_agg(json_build_object(
        'product_id', oi.product_id,
        'product_name', p.title,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price
      )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.customer_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `, [customer_id]);

    res.status(200).json({ data: result.rows });
  } catch (error) {
    console.error('Error fetching customer orders:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  createOrder,
  updateOrderStatus,
  getAllOrders,
  getCustomerOrders,
  payOrder
};
