# 🥗 QuickEats — Full-Stack AI Food Ordering & Delivery SaaS

[![QuickEats CI Pipeline](https://github.com/shivam-shukla888/QuickEats-Ordering-System/actions/workflows/ci.yml/badge.svg)](https://github.com/shivam-shukla888/QuickEats-Ordering-System/actions/workflows/ci.yml)
[![Tests Passing](https://img.shields.io/badge/tests-102%20passing-brightgreen)](file:///pom.xml)
[![Spring Boot 3](https://img.shields.io/badge/Spring%20Boot-3.2.3-green)](https://spring.io)
[![Database](https://img.shields.io/badge/Database-Supabase%20PostgreSQL%20%2F%20Flyway-blue)](https://supabase.com)
[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%20%2B%20Tailwind-purple)](https://vitejs.dev)

QuickEats is a modernized, production-ready, full-stack food delivery SaaS application featuring authentic restaurant discovery, dynamic food photography, real-time WebSocket order tracking, AI natural-language search & customer support powered by Groq Llama 3, and a hardened payment & checkout pipeline.

Live Frontend: [https://quickeats-sandy.vercel.app](https://quickeats-sandy.vercel.app/)

---

## 🌟 Modernized Highlights & Architectural Upgrades

### 1. 🗄️ Supabase PostgreSQL & Versioned Flyway Migrations
- **Flyway DDL Versioning (`V1__Initial_schema.sql`)**: PostgreSQL DDL managing `users`, `refresh_tokens`, `restaurants`, `menus`, `carts`, `cart_items`, `orders`, and `payments`.
- **Supabase Pooler Integration**: Configured for both direct (port 5432) and transaction pooler (port 6543) connections with mandatory SSL (`sslmode=require`).
- **Safe Seeding**: `DataInitializer.java` checks for existing records before seeding authentic North Indian restaurants and dishes—guaranteeing no duplicate rows or production overwrites.

### 2. 🛡️ Robust Security & IDOR Hardening
- **Server-Side Price Authority**: The backend recalculates item totals directly from `Menu` database records. Frontend-supplied item prices or discounts are strictly ignored to prevent price tampering.
- **Strict Role-Based Access Control**:
  - `GET /api/orders` (bulk order view) is secured with `@PreAuthorize("hasAnyRole('ADMIN', 'RESTAURANT', 'RESTAURANT_OWNER', 'OWNER')")`. Plain customers cannot view other users' orders.
  - `GET /api/users` is restricted to administrators only.
- **Cryptographic Payment Verification**: Payment confirmations verify HMAC-SHA256 signatures (`razorpay_order_id + "|" + razorpay_payment_id`) against `razorpay.key.secret` with idempotency safeguards against duplicate callback replay.
- **Token Rotation & Revocation**: JWT access tokens (15-30m) paired with database-persisted refresh tokens (30d) and Redis revocation synchronization.

### 3. 🎨 Complete UI/UX Redesign
- **Vibrant Visual System**: High-resolution dish photography (`foodImages.js`), Veg/Non-Veg badges, spice-level indicators, delivery badges, and review metrics.
- **Interactive Menu & Discovery**: In-menu instant search, dietary filter pills (All, Vegetarian, Non-Veg, Chef Specials), and category tabs.
- **Redesigned Cart Drawer**: Slide-out cart drawer with item thumbnails, stepper controls, cooking & delivery instructions, promo codes, delivery tipping, and real-time backend synchronization (`/api/cart`).
- **Cold-Start Resilience**: Live animated server-wake counter on Render free-tier cold starts, skeleton loaders, and retry prompts.

---

## 🛠️ Technology Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Backend** | Java 17, Spring Boot 3.2.3 | REST APIs, Spring Security 6, JPA Hibernate |
| **Database** | PostgreSQL (Supabase), Flyway 9.x | Managed cloud database with versioned migrations |
| **Real-Time** | Spring WebSocket, STOMP, SockJS | Order status updates and simulated rider tracking |
| **AI LLM** | Groq API (`llama-3.1-8b-instant`) | Natural-language food discovery and customer support agent |
| **Frontend** | React 19, Vite 8, Tailwind CSS | High-performance SPA with modern component architecture |
| **Payments** | Razorpay Test Suite | Server-side order creation and HMAC-SHA256 verification |

---

## 🧪 Testing & Quality Gates

The codebase contains automated tests across unit, integration, and security layers:

```bash
# Run all backend tests (102 tests)
.\mvnw.bat test

# Run frontend production build
cd QuickEats-Frontend
npm run build
```

### Verified Test Suites:
- `OrderSecurityTest.java` (7 tests): IDOR customer isolation, privilege escalation defense, order cancellation ownership checks.
- `PaymentServiceTest.java` (9 tests): Cryptographic HMAC-SHA256 signature verification, idempotency checks, payment order lifecycle.
- `OrderServiceTest.java` (10 tests): Price tampering immunity, empty items validation, invalid quantity rejection, restaurant mismatch detection.
- `WebSocketSecurityTest.java` & `JwtUtilTest.java`: WebSocket authentication, token expiration, signature validation.
- `UserServiceTest.java`, `RefreshTokenTest.java`, `RestaurantServiceTest.java`: User domain services, refresh token rotation, and catalog queries.

---

## 🚀 Running Locally

### Prerequisites
- JDK 17 or higher
- Node.js 18+ and npm

### 1. Backend:
```bash
# Using the preconfigured Maven wrapper:
.\mvnw.bat spring-boot:run
```
The backend starts on `http://localhost:8080`.

### 2. Frontend:
```bash
cd QuickEats-Frontend
npm install
npm run dev
```
The frontend starts on `http://localhost:5173`.

---

## 📖 Deployment Guide

For full deployment instructions covering Supabase PostgreSQL, Render backend, and Vercel frontend, consult [`docs/DEPLOYMENT.md`](file:///c:/Users/thesh/OneDrive/Desktop/QuickEats-Ordering-System/docs/DEPLOYMENT.md).

---

## 📜 License
MIT License.
