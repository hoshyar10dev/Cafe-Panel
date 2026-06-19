const pool = require('../config/database');
const redisClient = require('../config/redis');

const CACHE_KEY = 'cafe:products:all';
const CACHE_EXPIRATION = 3600; // 1 hour in seconds

// Get all products with Cache-Aside pattern
const getAllProducts = async (req, res) => {
  try {
    // 1. Check Redis cache first (only if Redis is connected)
    if (redisClient._isConnected && redisClient._isConnected()) {
      try {
        const cachedProducts = await redisClient.get(CACHE_KEY);
        if (cachedProducts) {
          console.log('Serving products from Redis cache');
          return res.status(200).json({
            source: 'cache',
            data: JSON.parse(cachedProducts)
          });
        }
      } catch (redisError) {
        console.warn('Redis cache read failed:', redisError.message);
      }
    }

    // 2. If not in cache, fetch from database
    console.log('Fetching products from database');
    const result = await pool.query('SELECT * FROM products ORDER BY id ASC');
    const products = result.rows;

    // 3. Save to Redis cache for future requests (only if Redis is connected)
    if (redisClient._isConnected && redisClient._isConnected() && products.length > 0) {
      try {
        await redisClient.setEx(CACHE_KEY, CACHE_EXPIRATION, JSON.stringify(products));
      } catch (redisError) {
        console.warn('Redis cache write failed:', redisError.message);
      }
    }

    res.status(200).json({
      source: 'database',
      data: products
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create a new product and invalidate cache
const createProduct = async (req, res) => {
  try {
    const { title, description, price, category } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    
    const result = await pool.query(
      'INSERT INTO products (title, description, price, category, image_url) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [title, description, price, category, image_url]
    );

    // Invalidate cache after creating a new product (only if Redis is connected)
    if (redisClient._isConnected && redisClient._isConnected()) {
      try {
        await redisClient.del(CACHE_KEY);
        console.log('Product cache invalidated');
      } catch (redisError) {
        console.warn('Redis cache invalidation failed:', redisError.message);
      }
    }

    res.status(201).json({
      message: 'Product created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update a product and invalidate cache
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, price, category } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : undefined;

    let query = 'UPDATE products SET title = $1, description = $2, price = $3, category = $4';
    let values = [title, description, price, category];
    let paramCount = 4;

    if (image_url) {
      paramCount++;
      query += `, image_url = $${paramCount}`;
      values.push(image_url);
    }

    paramCount++;
    query += ` WHERE id = $${paramCount} RETURNING *`;
    values.push(id);

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Invalidate cache after updating a product (only if Redis is connected)
    if (redisClient._isConnected && redisClient._isConnected()) {
      try {
        await redisClient.del(CACHE_KEY);
        console.log('Product cache invalidated');
      } catch (redisError) {
        console.warn('Redis cache invalidation failed:', redisError.message);
      }
    }

    res.status(200).json({
      message: 'Product updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete a product and invalidate cache
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Invalidate cache after deleting a product (only if Redis is connected)
    if (redisClient._isConnected && redisClient._isConnected()) {
      try {
        await redisClient.del(CACHE_KEY);
        console.log('Product cache invalidated');
      } catch (redisError) {
        console.warn('Redis cache invalidation failed:', redisError.message);
      }
    }

    res.status(200).json({
      message: 'Product deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct
};