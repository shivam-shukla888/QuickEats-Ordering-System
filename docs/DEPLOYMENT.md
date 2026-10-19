# QuickEats Production Deployment & Configuration Guide

This guide details the complete configuration for deploying **QuickEats Backend** (Render/Railway/Docker) and **QuickEats Frontend** (Vercel) connected to **Supabase PostgreSQL** with Flyway migrations.

---

## 1. Supabase PostgreSQL Setup & Connection

Supabase provides enterprise-grade PostgreSQL with connection pooling. QuickEats is configured with Flyway migrations (`V1__Initial_schema.sql`) and HikariCP connection pooling.

### A. Obtain Supabase Connection String
1. Log in to [Supabase Dashboard](https://supabase.com/dashboard).
2. Open your project -> **Project Settings** -> **Database**.
3. Under **Connection string**, select **URI** or **JDBC**:
   - **Transaction Pooler (Port 6543)** - Recommended for serverless/high concurrency:
     ```
     jdbc:postgresql://aws-0-[region].pooler.supabase.com:6543/[db_name]?sslmode=require
     ```
   - **Session Pooler / Direct Connection (Port 5432)** - Recommended for standard Spring Boot backend:
     ```
     jdbc:postgresql://db.[project_ref].supabase.co:5432/postgres?sslmode=require
     ```
4. Note your database user (usually `postgres` or `postgres.[project_ref]`) and password.

### B. Environment Variables for Spring Boot Backend
In your hosting provider (Render / Railway / Docker), set the following environment variables:

| Variable | Example / Description | Required |
| :--- | :--- | :--- |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://aws-0-ap-south-1.pooler.supabase.com:6543/postgres?sslmode=require` | Yes |
| `SPRING_DATASOURCE_USERNAME` | `postgres.[project-ref]` | Yes |
| `SPRING_DATASOURCE_PASSWORD` | `[your-strong-supabase-db-password]` | Yes |
| `SPRING_FLYWAY_ENABLED` | `true` | Yes |
| `SPRING_FLYWAY_BASELINE_ON_MIGRATE`| `true` | Yes |
| `SPRING_JPA_HIBERNATE_DDL_AUTO` | `validate` (Flyway manages DDL safely) | Yes |
| `JWT_SECRET` | 256-bit hex key (e.g. `openssl rand -hex 32`) | Yes |
| `JWT_EXPIRATION_MS` | `86400000` (24 hours) | Optional |
| `CORS_ALLOWED_ORIGINS` | `https://quickeats-sandy.vercel.app,http://localhost:5173` | Yes |
| `GROQ_API_KEY` | `gsk_...` (for AI Food Search & Support Agent) | Optional |
| `RAZORPAY_KEY_ID` | `rzp_test_...` (Razorpay test key ID) | Optional |
| `RAZORPAY_KEY_SECRET` | `[razorpay-test-key-secret]` (HMAC-SHA256 signature verification) | Optional |
| `RAZORPAY_WEBHOOK_SECRET`| `[webhook-secret]` (Webhooks signature verification) | Optional |

> [!IMPORTANT]
> **SSL Requirement for Supabase**: Always append `?sslmode=require` to your PostgreSQL JDBC URL. Without this parameter, Supabase will reject incoming connections.

---

## 2. Database Migrations (Flyway)

The schema migration is version-controlled in `src/main/resources/db/migration/V1__Initial_schema.sql`.

On application startup, Flyway executes automatically and creates:
- `users` — Customer, Restaurant, and Admin profiles with role-based constraints.
- `refresh_tokens` — Secure token rotation with revocation tracking.
- `restaurants` — Authentic restaurant profiles, cuisines, ratings, and operating statuses.
- `menus` — Dish catalog with prices, categories, vegetarian flags, and spice levels.
- `carts` & `cart_items` — Persistent server-side cart storage.
- `orders` — Orders with server-validated totals, status lifecycle, tips, and delivery instructions.
- `payments` — Razorpay payment records, HMAC signatures, and transaction states.
- Performance indexes on foreign keys, order timestamps, and payment order IDs.

### Safe Demo Data Seeding
`DataInitializer.java` checks if tables are empty and seeds authentic North Indian and Mughlai restaurants (e.g., *Mughal Darbar*, *Tandoori Nights*, *Saffron Heritage*, *Punjab Grill*) and dishes automatically. Existing production records are never overwritten.

---

## 3. Configuring Vercel Frontend

1. Log in to [Vercel Dashboard](https://vercel.com/dashboard).
2. Navigate to **QuickEats-Frontend** -> **Settings** -> **Environment Variables**.
3. Configure the following variables:

| Variable | Value |
| :--- | :--- |
| `VITE_API_URL` | `https://quickeats-ordering-system.onrender.com` (no trailing slash) |
| `VITE_ENABLE_ANALYTICS` | `true` |

4. Trigger a production redeployment.

---

## 4. Cold-Start Handling & Free Tier Limitations

Free-tier hosts like Render spin down web services after 15 minutes of inactivity. When a customer opens QuickEats:
1. **Frontend Graceful Feedback**:
   - The frontend automatically detects server spin-up delays.
   - A live "Waking up cloud server" indicator displays with an active second timer so users are aware of the cold start.
2. **Health Check Endpoint**:
   - The backend exposes Spring Boot Actuator health endpoint:
     ```
     GET /actuator/health
     ```
   - Returning `{"status":"UP"}` with zero authentication overhead.
3. **Preventing Cold Starts**:
   - You can configure a free uptime monitor (such as [UptimeRobot](https://uptimerobot.com) or [Cron-Job.org](https://cron-job.org)) to ping `/actuator/health` every 10 minutes to keep the container continuously warm.

---

## 5. Security & Payment Hardening Checklist

- [x] **Zero Client-Side Price Trust**: Cart totals and order pricing are computed exclusively from database menu records; client price overrides are discarded.
- [x] **IDOR Protection**: Order history and status updates are restricted to the authenticated user owning the order or authenticated administrators (`@PreAuthorize`).
- [x] **Cryptographic Payment Verification**: Payment confirmations verify HMAC-SHA256 signatures (`razorpay_order_id + "|" + razorpay_payment_id`) against `razorpay.key.secret`.
- [x] **Idempotency**: Duplicate payment verification webhooks or retries return existing confirmed state without duplicating order processing.
- [x] **Secrets Hygiene**: No production database passwords, JWT secrets, or Groq API keys are hardcoded in the codebase.
