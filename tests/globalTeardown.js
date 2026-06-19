// tests/globalTeardown.js - بعد از اتمام تمام تست‌ها اجرا می‌شود و اتصال دیتابیس را می‌بندد
module.exports = async () => {
  try {
    const pool = require('../src/config/database');
    await pool.end();
    console.log('✅ Database pool closed successfully after tests');
  } catch (err) {
    console.warn('⚠️ Could not close database pool:', err.message);
  }

  try {
    const redisClient = require('../src/config/redis');
    await redisClient.quit();
    console.log('✅ Redis connection closed successfully after tests');
  } catch (err) {
    console.warn('⚠️ Could not close Redis connection:', err.message);
  }
};