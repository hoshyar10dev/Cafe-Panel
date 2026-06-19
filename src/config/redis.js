const redis = require('redis');
require('dotenv').config();

const redisClient = redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 3) {
        console.error('Redis: حداکثر تلاش برای اتصال مجدد انجام شد');
        return new Error('Redis connection failed');
      }
      return Math.min(retries * 500, 2000);
    }
  }
});

let isConnected = false;

redisClient.on('error', (err) => {
  console.error('Redis Client Error:', err.message);
  isConnected = false;
});

redisClient.on('connect', () => {
  console.log('Connected to Redis');
  isConnected = true;
});

redisClient.on('ready', () => {
  console.log('Redis is ready');
  isConnected = true;
});

redisClient.on('end', () => {
  console.log('Redis connection closed');
  isConnected = false;
});

// اتصال با مدیریت خطا
(async () => {
  try {
    await redisClient.connect();
  } catch (err) {
    console.error('خطا در اتصال به Redis:', err.message);
    console.warn('سرور بدون Redis ادامه می‌دهد - برخی قابلیت‌ها ممکن است کار نکنند');
  }
})();

// تابع بررسی وضعیت اتصال
redisClient._isConnected = () => isConnected && redisClient.isOpen;

module.exports = redisClient;
