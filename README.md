<div align="center">

<h1>NESTRO<span style="color:#7d8e74;">.</span></h1>

<p><strong>Discover better. Shop smarter. Experience Nestro.</strong></p>

<p>
  A calm, editorial full-stack e-commerce web application built with React, TypeScript, Express, and MongoDB — designed for thoughtful browsing, reliable server-side order calculation, and a clean everyday shopping flow across four curated departments.
</p>

<p>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/React-18.3-232722?style=flat-square&logo=react&logoColor=61DAFB" alt="React 18" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/TypeScript-5.6-232722?style=flat-square&logo=typescript&logoColor=3178C6" alt="TypeScript" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/Vite-6.0-232722?style=flat-square&logo=vite&logoColor=646CFF" alt="Vite" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/Node.js-20+-232722?style=flat-square&logo=node.js&logoColor=5FA04E" alt="Node.js" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/Express-4.21-232722?style=flat-square&logo=express&logoColor=ffffff" alt="Express" /></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/MongoDB-Mongoose_8.9-232722?style=flat-square&logo=mongodb&logoColor=47A248" alt="MongoDB" /></a>
  <a href="#testing"><img src="https://img.shields.io/badge/Tests-Vitest_%26_Node_Runner-495d47?style=flat-square" alt="Tests" /></a>
</p>

<p>
  <a href="#about-nestro">About</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#getting-started-windows">Setup</a> ·
  <a href="#api-overview">API</a>
</p>

</div>

---

## About Nestro

Many sample shopping apps stop at static JSON grids or trust prices sent from the browser. **Nestro** takes a more grounded full-stack approach: it pairs a minimal, editorial storefront with an Express + Mongoose backend that validates queries, verifies live inventory, and calculates every order total strictly from database prices stored in MongoDB.

Shoppers can explore products across **four core categories**:

| Department | Focus | Example Subcategories |
| :--- | :--- | :--- |
| **Electronics** | Everyday devices & desk essentials | Smartphones, Laptops, Tablets, Mobile Accessories |
| **Fashion** | Wardrobe staples & accessories | Shirts, Dresses, Footwear, Bags, Watches, Jewellery, Eyewear, Outerwear |
| **Beauty** | Daily care & personal rituals | Makeup, Skincare, Fragrances, Hair Care, Body Care, Nails, Beauty Tools |
| **Home & Living** | Objects for calmer spaces | Furniture, Home Decor, Kitchen & Dining, Lighting, Bedding & Bath |

> **Storefront note:** Checkout in Nestro is a **local mock order flow** — it validates delivery details, checks real database stock, updates inventory, and saves confirmed orders to MongoDB without collecting payment credentials or charging a real card.

---

## Features

Everything listed below is implemented and verified in this repository:

| Capability | What It Does |
| :--- | :--- |
| **Editorial Homepage** | Hero showcase, trust strip, four-category navigation grid, and balanced featured products across categories. |
| **Product Catalogue** | Clean product cards with uncropped `object-fit: contain` framing, subcategory badges, INR formatting, and availability status. |
| **Category & Subcategory Filtering** | Chip-based category switching paired with schema-aligned subcategory filters in human-readable labels. |
| **Search** | Case-insensitive title search from both the sticky header bar and the catalogue filter panel (regex-escaped on the server). |
| **Price Range & Sorting** | Inclusive minimum/maximum INR price filtering and server-side sorting (`Featured`, `Price: low to high`, `Price: high to low`). |
| **Pagination** | Server-side pagination (`12`, `24`, or `48` per page) using `X-Total-Count`, `X-Page`, `X-Page-Size`, and `X-Total-Pages` headers. |
| **Product Detail Pages** | Clickable breadcrumbs, framed product photo, description, live stock dot, Add to Bag, Wishlist toggle, and related items. |
| **Persistent Shopping Cart** | Stored in browser `localStorage`, refreshed against live API stock on load, with stock-clamped quantity controls and item removal. |
| **Wishlist** | One-click heart toggles on cards and detail pages with a dedicated saved-items page persisted in `localStorage`. |
| **Checkout & Validation** | Client and server validation for name, phone, email, address, city, state, and 6-digit Indian PIN code. |
| **Order Confirmation** | Server-side order totals computed strictly from MongoDB prices, atomic stock decrement with rollback on failure, generated `NES-UUID` order IDs, and lookup by order ID. |
| **Responsive Design** | Custom neutral design system (`--paper`, `--cream`, muted sage, charcoal) tuned for desktop, tablet, and mobile viewports with sticky navigation and zero external UI frameworks. |
| **Graceful Image Fallbacks** | In-app Nestro monogram placeholder rendered cleanly if a product image fails to load. |

