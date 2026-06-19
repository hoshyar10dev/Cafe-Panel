---
name: cafe-db-manager
description: Instructions for managing the cafe database, handling SQL transactions for orders, and syncing with Redis cache.
---

# cafe-db-manager

This skill ensures that all database operations (PostgreSQL) and caching layers (Redis) inside the Cafe Management System follow enterprise-grade standards. It guarantees data integrity and prevents cache inconsistency.

## Usage

Use this skill whenever the user asks to:
1. Create, modify, or extend any API endpoints related to Orders (`/api/orders`).
2. Manage Menu Products (`/api/products`) or handle Database schemas/queries.
3. Fix issues related to database connection pooling or Redis cache invalidation.

## Steps

1. **Enforce Database Transactions for Orders**: 
   Every time a new order is created, you MUST use a PostgreSQL Transaction (`BEGIN` ... `COMMIT`). If inserting into `order_items` fails, the parent `orders` record must be rolled back immediately to keep the database clean.

2. **Implement Cache-Aside with Redis**:
   When reading products, always check Redis first using the key `cafe:products:all`. If it's a cache miss, fetch from PostgreSQL and store it in Redis with a TTL of 3600 seconds.

3. **Handle Automatic Cache Invalidation**:
   Any CRUD operation (POST, PUT, DELETE) on products MUST instantly invalidate the Redis cache by deleting or updating the `cafe:products:all` key to prevent the frontend from displaying stale data.

4. **Emit Real-time Socket Events**:
   After a successful database operation on orders (like status updates or new creations), ensure the appropriate Socket.io events (`NEW_ORDER`, `ORDER_UPDATED`, or `ORDER_READY`) are emitted to the correct role-based rooms.