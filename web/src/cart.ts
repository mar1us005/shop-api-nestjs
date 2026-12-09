import type { Product } from './api';

/** The cart as plain functions over an immutable list, so the UI can't get into an inconsistent state. */
export interface CartLine {
  product: Product;
  quantity: number;
}

export function add(cart: CartLine[], product: Product): CartLine[] {
  const line = cart.find((l) => l.product.id === product.id);
  if (!line) return product.stock > 0 ? [...cart, { product, quantity: 1 }] : cart;
  return setQuantity(cart, product.id, line.quantity + 1);
}

export function setQuantity(cart: CartLine[], productId: number, quantity: number): CartLine[] {
  return cart
    .map((l) => (l.product.id === productId ? { ...l, quantity: Math.min(Math.max(quantity, 0), l.product.stock) } : l))
    .filter((l) => l.quantity > 0);
}

export const total = (cart: CartLine[]) => cart.reduce((sum, l) => sum + l.product.priceBani * l.quantity, 0);

export const lei = (bani: number) =>
  `${(bani / 100).toLocaleString('ro-MD', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} lei`;

/** What the API expects: the price the client saw goes along, so a changed price is caught by the server. */
export const toOrderItems = (cart: CartLine[]) =>
  cart.map((l) => ({ productId: l.product.id, quantity: l.quantity, unitPriceBani: l.product.priceBani }));
