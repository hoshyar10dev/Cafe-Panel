const pool = require('../src/config/database');
const bcrypt = require('bcryptjs');

const testUsers = [
  { name: 'ادمین', email: 'admin@cafe.com', password: 'admin123', role: 'admin' },
  { name: 'باریستا', email: 'barista@cafe.com', password: 'barista123', role: 'barista' },
  { name: 'ویتر', email: 'waiter@cafe.com', password: 'waiter123', role: 'waiter' },
  { name: 'مشتری', email: 'customer@cafe.com', password: 'customer123', role: 'customer' },
];

async function seedTestUsers() {
  try {
    for (const user of testUsers) {
      // Check if user already exists
      const existing = await pool.query('SELECT * FROM users WHERE email = $1', [user.email]);
      if (existing.rows.length > 0) {
        console.log(`User ${user.email} already exists, skipping...`);
        continue;
      }

      // Hash password and insert user
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(user.password, salt);
      
      const result = await pool.query(
        'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
        [user.name, user.email, hashedPassword, user.role]
      );
      console.log(`Created user: ${result.rows[0].email} (${result.rows[0].role})`);
    }
    console.log('Test users seeding completed.');
  } catch (error) {
    console.error('Error seeding test users:', error);
  } finally {
    await pool.end();
  }
}

seedTestUsers();