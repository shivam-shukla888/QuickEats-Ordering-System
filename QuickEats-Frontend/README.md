# QuickEats frontend

[Live app](https://quickeats-sandy.vercel.app/) · [Full setup and API instructions](../README.md)

Use Node.js 22.12+ or 24. Start the Spring server on port 8080 first, then run `npm ci` and `npm run dev`. Open [localhost:5173](http://localhost:5173/).

The app uses React Router, Tailwind CSS and Axios. Route components load on demand. The cart uses [integer-paise billing](src/utils/pricing.js) and the server validates the final quote. Order tracking falls back to polling when the WebSocket is unavailable.

Run `npm run lint`, `npm test` and `npm run build` before deploying. Set VITE_API_BASE_URL at build time if using a different API. Publish the generated dist directory and rewrite client routes to index.html.
