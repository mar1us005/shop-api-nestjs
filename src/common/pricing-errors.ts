import { BadRequestException, ConflictException, HttpException, NotFoundException } from '@nestjs/common';
import { PricingError } from '../cart/pricing';

/** Maps pricing problems to HTTP: unknown product 404, duplicate line 400, changed price or no stock 409. */
export function toHttp(error: unknown): unknown {
  if (!(error instanceof PricingError)) return error;
  const body = { message: error.message, code: error.kind, productId: error.productId };
  const map: Record<PricingError['kind'], new (body: object) => HttpException> = {
    unknown: NotFoundException,
    duplicate: BadRequestException,
    price_changed: ConflictException,
    out_of_stock: ConflictException,
  };
  return new map[error.kind](body);
}
