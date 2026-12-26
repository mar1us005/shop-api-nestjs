# Shop API: an online shop in NestJS and TypeScript, with PostgreSQL and a React interface

**English** · [Română](README.ro.md)

An API for an online shop (catalog, cart, orders) and a React interface that uses it. The focus is on what matters in
production: orders in transactions, stock that can't go negative even with simultaneous orders, no duplicate orders on
retries, migrations, indexes and tests on a real PostgreSQL database.

**Stack:** NestJS 11 · TypeScript · TypeORM · PostgreSQL 16 · React 19 + Vite · Jest + Supertest · Vitest · Swagger · Docker Compose · GitHub Actions

## What it does

| method | path | what it does |
|---|---|---|
| `GET` | `/api/products` | catalog: name search, category, price range, in stock only, sorting, pagination |
| `GET` | `/api/products/:id` | one product |
| `POST` / `PATCH` | `/api/products` | adds or changes products (administrator API key) |
| `POST` | `/api/cart/quote` | checks the cart: the price the customer saw, stock, total |
| `POST` | `/api/orders` | places the order; the `Idempotency-Key` header prevents duplicates |
| `GET` | `/api/orders` | orders, filtered by status (administrator) |
| `PATCH` | `/api/orders/:id/status` | changes the status by the rules; cancelling returns the stock (administrator) |
| `GET` | `/api/health` | the state of the service and the database |
| `GET` | `/docs` | Swagger documentation |

## How it is built

- **An order is a single transaction:** the product rows are locked (`SELECT ... FOR UPDATE`, always in id order, so two
  orders can't deadlock), price and stock are checked, stock is reduced and the order is saved. If one product is out of
  stock, nothing is written.
- **Tested with simultaneous orders:** 6 orders sent at the same time for the last 3 items: exactly 3 succeed, 3 get a
  409, and stock ends at 0, not below.
- **No duplicate orders:** the same `Idempotency-Key` returns the same order (double click, unstable network), even when
  two identical requests arrive at the same moment.
- **The price the customer saw** is sent with the order; if it changed in the meantime, the API answers 409 with the code
  `price_changed` and the interface asks the customer to refresh the cart.
- **Statuses with rules:** new → confirmed → shipped → delivered; cancelling is allowed only before shipping.
- **The database defends itself:** `CHECK` constraints (stock ≥ 0, price > 0), foreign keys, unique SKU.
- **Indexes for the real queries:** `(active, category, price_bani)` for the catalog and a trigram index (`pg_trgm`) for
  searching by part of a name.
- **Strict validation:** unknown fields are rejected, types are checked (`class-validator`), and search treats `%` and
  `_` as text, not as SQL patterns.
- **Prices in bani (integer cents),** so totals have no rounding errors; name and price are copied into the order, so a
  later catalog change doesn't rewrite old orders.

## The React interface (`web/`)

A catalog with search, filters and pagination, a cart (quantity can't exceed stock) and an order form. The API client is
typed, and server errors (price changed, out of stock) reach the user as clear messages. Each attempt to place an order
has its own `Idempotency-Key`. In production the interface is served by the same NestJS process.

## Running it

```bash
docker compose up --build                         # API + PostgreSQL on http://localhost:3000
docker compose exec api node dist/seed.js         # the demo catalog
```

Locally, without Docker: `npm ci && npm run build`, `DATABASE_URL=postgres://... npm start`; the interface: `cd web && npm ci && npm run dev`.

## Tests

```bash
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/shop_test npm test   # API: 23 tests
cd web && npm test                                                                  # interface: 4 tests
```

- **Unit:** price and stock rules, status transitions.
- **End to end on real PostgreSQL,** with the real migration: catalog and filters, validation, administrator rights,
  cart, order (stock, price copy, nothing written on error), the idempotency key, simultaneous orders, statuses and
  cancelling.
- **In CI:** lint (ESLint + `tsc`), the tests above on a PostgreSQL started by GitHub Actions, the interface build, and a
  Docker Compose test that starts everything, loads the catalog and places a real order.

## Structure

```text
src/
  products/      catalog: entity, validated DTOs, service, controller
  cart/          price rules (a pure function) and the cart check
  orders/        orders: transaction, idempotency, statuses
  common/        administrator key, mapping errors to HTTP codes
  migrations/    database schema: tables, constraints, indexes
  setup.ts       validation, /api prefix, Swagger (shared by the application and tests)
test/            end-to-end tests
web/             the React + TypeScript interface
```

---

Author: **Marius Dicusara** · MIT License
