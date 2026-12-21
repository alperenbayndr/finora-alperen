# Finora

[Open Finora](https://se3355.grookly.com) · [Pricing](https://se3355.grookly.com/#pricing) · [API health](https://se3355.grookly.com/api/health)

A bilingual personal finance workspace and virtual investment simulator. Track actual income, spending, budgets and savings goals. Use a separate TRY 100,000 virtual wallet to trade at verified reference prices. Replay a single investment or a selection of transactions against historical observations.

![Finora landing page](docs/screenshots/landing.png)

## Run locally

Use Node.js 22.12 or newer with npm. Run all commands from the directory containing this README. The supplied local checkout has an ignored, configured .env file. For a fresh checkout, copy .env.example to .env and set a strong database password and JWT_SECRET. Generate a signing secret with node -e "console.log(require('crypto').randomBytes(48).toString('hex'))". Set COINGECKO_API_KEY to a Demo key to enable authenticated cryptocurrency requests.

```sh
npm ci
npm run db:generate
npm run db:local
```

Keep the database process running. In a second terminal run the following.

```sh
npm run db:deploy
npm run db:seed
npm run dev
```

Open [Finora locally](http://localhost:5173). The Vite server forwards /api to port 4311. The embedded PostgreSQL process listens on local port 55439 and keeps data under .local/postgres. Stop the development servers with Ctrl+C. You can use an existing PostgreSQL instance by changing DATABASE_URL and skipping db:local.

Explore demo opens an isolated workspace with a sample personal ledger. Live market quotes and virtual fills use provider data. Registration starts with an empty personal ledger and a separate virtual wallet. Admin access can be granted to a registered account with the following local maintenance command. The user signs in again after the role changes.

```sh
npm run admin -- your-email@example.com
```

Development password-reset links are written to .local/mail, with owner-only permissions. Production uses SMTP_URL and RESET_FROM. Links expire in 15 minutes. Session cookies expire in seven days. Do not commit the .env file, database directory, mail spool or logs.

## What to demonstrate

1. Move the pointer around the suited guide. Scroll through the 18,000-point transformation and four feature cards. Switch between English and Turkish. Reduced-motion visitors receive a still portrait and the same navigation.
2. Enter the demo, compare income to expenses and create an expense. Edit it, try search and sort, then confirm deletion.
3. Set a category budget and record a savings contribution. Check the budget warning threshold and contribution history.
4. Open a market, inspect the price source and observation date, add it to the watchlist and review a fractional virtual order. Inspect cash, holdings and realized or unrealized P/L.
5. Select a historical date or a group of past transactions in What if. The chart compares invested capital with its hypothetical value. Reports support date filters, CSV and browser print-to-PDF.

## Architecture

The React/Vite SPA sends same-origin requests to Express. React Router handles navigation, TanStack Query shares data, react-i18next and Intl format both locales, and React Hook Form and Zod validate authentication forms. The UI combines Tailwind utilities with a custom Sora-based stylesheet. Recharts renders financial breakdowns and Lightweight Charts renders time series. Three.js, React Three Fiber, Drei, GSAP, Lenis and Motion implement the landing scene.

Express validates the session against PostgreSQL on every protected call. JWTs live in HTTP-only cookies. Mutations require the configured browser origin and the custom request header. A database row lock serializes trades for each account. NUMERIC columns and decimal arithmetic keep fill amounts reproducible.

| Location | Responsibility |
| --- | --- |
| client/src/pages | Route-level screens: landing, sign-in, workspace shell, pricing/checkout, 404; pages/workspace holds the workspace sections |
| client/src/components | Reusable UI: form fields, panels and dialogs, charts, character rig, simulator, assistant widget |
| client/src/services | API layer: fetch wrapper, shared query cache and one module per backend area |
| client/src/utils | Pure helpers such as CSV parsing for transaction import |
| client/public | Local fonts and licence, WebP icon sets, two skinned GLB models and fallback images |
| server/src/routes | Identity, personal finance, markets, simulation and administration endpoints |
| server/src/controllers | Virtual trade execution and idempotent replay |
| server/src/services | Market aggregation, historical observations and portfolio valuation |
| server/src/middleware, config, models | Authorization, environment validation and Prisma client |
| server/prisma | Data model, SQL migration and bilingual seed |
| server/tests | Local integration checks against running Express and PostgreSQL |
| docs | API reference, database relationships, creative direction, visual assets and demonstration material |

## Deployment

Cloudflare Pages builds the frontend and Pages Functions from the main branch of this repository using Node 22.18.0 and `npx vite build --config client/vite.config.ts`. The output directory is `client/dist`. The custom domain is `se3355.grookly.com`. Only requests under `/api/` go through the Pages proxy.

The API runs separately on Supabase Edge Functions. After changing the API, run `npm run db:generate` and `node server/edge/build.mjs`. Deploy the resulting `.local/edge/index.js` as the entry point of `finora-api`. Express handles session authentication within the function. The function uses the platform database URL and the server secrets `FINORA_SECRET`, `FINORA_CG` and `FINORA_ORIGIN`. Keep the finora schema private. The production schema uses the SQL migrations under server/prisma/migrations with finora in the search path and row level security enabled. Keep database changes in sync separately from Pages deployments.

The Pro checkout is an interactive demo. It accepts no payment details, creates no subscription and makes no payment request. Production reset email is unavailable until an SMTP service is configured.

The Overview assistant uses the free OpenRouter model `z-ai/glm-5.3:free`. Set `OPENROUTER_API_KEY` in the local ignored `.env` file and in the Supabase Edge Function secrets for production. The monthly summary computes totals locally and optionally sends the displayed aggregates to the same assistant after a user requests an explanation. Assistant requests require a Finora session and are subject to Finora and OpenRouter rate limits.

Apply the recurring entries migration before deploying the updated API. Due monthly transactions are recorded when users open or refresh the workspace. The CSV importer accepts the template columns `date,kind,amount,categoryId,note`; identical records are skipped. Scenario comparison applies the same monthly TRY contributions to each selected asset and uses each asset's available reference observations.

## Financial data and boundaries

- CoinGecko requests use the server-only Demo key header. Current prices are batched, with 3-minute caching and a persisted monthly request counter. The configured soft limit defaults to 9,000 calls. Historical TRY series cover up to one year.
- Frankfurter v2 supplies dated currency and metal reference rates. Reciprocal rates convert TRY-base observations to TRY per unit. Gram gold uses 31.1034768 grams per troy ounce. A reference quote does not include a dealer spread. FX percentage change compares the last two observations. Crypto change uses CoinGecko's 24-hour field.
- Market requests coalesce in flight, retry transient network/5xx failures once, and preserve the last successful observation. Stale prices and missing quotes prevent execution. Individual sources may become unavailable independently.
- Public and transaction-based historical simulations use each contribution's observation or the latest prior observation. Output labels the date and data source. Portfolio history uses daily observations for open positions. Reports record virtual realized gains within the selected period.
- Browser charts and localized display amounts use JavaScript numbers. Stored order quantities, total costs, cash balances and trade calculations use decimal arithmetic. A successful fill has its server price and immutable trade record.
- The price cache and quota counter are shared in PostgreSQL. Express rate limits are per runtime instance.

## Verification

```sh
npm run build
npm run test:integration
npm audit --omit=dev
```

Integration tests run against the local server with live market access, create disposable QA accounts and clean them up afterward. The reset test uses the development mail spool. See docs/testing.md and docs/api.md for the tested paths and API contract.

## Assets and data sources

The local Sora family is distributed with its OFL licence. The user supplied a visual reference. Original character references and icon atlases were generated with built-in ImageGen, and Meshy generated the two 3D meshes. Finora adds the head/neck rig, shader and interaction. See docs/visual-assets.md for prompts and final asset locations.

Market data is provided by [CoinGecko](https://www.coingecko.com/en/api) and [Frankfurter](https://frankfurter.dev/). [TradingView Lightweight Charts](https://www.tradingview.com/lightweight-charts/) powers the interactive historical charts.
