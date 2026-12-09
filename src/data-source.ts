import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from './config';
import { Init1765300000000 } from './migrations/1765300000000-Init';
import { Order, OrderItem } from './orders/order.entity';
import { Product } from './products/product.entity';

/** One definition for the app, the seed script and the tests. Schema changes only through migrations. */
export const dataSourceOptions = (url = config.databaseUrl): DataSourceOptions => ({
  type: 'postgres',
  url,
  entities: [Product, Order, OrderItem],
  migrations: [Init1765300000000],
  migrationsRun: true,
  synchronize: false,
  logging: process.env.NODE_ENV === 'test' ? false : ['error'],
});

export default new DataSource(dataSourceOptions());
