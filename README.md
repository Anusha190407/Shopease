# Nestro

Nestro is a responsive full-stack shopping demo built with React, TypeScript, Express, and MongoDB. It presents a curated catalogue of 40 products across four main categories. Product names, descriptions, and photos are initially sourced from DummyJSON; selected records are saved in MongoDB so normal browsing uses the database. Prices and stock are illustrative demo values in INR.

This project does not process real payments. Checkout creates a mock order after validating delivery details, checking database stock, and calculating the amount from MongoDB product prices.

## Project overview

The React application provides the storefront and shopping flows. The Express API serves saved products and orders. Mongoose connects the API to the `nestro` database in MongoDB Atlas or another MongoDB deployment. Vite proxies local `/api` requests to Express during development.

### Categories

- Electronics
- Fashion
- Beauty
- Home & Living

The catalogue currently uses these four categories without subcategories.

## Features

- Responsive home page, product catalogue, product details, wishlist, cart, checkout, and order confirmation pages
- Search, category filtering, and price sorting
- Product images from the selected DummyJSON records, with an in-app fallback when an image cannot load
- Persistent cart and wishlist using browser `localStorage`
- Stock-aware cart quantity controls
- Delivery form validation for name, phone, email, address, city, state, and PIN code
- Mock order creation, generated order IDs, saved order lookup, and stock updates
- Server-side order totals calculated from product prices stored in MongoDB

## Technology stack

- **Frontend:** React 18, TypeScript, Vite, React Router, CSS
- **Backend:** Node.js, Express, TypeScript, Mongoose
- **Database:** MongoDB
- **Catalogue source:** DummyJSON Products API, used by the explicit seed command
- **Tests:** Vitest for client store calculations; Node.js test runner for server/API and catalogue tests

## System architecture

```text
Browser (React + React Router)
        │ /api requests
        ▼
Vite development proxy (localhost:5173 → localhost:4000)
        │
        ▼
Express API ── Mongoose ── MongoDB database: nestro
                               ├── Product records
                               └── Mock order records
```

The seed script fetches products from DummyJSON when run. It maps source categories into the four Nestro categories and writes the selected 40 records to MongoDB. The script assigns its own demo prices and stock; it does not use DummyJSON's sample price or stock values.

## Project structure

```text
.
├── client/
│   ├── src/
│   │   ├── App.tsx              # Pages, routes, and shared storefront UI
│   │   ├── main.tsx             # React application entry point
│   │   ├── store.tsx            # Cart, wishlist, and cart calculations
│   │   ├── store.test.ts        # Cart calculation tests
│   │   ├── styles.css           # Shared responsive styling
│   │   └── types.ts             # API types and frontend requests
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts           # Vite config and /api proxy
├── server/
│   ├── src/
│   │   ├── index.ts             # Express API and MongoDB connection
│   │   ├── catalogue.ts         # Source category mapping and selection
│   │   ├── config.ts            # Loads the root .env file
│   │   ├── seed.ts              # Imports or refreshes the 40 products
│   │   └── models/              # Mongoose Product and Order models
│   ├── test/
│   │   ├── api-validation.test.js
│   │   └── catalogue.test.js
│   ├── package.json
│   └── tsconfig.json
├── .env.example
├── .gitignore
├── package.json                 # npm workspace scripts
└── README.md
```

Generated `dist`, dependency, coverage, and TypeScript build cache files are excluded from this outline and Git.

## Prerequisites

- Node.js 20 or later and npm
- A MongoDB database, such as a MongoDB Atlas cluster
- Outbound internet access when running the seed command to fetch DummyJSON data

## Installation and environment setup

1. Clone or download the repository and open a terminal in the project root.

2. Install all workspace dependencies:

   ```sh
   npm install
   ```

3. Create a root `.env` file from the example:

   ```sh
   # macOS, Linux, or Git Bash
   cp .env.example .env

   # Windows PowerShell
   Copy-Item .env.example .env
   ```

