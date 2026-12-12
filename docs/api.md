# HTTP API

Base path /api. Success and failure responses are JSON. Monetary results from database fields use decimal strings. For browser mutations send Content-Type application/json, Origin matching APP_ORIGIN and x-finora-request set to 1. Include the session cookie. The Vite proxy supplies the same URL layout as the production server.

| Method and path | Access | Input or purpose |
| --- | --- | --- |
| GET /health | Public | Service liveness |
| POST /auth/register | Public | name, email, password of at least ten characters |
| POST /auth/login | Public | email and password |
| POST /auth/demo | Public | Create an isolated demo with a sample ledger |
| POST /auth/forgot | Public | email, generic success response |
| POST /auth/reset | Public | token and new password, invalidates existing sessions |
| GET, PATCH /auth/me | User | Read profile or change name |
| POST /auth/logout | User | Revoke this session |
| GET /markets | Public | Enabled assets with price, change, source, observation time and stale flag |
| GET /markets/:symbol | Public | Up to 365 days of historical TRY observations |
| POST /simulations | Public | symbol, amount and ISO date |
| GET /workspace | User | Own profile, ledger, budgets, goals, positions, trades, watches and category labels |
| POST /entries | User | kind (income or expense), amount, categoryId, date and note |
| PUT, DELETE /entries/:id | Owner | Replace the full entry or remove it |
| POST /budgets | User | Set monthly amount by categoryId and month (YYYY-MM) |
| DELETE /budgets/:id | Owner | Remove a limit |
| POST /goals | User | name, target amount, date |
| POST /goals/:id/contributions | Owner | Positive amount |
| POST /watch | User | symbol and enabled boolean |
| POST /trades | User | symbol, side, quantity string and UUID requestId |
| GET /portfolio/performance | User | Daily marked-to-market portfolio values for up to one year |
| POST /simulations/entries | User | symbol and array of owned entry IDs |
| GET /admin | Admin | User/asset lists and platform counts |
| PATCH /admin/users/:id | Admin | Change active or role; own access cannot be modified here |
| PATCH /admin/assets/:id | Admin | Set enabled |
| POST /admin/categories | Admin | Create/update id and both en and tr labels |

## Example request and response

Creating a ledger entry returns 201 and the persisted record. Values below illustrate the schema.

```json
{"kind":"expense","amount":"85.50","categoryId":"food","date":"2026-12-08","note":"Coffee"}
```

```json
{"id":"example-entry","userId":"example-user","kind":"expense","amount":"85.5","categoryId":"food","date":"2026-12-08T00:00:00.000Z","note":"Coffee"}
```

Submit a reviewed order with a unique requestId. Repeating an identical fill returns the same trade. Reusing the key with changed parameters returns a conflict. The server obtains the price before updating cash and cost basis under a user row lock.

```json
{"symbol":"USD","side":"buy","quantity":"0.25","requestId":"36b83234-e46d-4640-a90c-bf3885c40332"}
```

Errors use a stable machine code, translated by the client. Examples include 400 invalid input, 401 missing session, 403 insufficient role or invalid origin, 404 missing record, 409 cash/quantity/conflict, 422 missing historical coverage, 429 rate limit and 503 unavailable provider. A missing live quote is null in the market list. Reading an old holding does not fabricate a current value if its provider is unavailable.
