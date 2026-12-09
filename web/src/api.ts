/** Typed client for the Shop API. Errors come back with the server's message and code (price_changed, out_of_stock...). */
export interface Product {
  id: number;
  sku: string;
  name: string;
  category: string;
  priceBani: number;
  stock: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface Order {
  id: string;
  totalBani: number;
  status: string;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string, readonly productId?: number) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(body.message) ? body.message.join(' ') : body.message ?? 'Eroare de rețea.';
    throw new ApiError(message, response.status, body.code, body.productId);
  }
  return body as T;
}

export const api = {
  products: (query: Record<string, string | number | boolean | undefined>) => {
    const params = new URLSearchParams(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]),
    );
    return call<Page<Product>>(`/products?${params}`);
  },
  placeOrder: (body: object, idempotencyKey: string) =>
    call<Order>('/orders', { method: 'POST', body: JSON.stringify(body), headers: { 'Idempotency-Key': idempotencyKey } }),
};
