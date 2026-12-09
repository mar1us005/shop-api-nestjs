import { describe, expect, it } from 'vitest';
import type { Product } from './api';
import { add, lei, setQuantity, toOrderItems, total } from './cart';

const laptop: Product = { id: 1, sku: 'L', name: 'Laptop', category: 'laptop', priceBani: 1795000, stock: 2 };
const ram: Product = { id: 2, sku: 'R', name: 'RAM', category: 'componente', priceBani: 98000, stock: 0 };

describe('cart', () => {
  it('adds, counts and totals', () => {
    const cart = add(add([], laptop), laptop);
    expect(cart).toEqual([{ product: laptop, quantity: 2 }]);
    expect(total(cart)).toBe(3590000);
  });

  it('never goes above the stock and drops lines at zero', () => {
    expect(add(add(add([], laptop), laptop), laptop)[0].quantity).toBe(2);
    expect(setQuantity(add([], laptop), 1, 0)).toEqual([]);
    expect(add([], ram)).toEqual([]);
  });

  it('sends the seen price to the API', () => {
    expect(toOrderItems(add([], laptop))).toEqual([{ productId: 1, quantity: 1, unitPriceBani: 1795000 }]);
  });

  it('formats lei', () => {
    expect(lei(1795000).replace(/\s/g, '')).toBe('17.950lei');
  });
});
