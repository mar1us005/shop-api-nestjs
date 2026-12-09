import {
  Check, Column, CreateDateColumn, Entity, Index, ManyToOne, OneToMany, PrimaryGeneratedColumn, JoinColumn,
} from 'typeorm';

export const ORDER_STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

@Entity('orders')
@Index('orders_status_created', ['status', 'createdAt'])
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'customer_name', length: 120 })
  customerName: string;

  @Column({ length: 20 })
  phone: string;

  @Column({ length: 300 })
  delivery: string;

  @Column({ name: 'total_bani', type: 'integer' })
  totalBani: number;

  @Column({ type: 'varchar', length: 20, default: 'new' })
  status: OrderStatus;

  /** The client's Idempotency-Key: the same key always returns the same order, never a second one. */
  @Column({ name: 'idempotency_key', type: 'varchar', length: 80, unique: true, nullable: true })
  idempotencyKey: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: ['insert'], eager: true })
  items: OrderItem[];
}

@Entity('order_items')
@Check('"quantity" > 0')
export class OrderItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @Column({ name: 'product_id', type: 'integer' })
  productId: number;

  /** Name and price are copied at order time: later catalog changes do not rewrite past orders. */
  @Column({ length: 200 })
  name: string;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ name: 'unit_price_bani', type: 'integer' })
  unitPriceBani: number;
}
