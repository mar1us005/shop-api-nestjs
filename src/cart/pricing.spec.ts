import { PricedProduct, PricingError, priceLines } from './pricing';

const catalog = new Map<number, PricedProduct>([
  [1, { id: 1, name: 'Laptop', priceBani: 1240000, stock: 2, active: true }],
  [2, { id: 2, name: 'Mouse', priceBani: 18900, stock: 50, active: true }],
  [3, { id: 3, name: 'Vechi', priceBani: 100, stock: 5, active: false }],
]);

const kind = (fn: () => unknown) => {
  try {
    fn();
  } catch (error) {
    return (error as PricingError).kind;
  }
  return 'ok';
};

describe('priceLines', () => {
  it('computes line totals and the total in bani', () => {
    const result = priceLines([{ productId: 1, quantity: 1 }, { productId: 2, quantity: 3, unitPriceBani: 18900 }], catalog);
    expect(result.totalBani).toBe(1240000 + 3 * 18900);
    expect(result.lines[1]).toEqual({ productId: 2, name: 'Mouse', quantity: 3, unitPriceBani: 18900, lineTotalBani: 56700 });
  });

  it.each([
    ['unknown product', [{ productId: 99, quantity: 1 }], 'unknown'],
    ['inactive product', [{ productId: 3, quantity: 1 }], 'unknown'],
    ['same product twice', [{ productId: 2, quantity: 1 }, { productId: 2, quantity: 1 }], 'duplicate'],
    ['price changed since the client saw it', [{ productId: 1, quantity: 1, unitPriceBani: 1 }], 'price_changed'],
    ['more than in stock', [{ productId: 1, quantity: 3 }], 'out_of_stock'],
  ])('refuses: %s', (_name, lines, expected) => {
    expect(kind(() => priceLines(lines, catalog))).toBe(expected);
  });

  it('accepts exactly the stock', () => {
    expect(priceLines([{ productId: 1, quantity: 2 }], catalog).totalBani).toBe(2480000);
  });
});