---

## Tech Stack

<table>
  <tr>
    <th align="left">Layer</th>
    <th align="left">Technologies</th>
  </tr>
  <tr>
    <td><strong>Frontend</strong></td>
    <td>React 18.3, TypeScript 5.6, Vite 6.0, React Router DOM 6.28, Lucide React 0.468, Custom CSS (<code>DM Sans</code>, <code>Manrope</code>, Georgia serif accents)</td>
  </tr>
  <tr>
    <td><strong>Backend</strong></td>
    <td>Node.js (20+), Express 4.21, TypeScript, Mongoose 8.9, <code>cors</code>, <code>dotenv</code></td>
  </tr>
  <tr>
    <td><strong>Database</strong></td>
    <td>MongoDB (local instance or compatible deployment), database name <code>nestro</code> (<code>products</code> and <code>orders</code> collections)</td>
  </tr>
  <tr>
    <td><strong>Testing & Tooling</strong></td>
    <td>Vitest 2.1 (client), Node.js built-in test runner (<code>node --test</code>, server), <code>tsx</code>, <code>concurrently</code>, npm Workspaces</td>
  </tr>
</table>

---

## Architecture

Nestro runs as an npm workspaces monorepo with separate `client` and `server` packages. During local development, Vite serves the React storefront on port `5173` and proxies `/api` requests to Express on port `4000`, which reads and writes the `nestro` database through Mongoose.

```mermaid
flowchart LR
    Browser["Browser<br/>React 18 + Router + localStorage"] -->|"HTTP /api/*"| Vite["Vite Dev Server<br/>localhost:5173"]
    Vite -->|"/api proxy"| API["Express API<br/>localhost:4000"]
    API --> Validation["Query & Order Validation<br/>Server-Side Pricing"]
    Validation --> Mongoose["Mongoose 8.9"]
    Mongoose --> DB[("MongoDB<br/>database: nestro")]
    DB --> Products["products collection"]
    DB --> Orders["orders collection"]
```

**Why this separation matters:**
- **Never trusts client totals:** Even if a request body supplies a tampered `unitPrice` or `total`, `POST /api/orders` ignores it and recomputes line totals and subtotals from MongoDB `Product` records.
- **Stock-safe checkout:** Each item decrements stock using a conditional query (`stock: { $gte: quantity }`). If any item fails, previously decremented items in that request are rolled back and HTTP `409` is returned.
- **Backward-compatible pagination:** `GET /api/products` keeps returning a JSON array; pagination metadata rides in exposed HTTP headers (`X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages`).

---

## Project Structure

