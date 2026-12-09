/**
 * The pricing rules shared by the cart quote and by order creation, as a pure function (easy to test):
 * every product must exist and be active, the price the client saw must still be the current one,
 * the quantity must be in stock, and a product may appear only once.
 */
export interface LineRequest {
  productId: number;
  quantity: number;
  unitPriceBani?: number;
}

export interface PricedProduct {
  id: number;
  name: string;
  priceBani: number;
  stock: number;
  active: boolean;
}

export interface PricedLine {
  productId: number;
  name: string;
  quantity: number;
  unitPriceBani: number;
  lineTotalBani: number;
}

export class PricingError extends Error {
  constructor(
    readonly kind: 'unknown' | 'duplicate' | 'price_changed' | 'out_of_stock',
    message: string,
    readonly productId?: number,
  ) {
    super(message);
  }
}

export function priceLines(requested: LineRequest[], products: Map<number, PricedProduct>) {
  const seen = new Set<number>();
  const lines: PricedLine[] = requested.map((line) => {
    const product = products.get(line.productId);
    if (!product || !product.active) throw new PricingError('unknown', `Produsul ${line.productId} nu există.`, line.productId);
    if (seen.has(product.id)) throw new PricingError('duplicate', `Produsul ${product.id} apare de două ori.`, product.id);
    seen.add(product.id);
    if (line.unitPriceBani !== undefined && line.unitPriceBani !== product.priceBani) {
      throw new PricingError('price_changed', `Prețul pentru ${product.name} s-a schimbat.`, product.id);
    }
    if (line.quantity > product.stock) {
      throw new PricingError('out_of_stock', `În stoc sunt doar ${product.stock} buc. de ${product.name}.`, product.id);
    }
    return {
      productId: product.id,
      name: product.name,
      quantity: line.quantity,
      unitPriceBani: product.priceBani,
      lineTotalBani: product.priceBani * line.quantity,
    };
  });
  const totalBani = lines.reduce((sum, line) => sum + line.lineTotalBani, 0);
  if (!Number.isSafeInteger(totalBani)) throw new PricingError('unknown', 'Total invalid.');
  return { lines, totalBani };
}
