-- جدول تنظیمات باریستا
CREATE TABLE IF NOT EXISTS barista_settings (
  id SERIAL PRIMARY KEY,
  allow_others_to_update BOOLEAN DEFAULT false,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- درج مقدار پیش‌فرض
INSERT INTO barista_settings (allow_others_to_update) 
VALUES (false)
ON CONFLICT DO NOTHING;

-- جدول لاگ تغییرات وضعیت سفارشات
CREATE TABLE IF NOT EXISTS order_status_logs (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  old_status VARCHAR(20),
  new_status VARCHAR(20),
  created_at TIMESTAMP DEFAULT NOW()
);

-- ایندکس برای جستجوی سریع‌تر
CREATE INDEX IF NOT EXISTS idx_order_status_logs_order_id ON order_status_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_logs_created_at ON order_status_logs(created_at DESC);