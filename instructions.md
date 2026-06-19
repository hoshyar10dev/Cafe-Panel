📑 سند جامع وایب کدینگ (Cafe Project Architecture)
Context Rules for AI: This is the master configuration for the project. Always reference this file using @ to ensure consistency in database design, folder architecture, and custom Tailwind styling.
🔹 فاز ۱: زیرساخت داکر و دیتابیس (Database & Infrastructure)
۱. فایل docker-compose.yml
YAML
version: '3.8'

services:
  postgres_db:
    image: postgres:15-alpine
    container_name: cafe_postgres
    environment:
      POSTGRES_USER: cafe_admin
      POSTGRES_PASSWORD: cafe_secure_password
      POSTGRES_DB: cafe_management
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis_cache:
    image: redis:7-alpine
    container_name: cafe_redis
    ports:
      - "6379:6379"

volumes:
  postgres_data:
۲. اسکریپت ساخت جدول‌ها (init.sql)
SQL
CREATE TYPE user_role AS ENUM ('admin', 'barista', 'waiter', 'customer');
CREATE TYPE order_status AS ENUM ('pending', 'preparing', 'ready', 'delivered', 'canceled');

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(50) NOT NULL,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    customer_id INT REFERENCES users(id),
    total_price DECIMAL(10,2) NOT NULL,
    status order_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INT REFERENCES orders(id) ON DELETE CASCADE,
    product_id INT REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL
);
🔹 فاز ۲: ساخت بک‌اند و APIهای پایه (RESTful API & Auth)
۱. ساختار پوشه‌بندی بک‌اند (/backend)
Plaintext
backend/
├── config/          # db.js , redis.js
├── middleware/      # authMiddleware.js (کنترل JWT و سطح دسترسی نقش‌ها)
├── controllers/     # authController.js , productController.js
├── routes/          # authRoutes.js , productRoutes.js
├── server.js        # نقطه ورود برنامه Express
└── package.json
۲. قوانین معماری بک‌اند:
•	مسیر POST /api/products و تفکیک دسر/نوشیدنی فقط برای نقش admin مجاز است.
•	مسیر GET /api/products عمومی است و باید مکانیزم Cache-Aside با Redis داشته باشد (خواندن اول از ردیس، در صورت عدم وجود خواندن از دیتابیس و ذخیره در ردیس).
🔹 فاز ۳: لایه سفارشات زنده (Real-time Order Flow)
۱. جریان رویدادهای وب‌ساکت (WebSocket / Socket.io)
•	مشتری/ویتور $\rightarrow$ ثبت سفارش (POST /api/orders) $\rightarrow$ ارسال رویداد زنده NEW_ORDER به پنل باریستا.
•	باریستا $\rightarrow$ زدن دکمه شروع پخت (PATCH /status به preparing) $\rightarrow$ رویداد زنده ORDER_UPDATED.
•	باریستا $\rightarrow$ زدن دکمه آماده شد (PATCH /status به ready) $\rightarrow$ رویداد زنده ORDER_READY به پنل ویتور جهت تحویل.
🔹 فاز ۴: قوانین طراحی اختصاصی و فرانت‌اند (Custom UI & React)
۱. کانفیگ متمایز تلویند (tailwind.config.js)
برای جلوگیری از قالب‌های کلیشه‌ای و تکراری وب، تم رنگی باید بر اساس اتمسفر گرم کافه بازطراحی شود:
JavaScript
module.exports = {
  theme: {
    extend: {
      colors: {
        cafe: {
          dark: '#1A1613',     // پس‌زمینه تیره و لوکس اختصاصی
          light: '#F9F6F0',    // رنگ روشن خامه/کرمی برای تم لایت
          accent: '#C59A6F',   // رنگ طلایی/قهوه‌ای مات برای دکمه‌ها و المان‌های شاخص
          green: '#2C4A3E',    // سبز یشمی تیره برای المان‌های وضعیت و بردها
          gray: '#3A3430'
        }
      },
      fontFamily: {
        sans: ['Vazirmatn', 'sans-serif'], // فونت استاندارد و زیبای فارسی
      }
    },
  },
}
۲. استانداردهای اجباری فرانت‌اند:
•	زبان و راستا: تمام پنل‌ها باید کاملاً فارسی و دارای جهت راست‌چین (dir="rtl") باشند.
•	طراحی مدرن (Anti-Template): به جای دکمه‌ها و کارت‌های مربعی ساده، از افکت‌های شیشه‌ای مات (Glassmorphism با ترکیب backdrop-blur-md bg-white/10)، لبه‌های گرد غیراستاندارد بزرگ (rounded-2xl) و انیمیشن‌های نرم هاور (transition-all duration-300) استفاده شود.

