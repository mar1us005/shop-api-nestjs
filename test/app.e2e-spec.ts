/**
 * End-to-end tests: the real Nest app, configured as in production, on a real PostgreSQL database (TEST_DATABASE_URL),
 * with the real migration. Every test starts from the demo catalog.
 */
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/shop_test';
process.env.ADMIN_API_KEY = 'test-admin-key';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { Product } from '../src/products/product.entity';
import { DEMO_PRODUCTS } from '../src/seed';
import { configure } from '../src/setup';

const ADMIN = { 'X-API-Key': 'test-admin-key' };
let app: INestApplication;
let db: DataSource;
let ids: Record<string, number>;

const http = () => request(app.getHttpServer());
const stockOf = async (sku: string) => (await db.getRepository(Product).findOneByOrFail({ sku })).stock;
const order = (items: object[], extra: object = {}) => ({
  customerName: 'Ion Popescu', phone: '069123456', delivery: 'Chișinău, str. Test 1', items, ...extra,
});

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = configure(module.createNestApplication());
  await app.init();
  db = app.get(DataSource);
});

beforeEach(async () => {
  await db.query('TRUNCATE order_items, orders, products RESTART IDENTITY CASCADE');
  await db.getRepository(Product).insert(DEMO_PRODUCTS);
  ids = Object.fromEntries((await db.getRepository(Product).find()).map((p) => [p.sku, p.id]));
});

afterAll(async () => {
  await app.close();
});

describe('catalog', () => {
  it('lists active products with paging and a stable order', async () => {
    const page = await http().get('/api/products?limit=3&page=2&sort=price_asc').expect(200);
    expect(page.body).toMatchObject({ total: 8, page: 2, limit: 3, pages: 3 });
    expect(page.body.items.map((p: Product) => p.priceBani)).toEqual([129000, 215000, 389000]);
    expect(page.headers['cache-control']).toBe('public, max-age=30');
  });

  it('filters by search, category, price and stock', async () => {
    const search = await http().get('/api/products?search=ryzen').expect(200);
    expect(search.body.items.map((p: Product) => p.sku)).toEqual(['LAP-14-R7']);
    const filtered = await http().get('/api/products?category=componente&inStock=true&maxPrice=200000').expect(200);
    expect(filtered.body.items.map((p: Product) => p.sku)).toEqual(['SSD-1TB-NV']);
  });

  it('treats % and _ in the search as plain characters', async () => {
    expect((await http().get('/api/products?search=%25%25').expect(200)).body.total).toBe(0);
  });

  it('refuses invalid or unknown query parameters', async () => {
    await http().get('/api/products?limit=1000').expect(400);
    await http().get('/api/products?sort=random').expect(400);
    await http().get('/api/products?hack=1').expect(400);
    await http().get('/api/products/abc').expect(400);
    await http().get('/api/products/999').expect(404);
  });

  it('lets only the admin add or change products, with unique SKUs', async () => {
    const product = { sku: 'CAB-HDMI-2', name: 'Cablu HDMI 2 m', category: 'cabluri', priceBani: 9500, stock: 100 };
    await http().post('/api/products').send(product).expect(401);
    await http().post('/api/products').set({ 'X-API-Key': 'gresit-gresit-gr' }).send(product).expect(401);
    const created = await http().post('/api/products').set(ADMIN).send(product).expect(201);
    await http().post('/api/products').set(ADMIN).send(product).expect(409);
    await http().post('/api/products').set(ADMIN).send({ ...product, sku: 'X1', priceBani: -5 }).expect(400);
    const updated = await http().patch(`/api/products/${created.body.id}`).set(ADMIN).send({ stock: 7 }).expect(200);
    expect(updated.body.stock).toBe(7);
  });
});

describe('cart quote', () => {
  it('prices the cart from the database', async () => {
    const quote = await http().post('/api/cart/quote')
      .send({ items: [{ productId: ids['LAP-14-R7'], quantity: 1, unitPriceBani: 1795000 }, { productId: ids['MOU-WL-01'], quantity: 2 }] })
      .expect(200);
    expect(quote.body.totalBani).toBe(1795000 + 2 * 18900);
  });

  it('answers 409 when the price changed or the stock is not enough, 404 for unknown products', async () => {
    const changed = await http().post('/api/cart/quote').send({ items: [{ productId: ids['LAP-14-R7'], quantity: 1, unitPriceBani: 1 }] });
    expect(changed.status).toBe(409);
    expect(changed.body).toMatchObject({ code: 'price_changed', productId: ids['LAP-14-R7'] });
    const stock = await http().post('/api/cart/quote').send({ items: [{ productId: ids['RAM-16-D5'], quantity: 1 }] });
    expect(stock.status).toBe(409);
    expect(stock.body.code).toBe('out_of_stock');
    await http().post('/api/cart/quote').send({ items: [{ productId: 999, quantity: 1 }] }).expect(404);
    await http().post('/api/cart/quote').send({ items: [] }).expect(400);
  });
});

