import { MigrationInterface, QueryRunner } from 'typeorm';

/** Schema with constraints in the database itself (stock never negative, prices positive) and the indexes the API uses. */
export class Init1765300000000 implements MigrationInterface {
  name = 'Init1765300000000';

  public async up(db: QueryRunner): Promise<void> {
    await db.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
    await db.query(`
      CREATE TABLE products (
        id SERIAL PRIMARY KEY,
        sku VARCHAR(40) NOT NULL UNIQUE,
        name VARCHAR(200) NOT NULL,
        category VARCHAR(60) NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        price_bani INTEGER NOT NULL CHECK (price_bani > 0),
        stock INTEGER NOT NULL CHECK (stock >= 0),
        active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
    // catalog listing: filter by active + category, sort by price
    await db.query(`CREATE INDEX products_active_category_price ON products (active, category, price_bani)`);
    // search by part of the name ("ryzen", "monitor 27") without a full table scan
    await db.query(`CREATE INDEX products_name_trgm ON products USING gin (name gin_trgm_ops)`);
    await db.query(`
      CREATE TABLE orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_name VARCHAR(120) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        delivery VARCHAR(300) NOT NULL,
        total_bani INTEGER NOT NULL CHECK (total_bani > 0),
        status VARCHAR(20) NOT NULL DEFAULT 'new'
          CHECK (status IN ('new', 'confirmed', 'shipped', 'delivered', 'cancelled')),
        idempotency_key VARCHAR(80) UNIQUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
    await db.query(`CREATE INDEX orders_status_created ON orders (status, created_at)`);
    await db.query(`
      CREATE TABLE order_items (
        id SERIAL PRIMARY KEY,
        order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
        product_id INTEGER NOT NULL REFERENCES products (id),
        name VARCHAR(200) NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        unit_price_bani INTEGER NOT NULL
      )`);
    await db.query(`CREATE INDEX order_items_order ON order_items (order_id)`);
  }

  public async down(db: QueryRunner): Promise<void> {
    await db.query(`DROP TABLE order_items`);
    await db.query(`DROP TABLE orders`);
    await db.query(`DROP TABLE products`);
  }
}
