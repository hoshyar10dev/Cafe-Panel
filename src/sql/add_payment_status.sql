-- افزودن وضعیت پرداخت به جدول سفارشات
CREATE TYPE payment_status_type AS ENUM ('pending', 'paid', 'refunded');

ALTER TABLE orders ADD COLUMN payment_status payment_status_type NOT NULL DEFAULT 'pending';