# Verification record

Tested locally on 11 December 2026 with PostgreSQL, Prisma, Express, Vite and Chrome. Network-dependent assertions used the real provider adapters. Sample income and expense records are confined to isolated demo accounts.

| Scope | Check and evidence |
| --- | --- |
| Database | Generated the Prisma client, applied the initial migration to a new finora schema, seeded category labels and 16 instruments. |
| Authentication | Registered two different accounts. Verified unauthenticated denial, profile edit, reset link, one-time token consumption, session invalidation, login and logout. |
| Ownership | Account B could not delete account A's ledger entry. The regular account could not access the admin route. The server rejected a cross-origin mutation. |
| Ledger | Created, read, edited and deleted an expense. UI tests exercised search and explicit edit/delete confirmation. |
| Planning | Set a monthly budget, created a savings goal and recorded a fractional contribution. |
| Markets | All 16 enabled symbols returned timestamped TRY quotes. Frankfurter returned currency, silver and gold observations. The Bitcoin historical endpoint returned 365 daily observations in this run. |
| Orders | Submitted two simultaneous orders with the same UUID. Both returned one fill ID and the stored holding increased only once. Overselling, insufficient cash and client-submitted pricing returned errors. A subsequent fractional sale reduced the position. |
| Simulation | Ran a 90-day FX replay and an owned-entry replay against dated observations. Verified the contribution totals and chart history. Browser submitted a six-month USD simulation and rendered a result. |
| Browser workflows | Opened an isolated demo, edited a ledger entry, bought a fractional asset, opened the portfolio, exported CSV, generated a browser report PDF, changed profile/theme, logged out and verified the protected-route redirect. |
| Visual QA | Chrome tested 1920×1080, 1440×900, 1280×800, 768×1024 and 390×844 in English and Turkish on landing and overview. Checked horizontal overflow and captured each state. Compared left and right pointer states, inspected the canvas after the poster faded and reviewed the particle silhouette. Reduced-motion media emulation loaded the still hero. |
| Tooling | Used agent-browser for a first desktop/mobile inspection and Playwright Chrome for repeatable multi-viewport verification. The separately named Browser plugin was unavailable. |
| Dependencies | Checked npm audit including runtime packages. Removed unused dependencies, upgraded Zod and pinned corrected Prisma configuration dependencies. |

Run npm run build and npm run test:integration from the project root. The test requires running local Express and PostgreSQL, provider access and the development mail spool. Browser screenshots in this directory show actual local application screens. The report export uses the operating system's print / Save PDF destination.

The local build exercises PostgreSQL without modifying the remote Supabase project. Public hosting, production SMTP delivery, native Safari/iOS GPU behavior, provider outages under sustained load and multi-instance quota coordination require separate deployment or device testing.

The built SPA was also served directly by Express for a second Chrome test. Registration, an 85% budget warning, savings contributions, the watchlist, admin visibility, the reset/login round trip, a public Bitcoin simulation, product preview tabs and the closing WebGL model passed. Run npm run test:browser and npm run test:workflows with local Chrome installed. The first writes its screenshot set under .local/qa.

The generated favicon was inspected at 16, 32 and 48 pixels. Chrome resolved the ICO, both PNG tab variants and the Apple touch icon from the production bundle with HTTP 200. The rendered 16px and 32px PNGs decoded at their declared dimensions. The final npm audit returned zero reported vulnerabilities.
