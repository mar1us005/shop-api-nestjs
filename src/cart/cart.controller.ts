import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { toHttp } from '../common/pricing-errors';
import { Product } from '../products/product.entity';
import { QuoteDto } from './cart.dto';
import { priceLines } from './pricing';

@ApiTags('coș')
@Controller('cart')
export class CartController {
  constructor(@InjectRepository(Product) private readonly products: Repository<Product>) {}

  /** Checks a cart against the current catalog before checkout: prices, stock and the total. */
  @Post('quote')
  @HttpCode(200)
  async quote(@Body() dto: QuoteDto) {
    const found = await this.products.findBy({ id: In(dto.items.map((line) => line.productId)) });
    try {
      return priceLines(dto.items, new Map(found.map((p) => [p.id, p])));
    } catch (error) {
      throw toHttp(error);
    }
  }
}
