# QuickEats

[**Open QuickEats**](https://quickeats-sandy.vercel.app/) · [API health](https://quickeats-ordering-system.onrender.com/api/health) · [CI runs](https://github.com/shivam-shukla888/QuickEats-Ordering-System/actions)

A full-stack restaurant ordering demo built with React 19, Vite, Spring Boot 3 and Java 17. Browse restaurant menus, search for dishes, build a single-restaurant cart, place a demo order and follow its status.

**Use fictional details only.** Payments and rider movement are simulated. The public demo uses an in-memory H2 database, so data can disappear on restart or redeployment. The first request after inactivity can take over a minute.

## Try an order

1. Open Punjab Dhaba and add Butter Chicken (₹329).
2. Apply WELCOME50. With free delivery, ₹12 packaging, ₹16.45 simulated tax and a ₹100 discount, the total is **₹257.45** before a tip.
3. Register a customer account or log in. Return to the cart, choose cash on delivery or a simulated payment, then place the order.
4. Check the ordered items and amount in Orders. Cancel before dispatch or follow the simulation on the tracking page.

The server recalculates prices from its own menu and rejects a changed quote. Both the browser and server calculate charges in paise. Delivery costs ₹29 below a ₹299 item subtotal and is free from ₹299. Packaging is ₹12 and simulated tax is 5% of the item subtotal. WELCOME50 saves 50% up to ₹100, QUICKEATS saves up to ₹50 and FREEDEL removes the delivery fee.

## Local setup

Install JDK 17 or 21, Maven 3.9 and Node.js 22.12+ or 24. Run the following from two terminals.

### Backend

```sh
git clone https://github.com/shivam-shukla888/QuickEats-Ordering-System.git
cd QuickEats-Ordering-System
mvn spring-boot:run
```

[Check the API](http://localhost:8080/api/health). An empty database is populated with 12 restaurants and 96 dishes from [the shared menu](QuickEats-Frontend/src/preview.json). The prices are illustrative Indian delivery prices, from ₹29 to ₹479. Editing this file requires rebuilding both apps. Existing restaurant records are preserved.

### Frontend

From the repository root in the second terminal, run

```sh
cd QuickEats-Frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173/). Vite uses the local backend in development. A production build defaults to the Render API. Set VITE_API_BASE_URL before building to point to another deployment.

## Checks

| Directory | Command | Coverage |
| --- | --- | --- |
| Repository root | `mvn clean package` | Backend tests, REST checkout flow and executable JAR |
| QuickEats-Frontend | `npm run lint` | Undefined variables, hook usage and unreachable code |
| QuickEats-Frontend | `npm test` | Delivery threshold, discount limits, rounding and invalid inputs |
| QuickEats-Frontend | `npm run build` | Production assets in dist |

## Browser regression check

With the seeded local API running and Vite at http://localhost:5173, install Python Playwright with `python -m pip install playwright` and `python -m playwright install chromium`. Run `python QuickEats-Frontend/tests/checkout.py` from the repository root. The test uses disposable local customers for desktop and mobile, blocks external calls, and checks cart reload, coupon pricing, registration, payment, order history, rejected passwords and sign-in after logout.

The store displays a bundled preview of the seed menu while the API wakes up. Checkout checks the live menu and backend pricing version. The public Vercel host forwards REST requests to Render. Other hosts use VITE_API_URL or the configured default. Socket connections go to the API directly.

## Deployment and configuration

The [Spring Boot backend](src/main/java/com/quickeats) builds via the root [Dockerfile](Dockerfile). The [Vite frontend](QuickEats-Frontend) deploys separately from QuickEats-Frontend on Vercel. Configure environment variables through the host or process environment. See [.env.example](.env.example) for variable names.

- Use a persistent PostgreSQL or MySQL datasource before relying on order history. Configure SPRING_DATASOURCE_URL, SPRING_DATASOURCE_USERNAME and SPRING_DATASOURCE_PASSWORD.
- Set a unique JWT_SECRET of at least 32 bytes for a stable deployment. The fallback is generated at startup. CORS_ALLOWED_ORIGINS accepts comma-separated frontend origins.
- Groq features depend on GROQ_API_KEY. Push notifications are opt-in and require valid Firebase configuration on both sides plus VITE_ENABLE_FCM=true.
- Real payment collection, dispatch and production operational monitoring are outside this demo.

## License

MIT License.
