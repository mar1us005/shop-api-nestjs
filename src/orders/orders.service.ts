import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, QueryFailedError } from 'typeorm';
import { priceLines } from '../cart/pricing';
import { toHttp } from '../common/pricing-errors';
import { Product } from '../products/product.entity';
import { CreateOrderDto } from './order.dto';
import { Order, OrderItem, OrderStatus } from './order.entity';
import { canMove } from './status';

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class OrdersService {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  /**
   * Places an order in one transaction. The product rows are locked (SELECT ... FOR UPDATE, always in id order, so two
   * orders can never deadlock), checked, and their stock decreased; if anything fails, nothing is written.
   * With an Idempotency-Key, a repeated request (double click, network retry) returns the first order.
   */
  async create(dto: CreateOrderDto, idempotencyKey?: string): Promise<{ order: Order; replayed: boolean }> {
    if (idempotencyKey) {
      const existing = await this.db.getRepository(Order).findOneBy({ idempotencyKey });
      if (existing) return { order: existing, replayed: true };
    }
    try {
      const order = await this.db.transaction(async (tx) => {
        const ids = [...new Set(dto.items.map((line) => line.productId))].sort((a, b) => a - b);
        const locked = await tx.getRepository(Product).createQueryBuilder('p')
          .setLock('pessimistic_write').where({ id: In(ids) }).orderBy('p.id', 'ASC').getMany();
        const { lines, totalBani } = priceLines(dto.items, new Map(locked.map((p) => [p.id, p])));
        for (const line of lines) {
          await tx.decrement(Product, { id: line.productId }, 'stock', line.quantity);
        }
        const order = tx.create(Order, {
          customerName: dto.customerName.trim(), phone: dto.phone, delivery: dto.delivery.trim(), totalBani,
          idempotencyKey: idempotencyKey ?? null,
          items: lines.map((line) => tx.create(OrderItem, {
            productId: line.productId, name: line.name, quantity: line.quantity, unitPriceBani: line.unitPriceBani,
          })),
        });
        return tx.save(order);
      });
      return { order: await this.get(order.id), replayed: false };
    } catch (error) {
      if (idempotencyKey && this.isUnique(error)) {
        // two requests with the same key at the same moment: the other one won, return its order
        const existing = await this.db.getRepository(Order).findOneBy({ idempotencyKey });
        if (existing) return { order: existing, replayed: true };
      }
      throw toHttp(error);
    }
  }

  async get(id: string): Promise<Order> {
    const order = await this.db.getRepository(Order).findOneBy({ id });
    if (!order) throw new NotFoundException('Comanda nu există.');
    return order;
  }

  async list(status?: OrderStatus, limit = 50): Promise<Order[]> {
    return this.db.getRepository(Order).find({ where: status ? { status } : {}, order: { createdAt: 'DESC' }, take: limit });
  }

  /** Changes the status if the transition is allowed; cancelling puts the products back in stock, in the same transaction. */
  async setStatus(id: string, status: OrderStatus): Promise<Order> {
    await this.db.transaction(async (tx: EntityManager) => {
      const order = await tx.getRepository(Order).createQueryBuilder('o')
        .setLock('pessimistic_write').where('o.id = :id', { id }).getOne();
      if (!order) throw new NotFoundException('Comanda nu există.');
      if (!canMove(order.status, status)) {
        throw new ConflictException(`Comanda nu poate trece din „${order.status}” în „${status}”.`);
      }
      if (status === 'cancelled') {
        const items = await tx.getRepository(OrderItem).find({ where: { order: { id } } });
        for (const item of items.sort((a, b) => a.productId - b.productId)) {
          await tx.increment(Product, { id: item.productId }, 'stock', item.quantity);
        }
      }
      await tx.update(Order, { id }, { status });
    });
    return this.get(id);
  }

  private isUnique(error: unknown): boolean {
    return error instanceof QueryFailedError && (error.driverError as { code?: string })?.code === UNIQUE_VIOLATION;
  }
}
