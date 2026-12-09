# Shop API: magazin online în NestJS și TypeScript, cu PostgreSQL și interfață React

API pentru un magazin online (catalog, coș, comenzi) și o interfață React care îl folosește. Accentul e pe ce contează
în producție: comenzi în tranzacții, stoc care nu poate ajunge negativ nici la comenzi simultane, comenzi fără dubluri
la reîncercări, migrări, indexuri și teste pe o bază PostgreSQL reală.

**Stack:** NestJS 11 · TypeScript · TypeORM · PostgreSQL 16 · React 19 + Vite · Jest + Supertest · Vitest · Swagger · Docker Compose · GitHub Actions

## Ce face

| metodă | cale | ce face |
|---|---|---|
| `GET` | `/api/products` | catalog: căutare în denumire, categorie, interval de preț, doar în stoc, sortare, paginare |
| `GET` | `/api/products/:id` | un produs |
| `POST` / `PATCH` | `/api/products` | adaugă sau modifică produse (cheie API de administrator) |
| `POST` | `/api/cart/quote` | verifică coșul: prețul văzut de client, stocul, totalul |
| `POST` | `/api/orders` | plasează comanda; antetul `Idempotency-Key` previne comenzile duble |
| `GET` | `/api/orders` | comenzile, cu filtru pe status (administrator) |
| `PATCH` | `/api/orders/:id/status` | schimbă statusul după reguli; anularea readuce stocul (administrator) |
| `GET` | `/api/health` | starea serviciului și a bazei de date |
| `GET` | `/docs` | documentația Swagger |

## Cum e construit

- **Comandă într-o singură tranzacție:** rândurile produselor se blochează (`SELECT ... FOR UPDATE`, mereu în ordinea
  id-urilor, ca două comenzi să nu se blocheze reciproc), se verifică prețul și stocul, se scade stocul și se salvează
  comanda. Dacă un singur produs nu e în stoc, nu se scrie nimic.
- **Testat la comenzi simultane:** 6 comenzi trimise în același timp pentru ultimele 3 bucăți: exact 3 reușesc, 3
  primesc 409, iar stocul ajunge la 0, nu sub.
- **Fără comenzi duble:** aceeași `Idempotency-Key` întoarce aceeași comandă (dublu clic, rețea instabilă), inclusiv
  când două cereri identice sosesc în același moment.
- **Prețul văzut de client** se trimite odată cu comanda; dacă între timp s-a schimbat, API-ul răspunde 409 cu cod
  `price_changed`, iar interfața îi cere clientului să actualizeze coșul.
- **Statusuri cu reguli:** nouă → confirmată → expediată → livrată; anularea e permisă doar înainte de expediere.
- **Baza de date se apără singură:** constrângeri `CHECK` (stoc ≥ 0, preț > 0), chei străine, SKU unic.
- **Indexuri pentru interogările reale:** `(active, category, price_bani)` pentru catalog și index trigram
  (`pg_trgm`) pentru căutarea după o parte din denumire.
- **Validare strictă:** câmpurile necunoscute sunt refuzate, tipurile sunt verificate (`class-validator`), iar
  căutarea tratează `%` și `_` ca text, nu ca tipare SQL.
- **Prețuri în bani (întregi)**, ca totalurile să nu aibă erori de rotunjire; numele și prețul se copiază în comandă,
  deci o schimbare ulterioară în catalog nu rescrie comenzile vechi.

## Interfața React (`web/`)

Catalog cu căutare, filtre și paginare, coș (cantitatea nu depășește stocul) și formular de comandă. Clientul API e
tipizat, iar erorile serverului (preț schimbat, stoc epuizat) ajung la utilizator ca mesaje clare. Fiecare încercare
de plasare a comenzii are propria `Idempotency-Key`. În producție interfața e servită de același proces NestJS.

## Pornire

```bash
docker compose up --build                         # API + PostgreSQL pe http://localhost:3000
docker compose exec api node dist/seed.js         # catalogul demonstrativ
```

Local, fără Docker: `npm ci && npm run build`, `DATABASE_URL=postgres://... npm start`; interfața: `cd web && npm ci && npm run dev`.

## Teste

```bash
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/shop_test npm test   # API: 23 de teste
cd web && npm test                                                                  # interfață: 4 teste
```

- **Unitare:** regulile de preț și stoc, tranzițiile de status.
- **End-to-end pe PostgreSQL real**, cu migrarea reală: catalog și filtre, validare, drepturi de administrator, coș,
  comandă (stoc, copie de preț, nimic scris la eroare), cheia de idempotență, comenzi simultane, statusuri și anulare.
- **În CI:** lint (ESLint + `tsc`), testele de mai sus pe un PostgreSQL pornit de GitHub Actions, build-ul interfeței
  și un test cu Docker Compose care pornește tot, încarcă catalogul și plasează o comandă reală.

## Structura

```text
src/
  products/      catalog: entitate, DTO-uri validate, serviciu, controller
  cart/          regulile de preț (funcție pură) și verificarea coșului
  orders/        comenzi: tranzacția, idempotența, statusurile
  common/        cheia de administrator, maparea erorilor în coduri HTTP
  migrations/    schema bazei: tabele, constrângeri, indexuri
  setup.ts       validare, prefix /api, Swagger (comun pentru aplicație și teste)
test/            testele end-to-end
web/             interfața React + TypeScript
```

---

**English summary:** A NestJS + TypeScript shop API on PostgreSQL with a React frontend. Orders are placed in a single
transaction with row locks taken in a fixed order (no deadlocks); a concurrency test sends 6 simultaneous orders for
the last 3 units and exactly 3 succeed. Idempotency keys prevent duplicate orders, stale client prices are rejected with
409, status changes follow explicit rules and cancellations restore stock. Database-level CHECK constraints, a pg_trgm
index for name search, strict validation and Swagger docs. 23 Jest tests (unit + e2e on real PostgreSQL), 4 Vitest
tests, and a Docker Compose smoke test in CI.

Autor: **Dicusară Marius** · Licență MIT
