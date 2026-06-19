const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'cafe_admin',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'cafe_management',
  password: process.env.DB_PASSWORD || 'cafe_secure_password',
  port: process.env.DB_PORT || 5432,
});

pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

module.exports = pool;