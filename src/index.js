const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const productRoutes = require('./routes/productRoutes');
const authRoutes = require('./routes/authRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reportRoutes = require('./routes/reportRoutes');
const userRoutes = require('./routes/userRoutes');
const memoryRoutes = require('./routes/memoryRoutes');
const promotionRoutes = require('./routes/promotionRoutes');
const walletRoutes = require('./routes/walletRoutes');
const baristaRoutes = require('./routes/baristaRoutes');
const redisClient = require('./config/redis');
const pool = require('./config/database');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// 1. اصلاح میان‌افزار عمومی CORS برای پذیرش تمام هدرها و متدها از آی‌پی شبکه
app.use(cors({
  origin: true, // در محیط توسعه اجازه دسترسی به همه دامنه‌ها/آی‌پی‌ها داده می‌شود
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// جایگزین خطوط قبلی پوشه uploads در index.js
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads'), {
  setHeaders: (res, path, stat) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  }
}));

// 3. اصلاح کورسِ سوکت‌آیو (Socket.io) برای پشتیبانی از آی‌پی جدید شبکه شما
const io = new Server(server, {
  cors: {
    // اجازه دسترسی از همه آدرس‌ها در محیط توسعه
    origin: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true
  }
});

// Routes
app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes(io));
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/memories', memoryRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/barista', baristaRoutes);

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    await redisClient.ping();
    res.status(200).json({ status: 'OK', database: 'connected', redis: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'ERROR', message: error.message });
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // User joins a room based on their role
  socket.on('join_role', (role) => {
    if (role) {
      socket.join(role);
      console.log(`User ${socket.id} joined room: ${role}`);
    }
  });

  // User joins a specific order room
  socket.on('join_order', (orderId) => {
    if (orderId) {
      socket.join(`order_${orderId}`);
      console.log(`User ${socket.id} joined order room: order_${orderId}`);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Start server only when run directly (not during tests)
let serverInstance = null;
if (require.main === module) {
  serverInstance = server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

// Export for testing
module.exports = { app, server, io };

// Graceful shutdown (only when run directly)
if (require.main === module) {
  process.on('SIGINT', async () => {
    console.log('Shutting down gracefully...');
    await redisClient.quit();
    await pool.end();
    io.close();
    process.exit(0);
  });
}