4. Edit `.env` and replace the placeholders with your own MongoDB Atlas URI and settings:

   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster-host/nestro?retryWrites=true&w=majority
   PORT=4000
   CLIENT_ORIGIN=http://localhost:5173
   ```

   The API also selects the `nestro` database when it connects. URL-encode reserved characters in the database username or password before placing them in the URI.

5. In MongoDB Atlas, create a database user and add the development machine's public IP address under **Network Access**. Use a narrowly scoped IP entry; do not open access to all IP addresses for routine development.

`.env` is ignored by Git. `.env.example` must contain placeholder values only. Never put credentials in source files, README text, screenshots, or commits.

## Seed the product catalogue

The seeder inserts or updates the selected records by their DummyJSON product ID. Run this after setting `MONGODB_URI` and before browsing if the database is empty:

```sh
npm run seed
```

It fetches source product data from `https://dummyjson.com/products?limit=0`, selects 10 products per Nestro category, and stores product text and image URLs with locally generated demo prices and stock quantities. Re-running the command refreshes these records by source ID.

## Run the application

Start both the API and Vite development server from the project root:

```sh
npm run dev
```

Open <http://localhost:5173>. Vite serves the frontend and proxies `/api` to Express on port 4000. The backend connects to MongoDB before it starts listening. Check <http://localhost:4000/api/health> for API and database status.

To run a server individually, use separate terminals from the project root:

```sh
npm run dev -w server
npm run dev -w client
```

The default API port is `4000`; set `PORT` in `.env` to change it. The Vite proxy target is configured in `client/vite.config.ts` and currently points to `http://localhost:4000`.

## API endpoints

All API routes use the `/api` prefix and return JSON.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Reports API status and whether Mongoose is connected to the database. |
| `GET` | `/api/products` | Returns products in the four Nestro categories. Optional query parameters: `category`, `search`, and `sort=price-asc` or `sort=price-desc`. |
| `GET` | `/api/products/:id` | Returns one product and up to four related products from its category. Accepts a MongoDB ID or DummyJSON source ID. |
| `POST` | `/api/orders` | Validates customer information and product quantities, checks stock, calculates totals using saved product prices, decrements stock, and creates a mock order. |
| `GET` | `/api/orders/:orderId` | Retrieves a saved order by its generated order ID. |

Order requests require customer name, phone, email, delivery address, city, state, PIN code, and an array of product IDs and positive integer quantities. The API returns `400` for invalid input and `409` when stock is insufficient. It does not accept a client-provided total as authoritative and does not integrate a payment provider.

## MongoDB Atlas configuration

The backend reads `MONGODB_URI` from the root `.env` file. Mongoose connects to the database named `nestro`. On a successful connection, the API logs the database name and starts listening on the configured port. Connection failures are reported in the backend terminal; the API does not start listening until the initial connection succeeds.

Product records are stored in the `products` collection and mock orders in the `orders` collection (Mongoose collection names may be pluralized automatically). The seeder is the only part of normal setup that calls DummyJSON; storefront requests read from MongoDB.

## Tests and build commands

Run the tests that are present in the repository:

```sh
npm test
```

- Client Vitest tests cover cart subtotal arithmetic and quantity clamping against stock.
- Server Node tests cover health state, customer and item validation, order totals from database prices, stock updates and rejection, order lookup, catalogue selection, demo price/stock generation, and insufficient source data.
- The server test script compiles the server before running its Node tests. These tests use mocked product/order model methods for order behavior; they do not require a live Atlas database.

Build the frontend with:

```sh
npm run build
```

The server also has a TypeScript build script:

```sh
npm run build -w server
```

## Security considerations

- Keep `.env` private and out of version control. Commit only `.env.example` with non-secret placeholders.
- Use a dedicated MongoDB database user with only the access this project needs, and restrict Atlas Network Access to trusted IPs.
- Do not put MongoDB credentials in client-side variables, because frontend environment values can be shipped to the browser.
- Checkout is a mock flow and intentionally does not request or store card details.
- Treat seeded prices and stock as college project demo data, not verified market information or real inventory.

## Future enhancements

- Add pagination and richer filtering as the catalogue grows.
- Add production deployment configuration and environment-specific CORS settings.
- Add authentication and per-user cart/wishlist persistence if account features are needed.
- Add integration tests against a disposable test database and automated CI checks.
- Add product condition metadata for older or refurbished devices where relevant.
