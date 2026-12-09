import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api, ApiError, type Order, type Page, type Product } from './api';
import { add, lei, setQuantity, toOrderItems, total, type CartLine } from './cart';

const CATEGORIES = ['', 'laptop', 'monitor', 'periferice', 'componente'];

export function App() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [inStock, setInStock] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Page<Product> | null>(null);
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [placed, setPlaced] = useState<Order | null>(null);
  // one key per checkout attempt: a double click or a retry cannot create two orders
  const idempotencyKey = useMemo(() => (placed ? crypto.randomUUID() : crypto.randomUUID()), [placed]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      api.products({ search: search.length >= 2 ? search : undefined, category, inStock: inStock || undefined, page, limit: 6 })
        .then(setResult)
        .catch((error: Error) => setMessage({ kind: 'error', text: error.message }))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [search, category, inStock, page, placed]);

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const order = await api.placeOrder({
        customerName: form.get('name'), phone: form.get('phone'), delivery: form.get('delivery'), items: toOrderItems(cart),
      }, idempotencyKey);
      setPlaced(order);
      setCart([]);
      setMessage({ kind: 'ok', text: `Comanda a fost primită. Total: ${lei(order.totalBani)}.` });
    } catch (error) {
      const known = error instanceof ApiError && (error.code === 'price_changed' || error.code === 'out_of_stock');
      setMessage({ kind: 'error', text: known ? `${error.message} Actualizează coșul.` : (error as Error).message });
    }
  }

  return (
    <main>
      <header>
        <h1>Magazin demo</h1>
        <p>Catalogul și comenzile vin din API-ul NestJS.</p>
      </header>
      <section className="filters">
        <input placeholder="Caută (ex. ryzen)" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c || 'Toate categoriile'}</option>)}
        </select>
        <label><input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> Doar în stoc</label>
      </section>
      <div className="layout">
        <section>
          {loading && <p className="muted">Se încarcă...</p>}
          <div className="grid">
            {result?.items.map((p) => (
              <article key={p.id}>
                <h3>{p.name}</h3>
                <p className="muted">{p.category} · {p.stock > 0 ? `${p.stock} în stoc` : 'stoc epuizat'}</p>
                <strong>{lei(p.priceBani)}</strong>
                <button disabled={p.stock === 0} onClick={() => setCart((c) => add(c, p))}>Adaugă în coș</button>
              </article>
            ))}
          </div>
          {result && result.pages > 1 && (
            <nav>
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Înapoi</button>
              <span>Pagina {result.page} din {result.pages}</span>
              <button disabled={page >= result.pages} onClick={() => setPage(page + 1)}>Înainte</button>
            </nav>
          )}
        </section>
        <aside>
          <h2>Coș</h2>
          {cart.length === 0 && <p className="muted">Coșul este gol.</p>}
          {cart.map((l) => (
            <div className="line" key={l.product.id}>
              <span>{l.product.name}</span>
              <input type="number" min={0} max={l.product.stock} value={l.quantity}
                     onChange={(e) => setCart((c) => setQuantity(c, l.product.id, Number(e.target.value)))} />
            </div>
          ))}
          {cart.length > 0 && (
            <form onSubmit={checkout}>
              <p><strong>Total: {lei(total(cart))}</strong></p>
              <input name="name" placeholder="Nume" required minLength={2} />
              <input name="phone" placeholder="Telefon (069123456)" required />
              <input name="delivery" placeholder="Adresa de livrare" required minLength={3} />
              <button type="submit">Plasează comanda</button>
            </form>
          )}
          {message && <p className={message.kind}>{message.text}</p>}
        </aside>
      </div>
    </main>
  );
}
