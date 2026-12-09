import 'reflect-metadata';
import dataSource from './data-source';
import { Product } from './products/product.entity';

/** Demo catalog. Safe to run again: existing SKUs are left as they are. */
export const DEMO_PRODUCTS = [
  { sku: 'LAP-15-I5', name: 'Laptop 15.6 Intel Core i5 16 GB', category: 'laptop', priceBani: 1240000, stock: 9 },
  { sku: 'LAP-14-R7', name: 'Laptop 14 AMD Ryzen 7 32 GB', category: 'laptop', priceBani: 1795000, stock: 3 },
  { sku: 'MON-24-IPS', name: 'Monitor 24 inch IPS Full HD', category: 'monitor', priceBani: 215000, stock: 14 },
  { sku: 'MON-27-QHD', name: 'Monitor 27 inch QHD', category: 'monitor', priceBani: 389000, stock: 6 },
  { sku: 'MOU-WL-01', name: 'Mouse fără fir', category: 'periferice', priceBani: 18900, stock: 58 },
  { sku: 'KBD-USB-RO', name: 'Tastatură USB cu layout român', category: 'periferice', priceBani: 24500, stock: 31 },
  { sku: 'SSD-1TB-NV', name: 'SSD NVMe 1 TB', category: 'componente', priceBani: 129000, stock: 22 },
  { sku: 'RAM-16-D5', name: 'Memorie RAM 16 GB DDR5', category: 'componente', priceBani: 98000, stock: 0 },
];

export async function seed(): Promise<void> {
  await dataSource.initialize();
  await dataSource.createQueryBuilder().insert().into(Product).values(DEMO_PRODUCTS).orIgnore().execute();
  await dataSource.destroy();
}

if (require.main === module) {
  seed().then(() => console.log('Catalog demonstrativ încărcat.'));
}