```text
Shopease/
├── client/                          # React + TypeScript + Vite storefront
│   ├── index.html                   # App shell and Google Fonts (DM Sans, Manrope)
│   ├── package.json                 # Frontend scripts and dependencies
│   ├── tsconfig.json
│   ├── vite.config.ts               # Vite dev server (:5173) and /api proxy → :4000
│   └── src/
│       ├── main.tsx                 # ReactDOM entry point & BrowserRouter setup
│       ├── App.tsx                  # Routes, Header, Home, Catalogue, Detail, Cart, Wishlist, Checkout, OrderConfirmation
│       ├── store.tsx                # Cart & wishlist React Context, localStorage sync, stock clamping
│       ├── store.test.ts            # Vitest tests for cart subtotal & quantity bounds
│       ├── types.ts                 # API types, SUBCATEGORIES, fetch helpers
│       ├── types.test.ts            # Vitest tests for pagination headers & schema alignment
│       └── styles.css               # Unified neutral design tokens, components & responsive rules
├── server/                          # Express + TypeScript + Mongoose API
│   ├── package.json                 # Backend scripts and dependencies
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts                 # Express server, routes, validation, MongoDB connection
│   │   ├── config.ts                # Loads root .env consistently in dev and compiled modes
│   │   ├── product-discovery.ts     # Strict query parsing, regex escaping, sorting & pagination
│   │   ├── catalogue.ts             # DummyJSON category mapping & initial 40-product selection
│   │   ├── seed.ts                  # Explicit seed script (40 products, 10 per category)
│   │   ├── legacy-subcategory.ts    # Maps original DummyJSON source categories to subcategories
│   │   └── models/
│   │       ├── Product.ts           # Product schema, CATEGORIES, SUBCATEGORIES, source-ID index
│   │       └── Order.ts             # Order schema with product ObjectId refs and line totals
│   └── test/                        # Node.js test runner suites (mocked models, no live DB required)
│       ├── api-validation.test.js
│       ├── catalogue.test.js
│       ├── catalogue-importer.test.js
│       ├── catalogue-quality.test.js
│       ├── product-discovery.test.js
│       └── product-model.test.js
├── .env.example                     # Safe environment variable template
├── .gitignore
├── package.json                     # Workspace root scripts
└── README.md
```

---

## Screenshots

No screenshot image files are committed to this repository yet. Replace the placeholders below with captures from your local running storefront once ready:

| Desktop — Homepage | Desktop — Product Catalogue |
| :---: | :---: |
| *Add screenshot: `docs/screenshots/home-desktop.png`* | *Add screenshot: `docs/screenshots/catalogue-desktop.png`* |

| Product Detail Page | Cart & Checkout |
| :---: | :---: |
| *Add screenshot: `docs/screenshots/product-detail.png`* | *Add screenshot: `docs/screenshots/checkout-flow.png`* |

| Mobile — Storefront & Filters | Order Confirmation |
| :---: | :---: |
| *Add screenshot: `docs/screenshots/mobile-view.png`* | *Add screenshot: `docs/screenshots/order-confirmation.png`* |

---

## Getting Started (Windows)

### Prerequisites

- **Node.js 20+** and **npm**
- **MongoDB** (local MongoDB Community Server running on `127.0.0.1:27017`, or your own MongoDB deployment)
- Outbound internet access only when running `npm run seed` to fetch initial sample records

### 1. Clone the repository

```powershell
git clone https://github.com/Anusha190407/Shopease.git
cd Shopease
```

### 2. Install workspace dependencies

```powershell
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` in the project root:

```powershell
Copy-Item .env.example .env
```

