import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateProductDto, ListProductsQuery, UpdateProductDto } from './product.dto';
import { Product } from './product.entity';

const ORDER_BY = {
  price_asc: ['p.priceBani', 'ASC'],
  price_desc: ['p.priceBani', 'DESC'],
  name: ['p.name', 'ASC'],
  newest: ['p.createdAt', 'DESC'],
} as const;

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private readonly products: Repository<Product>) {}

  /** Catalog page: only active products, filters as SQL parameters (never string-built), stable order for paging. */
  async list(query: ListProductsQuery) {
    const q = this.products.createQueryBuilder('p').where('p.active = true');
    if (query.search) q.andWhere('p.name ILIKE :search', { search: `%${query.search.replace(/[%_\\]/g, '\\$&')}%` });
    if (query.category) q.andWhere('p.category = :category', { category: query.category });
    if (query.minPrice !== undefined) q.andWhere('p.priceBani >= :min', { min: query.minPrice });
    if (query.maxPrice !== undefined) q.andWhere('p.priceBani <= :max', { max: query.maxPrice });
    if (query.inStock) q.andWhere('p.stock > 0');
    const [column, direction] = ORDER_BY[query.sort ?? 'name'];
    q.orderBy(column, direction).addOrderBy('p.id', 'ASC').skip((query.page - 1) * query.limit).take(query.limit);
    const [items, total] = await q.getManyAndCount();
    return { items, total, page: query.page, limit: query.limit, pages: Math.ceil(total / query.limit) };
  }

  async get(id: number): Promise<Product> {
    const product = await this.products.findOneBy({ id });
    if (!product) throw new NotFoundException('Produsul nu există.');
    return product;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    return this.saveUnique(this.products.create(dto));
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.get(id);
    return this.saveUnique(this.products.merge(product, dto));
  }

  private async saveUnique(product: Product): Promise<Product> {
    try {
      return await this.products.save(product);
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string })?.code === '23505') {
        throw new ConflictException('Există deja un produs cu acest SKU.');
      }
      throw error;
    }
  }
}
