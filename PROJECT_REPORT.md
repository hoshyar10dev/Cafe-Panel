# گزارش جامع پروژه مدیریت کافه (Cafe Management System)

---

## 📋 فهرست مطالب
1. [خلاصه پروژه](#خلاصه-پروژه)
2. [فاز ۱: زیرساخت و دیتابیس](#فاز-۱-زیرساخت-و-دیتابیس)
3. [فاز ۲: بک‌اند و API](#فاز-۲-بک‌اند-و-api)
4. [فاز ۳: ارتباطات زنده (Real-time)](#فاز-۳-ارتباطات-زنده-real-time)
5. [فاز ۴: فرانت‌اند (React UI)](#فاز-۴-فرانت‌اند-react-ui)
6. [معماری کلی سیستم](#معماری-کلی-سیستم)
7. [وضعیت تکمیل شده](#وضعیت-تکمیل-شده)
8. [موارد ناقص و پیشنهادات](#موارد-ناقص-و-پیشنهادات)

---

## خلاصه پروژه

| مشخصات | توضیحات |
|--------|---------|
| **نام پروژه** | Cafe Management System |
| **نوع پروژه** | سیستم مدیریت کافه با قابلیت سفارش‌گیری زنده |
| **تکنولوژی بک‌اند** | Node.js + Express.js (v5) |
| **تکنولوژی فرانت‌اند** | React 19 + Vite + Tailwind CSS v4 |
| **دیتابیس** | PostgreSQL 15 |
| **کش** | Redis 7 |
| **ارتباط زنده** | Socket.io |
| **احراز هویت** | JWT (JSON Web Token) |
| **زبان رابط کاربری** | فارسی (RTL) |

---

## فاز ۱: زیرساخت و دیتابیس

### ✅ فایل‌های پیاده‌سازی شده:

#### 1. `docker-compose.yml`
- **سرویس PostgreSQL**: نسخه 15-alpine با نام `cafe_postgres`
- **سرویس Redis**: نسخه 7-alpine با نام `cafe_redis`
- **Volume**: ذخیره‌سازی پایدار داده‌های PostgreSQL
- **Init Script**: اجرای خودکار `init.sql` هنگام ساخت دیتابیس
- **پورت‌ها**: PostgreSQL روی 5432 و Redis روی 6379

#### 2. `init.sql` - ساختار دیتابیس
**ENUM Types:**
- `user_role`: admin, barista, waiter, customer
- `order_status`: pending, preparing, ready, delivered, canceled

**جداول:**

| جدول | توضیحات | فیلدها |
|------|---------|--------|
| `users` | اطلاعات کاربران | id, name, email, password_hash, role, created_at |
| `products` | محصولات کافه | id, title, description, price, category, is_available, created_at |
| `orders` | سفارشات | id, customer_id, total_price, status, created_at |
| `order_items` | اقلام سفارش | id, order_id, product_id, quantity, unit_price |

#### 3. `.env` - متغیرهای محیطی
```
PORT=3002
DB_USER=cafe_admin
DB_PASSWORD=cafe_secure_password
DB_NAME=cafe_management
DB_HOST=localhost
DB_PORT=5432
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key
```

#### 4. `STARTUP_GUIDE.md` - راهنمای راه‌اندازی
- دستورات Docker Compose (up, down, stop, logs)
- نحوه اتصال به دیتابیس
- نکات مربوط به Volume و داده‌ها

---

## فاز ۲: بک‌اند و API

### ✅ ساختار پوشه‌بندی:
```
src/
├── index.js              # نقطه ورود اصلی (Express + Socket.io)
├── config/
│   ├── database.js       # اتصال PostgreSQL (Connection Pool)
│   └── redis.js          # اتصال Redis
├── middleware/
│   └── auth.js           # JWT Authentication + RBAC
├── controllers/
│   ├── authController.js # ثبت‌نام و ورود
│   ├── productController.js # CRUD محصولات
│   └── orderController.js # مدیریت سفارشات
└── routes/
    ├── authRoutes.js     # مسیرهای احراز هویت
    ├── productRoutes.js  # مسیرهای محصولات
    └── orderRoutes.js    # مسیرهای سفارشات
```

### ✅ اتصال به دیتابیس (`config/database.js`)
- استفاده از `pg.Pool` برای مدیریت اتصال
- پشتیبانی از Connection Pooling
- مدیریت خطا و اتصال مجدد

### ✅ اتصال به Redis (`config/redis.js`)
- استفاده از Redis v6 client
- اتصال خودکار هنگام استارت
- مدیریت خطا و لاگینگ

### ✅ سیستم احراز هویت (`middleware/auth.js`)
- **authenticateToken**: بررسی و اعتبارسنجی JWT
- **authorizeRoles**: کنترل دسترسی بر اساس نقش (RBAC)
- خروجی: `JWT_SECRET` برای استفاده در کنترلرها

### ✅ APIهای احراز هویت (`controllers/authController.js`)
| متد | مسیر | توضیحات |
|-----|------|---------|
| POST | `/api/auth/register` | ثبت‌نام کاربر جدید |
| POST | `/api/auth/login` | ورود و دریافت توکن |

**ویژگی‌ها:**
- هش کردن پسورد با bcryptjs (salt: 10)
- بررسی تکراری نبودن ایمیل
- تولید JWT با اعتبار ۱ روز
- پشتیبانی از نقش‌های مختلف

### ✅ APIهای محصولات (`controllers/productController.js`)
| متد | مسیر | دسترسی | توضیحات |
|-----|------|--------|---------|
| GET | `/api/products` | عمومی | لیست همه محصولات (با Cache-Aside) |
| POST | `/api/products` | admin | ایجاد محصول جدید |
| PUT | `/api/products/:id` | admin | ویرایش محصول |
| DELETE | `/api/products/:id` | admin | حذف محصول |

**ویژگی‌های Cache-Aside:**
- کلید کش: `cafe:products:all`
- مدت اعتبار: 3600 ثانیه (۱ ساعت)
- Invalidations خودکار هنگام CRUD

### ✅ APIهای سفارشات (`controllers/orderController.js`)
| متد | مسیر | دسترسی | توضیحات |
|-----|------|--------|---------|
| GET | `/api/orders` | admin, manager, barista, waiter | لیست همه سفارشات |
| POST | `/api/orders` | admin, manager, waiter, customer | ایجاد سفارش جدید |
| PATCH | `/api/orders/:id/status` | admin, manager, barista | تغییر وضعیت سفارش |

**ویژگی‌ها:**
- استفاده از Transaction برای ایجاد سفارش
- ذخیره همزمان سفارش و اقلام آن
- ارسال رویدادهای Socket.io هنگام تغییرات

---

## فاز ۳: ارتباطات زنده (Real-time)

### ✅ پیاده‌سازی Socket.io (`src/index.js`)

**تنظیمات:**
- CORS فعال برای همه منابع
- اتصال به HTTP server

**رویدادهای ورودی (Client → Server):**
| رویداد | توضیحات |
|--------|---------|
| `join_role` | کاربر به اتاق نقش خود می‌پیوندد (barista, waiter, etc.) |
| `join_order` | کاربر به اتاق یک سفارش خاص می‌پیوندد |
| `disconnect` | قطع اتصال کاربر |

**رویدادهای خروجی (Server → Client):**
| رویداد | هدف | توضیحات |
|--------|-----|---------|
| `NEW_ORDER` | barista | سفارش جدید ایجاد شده |
| `ORDER_UPDATED` | waiter | وضعیت سفارش به preparing تغییر کرده |
| `ORDER_READY` | waiter | سفارش آماده تحویل شده |
| `ORDER_UPDATED` | order_{id} | به‌روزرسانی عمومی سفارش |

**Health Check Endpoint:**
- `GET /health`: بررسی اتصال به PostgreSQL و Redis

---

## فاز ۴: فرانت‌اند (React UI)

### ✅ ساختار فرانت‌اند:
```
frontend/
├── package.json          # وابستگی‌های React
├── vite.config.js        # تنظیمات Vite
├── index.html            # نقطه ورود HTML
├── public/               # فایل‌های استاتیک
└── src/
    ├── main.jsx          # نقطه ورود React
    ├── App.jsx           # کامپوننت اصلی
    ├── App.css           # استایل‌های عمومی
    ├── index.css         # تنظیمات Tailwind و تم
    └── assets/
        ├── hero.png
        ├── react.svg
        └── vite.svg
```

### ✅ وابستگی‌های فرانت‌اند:
| بسته | نسخه | کاربرد |
|------|------|--------|
| react | 19.2.6 | فریمورک UI |
| socket.io-client | 4.8.3 | ارتباط زنده |
| lucide-react | 1.17.0 | آیکون‌ها |
| tailwindcss | 4.3.0 | استایل‌دهی |
| vite | 8.0.12 | باندلر و Dev Server |

### ✅ تم رنگی اختصاصی (`index.css`):
| متغیر | رنگ | کاربرد |
|-------|-----|--------|
| `cafe-dark` | #1A1613 | پس‌زمینه اصلی |
| `cafe-light` | #F9F6F0 | متن و المان‌های روشن |
| `cafe-accent` | #C59A6F | دکمه‌ها و المان‌های شاخص |
| `cafe-green` | #2C4A3E | المان‌های وضعیت |
| `cafe-gray` | #3A3430 | المان‌های ثانویه |

**فونت:** Vazirmatn (فارسی)

### ✅ کامپوننت‌های UI:
- **Glass Panel**: `bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl`
- **Glass Card**: `bg-white/[0.02] backdrop-blur-sm border border-white/5 rounded-xl`

### ✅ پنل مدیریت سفارشات (`App.jsx`):
**ویژگی‌ها:**
- رابط کاربری کاملاً فارسی و RTL
- نمایش سه ستونه سفارشات (در انتظار / در حال آماده‌سازی / آماده تحویل)
- کارت‌های آماری بالای صفحه
- دکمه‌های تغییر وضعیت برای هر سفارش
- طراحی Glassmorphism

**ستون‌ها:**
1. **در انتظار (زرد)**: دکمه "شروع آماده‌سازی"
2. **در حال آماده‌سازی (آبی)**: دکمه "آماده شد ✓"
3. **آماده تحویل (سبز)**: دکمه "تحویل شد 🎉"

**وضعیت فعلی:** داده‌های نمونه (Mock Data) - هنوز به API متصل نیست

---

## معماری کلی سیستم

```
┌─────────────────────────────────────────────────────────────┐
│                        Client (Browser)                      │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  React App (Vite + Tailwind CSS + Socket.io Client)  │  │
│  │  - پنل مدیریت سفارشات (RTL - فارسی)                  │  │
│  │  - Glassmorphism UI                                   │  │
│  └───────────────────────────────────────────────────────┘  │
└───────────────┬───────────────────────────────┬─────────────┘
                │ HTTP/REST                     │ WebSocket
                ▼                               ▼
┌─────────────────────────────────────────────────────────────┐
│                     Backend Server (Express)                 │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Routes → Controllers → Database/Cache                │  │
│  │  - Auth (JWT + RBAC)                                  │  │
│  │  - Products (Cache-Aside with Redis)                  │  │
│  │  - Orders (Transaction + Socket.io Events)            │  │
│  └───────────────────────────────────────────────────────┘  │
└───────────────┬───────────────────────────────┬─────────────┘
                │                               │
                ▼                               ▼
┌───────────────────────┐          ┌───────────────────────┐
│   PostgreSQL 15       │          │   Redis 7             │
│   - users             │          │   - Cache محصولات     │
│   - products          │          │   - کلید: cafe:products:all │
│   - orders            │          │   - TTL: 3600s        │
│   - order_items       │          │                       │
└───────────────────────┘          └───────────────────────┘
```

---

## وضعیت تکمیل شده

### ✅ تکمیل شده:
- [x] زیرساخت Docker (PostgreSQL + Redis)
- [x] اسکریپت ساخت دیتابیس (init.sql)
- [x] اتصال به دیتابیس (Connection Pool)
- [x] اتصال به Redis
- [x] سیستم احراز هویت (JWT)
- [x] کنترل دسترسی نقش‌محور (RBAC)
- [x] API ثبت‌نام و ورود
- [x] API محصولات (CRUD کامل)
- [x] مکانیزم Cache-Aside با Redis
- [x] Cache Invalidation خودکار
- [x] API سفارشات (ایجاد، لیست، تغییر وضعیت)
- [x] Transaction برای ایجاد سفارش
- [x] Socket.io Server Setup
- [x] رویدادهای زنده (NEW_ORDER, ORDER_UPDATED, ORDER_READY)
- [x] Health Check Endpoint
- [x] Graceful Shutdown
- [x] فرانت‌اند React با Vite
- [x] تم رنگی اختصاصی کافه
- [x] طراحی Glassmorphism
- [x] رابط کاربری فارسی RTL
- [x] پنل مدیریت سفارشات (سه ستونه)
- [x] مستندات راه‌اندازی

### ⚠️ موارد ناقص:
- [ ] اتصال فرانت‌اند به API بک‌اند
- [ ] اتصال Socket.io Client به Server
- [ ] صفحه ورود/ثبت‌نام
- [ ] مدیریت محصولات در فرانت‌اند
- [ ] فرم ایجاد سفارش جدید
- [ ] نمایش نام میز و جزئیات مشتری
- [ ] تست و خطایابی کامل
- [ ] Dockerize کردن بک‌اند و فرانت‌اند

---

## پیشنهادات برای توسعه آینده

1. **اتصال فرانت به بک‌اند**: ایجاد سرویس‌های API برای ارتباط با endpoints
2. **صفحه لاگین**: فرم ورود و ثبت‌نام با اعتبارسنجی
3. **پنل ادمین**: مدیریت محصولات، کاربران و گزارشات
4. **پنل باریستا**: دریافت سفارشات زنده و تغییر وضعیت
5. **پنل ویتور**: ثبت سفارش و مشاهده وضعیت
6. **چند زبانه**: پشتیبانی از انگلیسی و فارسی
7. **تست**: نوشتن Unit Test و Integration Test
8. **CI/CD**: راه‌اندازی Pipeline خودکار
9. **مانیتورینگ**: اضافه کردن Logging و Monitoring

---

## آمار پروژه

| معیار | مقدار |
|-------|-------|
| **تعداد فایل‌ها** | ~20 فایل |
| **خطوط کد بک‌اند** | ~500 خط |
| **خطوط کد فرانت‌اند** | ~200 خط |
| **تعداد API endpoints** | 8 |
| **تعداد جداول دیتابیس** | 4 |
| **تعداد نقش‌های کاربر** | 4 |
| **تکنولوژی‌های استفاده شده** | 8+ |

---

*گزارش تهیه شده در تاریخ: 1403/09/20*
*نسخه پروژه: 1.0.0*