describe('orders', () => {
  it('creates the order, decreases the stock and keeps a price snapshot', async () => {
    const created = await http().post('/api/orders')
      .send(order([{ productId: ids['LAP-14-R7'], quantity: 2, unitPriceBani: 1795000 }])).expect(201);
    expect(created.body).toMatchObject({ status: 'new', totalBani: 3590000 });
    expect(created.body.items[0]).toMatchObject({ name: 'Laptop 14 AMD Ryzen 7 32 GB', quantity: 2, unitPriceBani: 1795000 });
    expect(await stockOf('LAP-14-R7')).toBe(1);
    await db.getRepository(Product).update({ sku: 'LAP-14-R7' }, { priceBani: 1 });
    const saved = await http().get(`/api/orders/${created.body.id}`).set(ADMIN).expect(200);
    expect(saved.body.items[0].unitPriceBani).toBe(1795000);
  });

  it('writes nothing when one line fails', async () => {
    await http().post('/api/orders')
      .send(order([{ productId: ids['MOU-WL-01'], quantity: 1 }, { productId: ids['LAP-14-R7'], quantity: 99 }])).expect(409);
    expect(await stockOf('MOU-WL-01')).toBe(58);
    expect(await db.getRepository('orders').count()).toBe(0);
  });

  it('validates the customer data', async () => {
    await http().post('/api/orders').send(order([{ productId: ids['MOU-WL-01'], quantity: 1 }], { phone: '123' })).expect(400);
    await http().post('/api/orders').send(order([{ productId: ids['MOU-WL-01'], quantity: 0 }])).expect(400);
  });

  it('returns the same order for the same Idempotency-Key', async () => {
    const body = order([{ productId: ids['MOU-WL-01'], quantity: 1 }]);
    const first = await http().post('/api/orders').set('Idempotency-Key', 'abc-123').send(body).expect(201);
    const again = await http().post('/api/orders').set('Idempotency-Key', 'abc-123').send(body).expect(200);
    expect(again.body.id).toBe(first.body.id);
    expect(again.headers['idempotent-replayed']).toBe('true');
    expect(await stockOf('MOU-WL-01')).toBe(57);
  });

  it('never sells more than the stock, even with simultaneous orders', async () => {
    const attempts = await Promise.all(Array.from({ length: 6 }, () =>
      http().post('/api/orders').send(order([{ productId: ids['LAP-14-R7'], quantity: 1 }]))));
    expect(attempts.filter((r) => r.status === 201)).toHaveLength(3);
    expect(attempts.filter((r) => r.status === 409)).toHaveLength(3);
    expect(await stockOf('LAP-14-R7')).toBe(0);
  });

  it('follows the status rules and returns the stock on cancel', async () => {
    const created = await http().post('/api/orders').send(order([{ productId: ids['MON-27-QHD'], quantity: 2 }])).expect(201);
    const id = created.body.id;
    expect(await stockOf('MON-27-QHD')).toBe(4);
    await http().patch(`/api/orders/${id}/status`).send({ status: 'confirmed' }).expect(401);
    await http().patch(`/api/orders/${id}/status`).set(ADMIN).send({ status: 'delivered' }).expect(409);
    await http().patch(`/api/orders/${id}/status`).set(ADMIN).send({ status: 'confirmed' }).expect(200);
    await http().patch(`/api/orders/${id}/status`).set(ADMIN).send({ status: 'cancelled' }).expect(200);
    expect(await stockOf('MON-27-QHD')).toBe(6);
    await http().patch(`/api/orders/${id}/status`).set(ADMIN).send({ status: 'confirmed' }).expect(409);
    const list = await http().get('/api/orders?status=cancelled').set(ADMIN).expect(200);
    expect(list.body.map((o: { id: string }) => o.id)).toEqual([id]);
  });
});

describe('system', () => {
  it('reports health with the database and serves the API docs', async () => {
    expect((await http().get('/api/health').expect(200)).body).toEqual({ status: 'ok', database: 'ok' });
    await http().get('/docs').expect(200);
  });
});
