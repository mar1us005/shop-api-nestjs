import { Check, Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** Prices are kept in bani (1/100 lei) as integers, so totals never suffer from floating point errors. */
@Entity('products')
@Check('"stock" >= 0')
@Check('"price_bani" > 0')
@Index('products_active_category_price', ['active', 'category', 'priceBani'])
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 40 })
  sku: string;

  @Column({ length: 200 })
  name: string;

  @Column({ length: 60 })
  category: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ name: 'price_bani', type: 'integer' })
  priceBani: number;

  @Column({ type: 'integer' })
  stock: number;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