Open `.env` and fill in your values. The template uses these exact variables:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/nestro
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
```

> **Security note:** `.env` is ignored by Git. Never commit real connection strings, usernames, passwords, or API keys.

### 4. Start MongoDB

If using local MongoDB on Windows, ensure the `MongoDB` service is running:

```powershell
Get-Service MongoDB
# If stopped:
Start-Service MongoDB
```

### 5. Seed the catalogue *(optional — only if your database is empty)*

```powershell
npm run seed
```

This fetches sample records from DummyJSON and inserts/updates **40 products** (10 per Nestro category) in the `nestro` database with locally generated INR demo prices and stock counts.

### 6. Run frontend and backend together

```powershell
npm run dev
```

Or run them in separate terminals:

```powershell
npm run dev -w server
npm run dev -w client
```

### 7. Open Nestro

- **Storefront:** <http://localhost:5173>
- **API Health Check:** <http://localhost:4000/api/health>

---

## Available Scripts

| Command | Scope | Description |
| :--- | :--- | :--- |
| `npm run dev` | Root | Starts Express API (`:4000`) and Vite frontend (`:5173`) together via `concurrently`. |
| `npm run build` | Client | Type-checks (`tsc -b`) and creates the Vite production bundle in `client/dist/`. |
| `npm run build -w server` | Server | Compiles TypeScript server code to `server/dist/`. |
| `npm run start -w server` | Server | Runs the compiled Express API (`node dist/index.js`). |
| `npm test` | All | Runs client Vitest suite, builds the server, and runs Node.js server tests. |
| `npm run seed` | Server | Seeds the initial 40-product catalogue from DummyJSON into MongoDB. |

---

## API Overview

All endpoints live under `/api` and return JSON.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns `{ status: "ok", database: boolean }` indicating API and Mongoose connection state. |
| `GET` | `/api/products` | Lists products across the four Nestro categories. Supports combinable filters below. |
| `GET` | `/api/products/:id` | Fetches a single product by MongoDB `_id` or numeric `dummyId`, plus up to 4 related products from the same category. |
| `POST` | `/api/orders` | Validates delivery fields and items, checks & decrements stock, computes totals from DB prices, and creates a `NES-<UUID>` order. |
| `GET` | `/api/orders/:orderId` | Retrieves a previously confirmed order by its generated `orderId`. |

### `GET /api/products` Query Parameters

| Parameter | Example | Notes |
| :--- | :--- | :--- |
| `category` | `Electronics` | One of `Electronics`, `Fashion`, `Beauty`, `Home & Living`. |
| `subcategory` | `laptops` | Must belong to the selected category when both are supplied; returns `400` otherwise. |
| `search` | `blender` | Case-insensitive, regex-escaped match on product title (max 120 chars). |
| `minPrice` / `maxPrice` | `1000` / `5000` | Inclusive INR selling-price bounds (`minPrice <= maxPrice`). |
| `sort` | `price-asc` | Supports `price-asc` or `price-desc`. |
| `page` / `limit` | `1` / `12` | Optional pagination (`limit` capped at `100`). Returns array body + pagination headers (`X-Total-Count`, `X-Page`, `X-Page-Size`, `X-Total-Pages`). |

---

## Testing

```powershell
npm test
```

- **Frontend (`client/src/*.test.ts`):** Vitest tests covering cart subtotal calculation, stock-aware quantity clamping, pagination header parsing, and client/backend `SUBCATEGORIES` alignment.
- **Backend (`server/test/*.test.js`):** Node.js built-in test runner covering health state, order input validation, server-side pricing against tampered request payloads, insufficient stock rejection, order lookup, product discovery query parsing/validation, schema constraints, and catalogue helpers. Server tests mock Mongoose model methods so they run cleanly without a live database.

---

## Future Enhancements *(Planned — Not Yet Implemented)*

- **User authentication & accounts** — Sign-up/login with server-side cart, wishlist, and order history persistence.
- **Real payment gateway integration** — Secure checkout provider (e.g., Razorpay/Stripe) with webhook verification.
- **Admin dashboard** — Product, inventory, category, and order management UI with role-based access.
- **Order tracking & status updates** — Delivery timeline milestones beyond initial `Confirmed` status.
- **Enhanced discovery** — Faceted filter counts, product condition metadata, and multi-image gallery views.

---

## What This Project Demonstrates

- Structuring a clean **React + TypeScript + Express + MongoDB** monorepo with npm workspaces.
- Building **REST APIs with strict input validation**, regex escaping, explicit error statuses (`400`, `404`, `409`), and CORS header exposure for pagination.
- Designing **trust-boundary-safe e-commerce checkout**: server-side price calculation, conditional stock updates, and compensating rollbacks.
- Crafting a **responsive, cohesive CSS design system** using custom properties, sticky navigation, fluid grids, and accessible focus states without heavy UI libraries.
- Maintaining confidence through **automated unit & API tests** across both frontend and backend.

---

## Author & Acknowledgements

- **Author:** [Anusha190407](https://github.com/Anusha190407)
- **Repository:** [github.com/Anusha190407/Shopease](https://github.com/Anusha190407/Shopease)
- **Acknowledgements:** Sample catalogue metadata and product photography used during initial seeding are sourced from [DummyJSON](https://dummyjson.com). Icons provided by [Lucide](https://lucide.dev).
