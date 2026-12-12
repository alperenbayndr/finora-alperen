# Finora — design and architecture

## Creative direction

Give the visitor two distinct experiences. The public site introduces personal finance through a sculptural chrome figure. The signed-in workspace uses the same type and colour with quieter surfaces, readable numbers and predictable navigation.

The primary reference is the supplied 6.65-second clip. Its 266 frames at 40 fps show an opening typographic reveal and a centred figure, independent head movement under a fixed camera, a close-up silhouette with pale cards moving in depth, and a hard change to white with three blue panels. The recording compresses scrolling into seconds. Drive these changes with scroll distance so the visitor controls the pace.

| Approximate frames, zero-based | Observation | Finora treatment |
| --- | --- | --- |
| 0–19 | Head and shoulders appear before the oversized lettering settles | Start with a readable layout. Reveal reflections and letters independently. |
| 20–128 | Lateral neck movement changes reflections across the mask | Use a neck pivot, capped yaw and pitch, exponential damping, and smaller shoulder movement. |
| 129–152 | The wordmark exits and the figure fills the frame | Move the camera and sample particles from the same mesh. |
| 153–228 | Four pale cards take turns over the blue silhouette | Keep a single reading position and expose the feature sequence to keyboard users. |
| 229–265 | A white field introduces three blue panels | Change background and pace together. Retain typographic alignment across the cut. |

Use local Sora 800 for display, 600 for navigation, 500 for controls and 400 for body copy. Preserve the font licence when distributing assets. Use #050609 for the stage, #071329 for depth, #4169ff for actions, #8cc8ff for rim lighting and #f5f7fa for primary text. Use tabular figures for TRY amounts. Turkish test strings include “Olasılıkların”, “İşlemler” and “Görünüm”.

The wordmark and navigation remain real text. A faceless, dark chrome bust sits between the heading and supporting copy. A narrow ribbon of reflected light describes its anatomy. Keep the wordmark in the foreground, the face clear and the lighting static enough to reveal head rotation. On a phone, move the description below the headline and increase the figure's vertical offset. Reduced-motion mode should preserve every section and provide a still view.

Design references: [Recordmee finance gallery](https://recordmee.com/sections/finance), [MotionSites composition and typography notes](https://github.com/Motionsites-AI/claude-skill/blob/main/plugins/motionsites-web-builder/skills/motionsites-web-builder/references/craft.md), [MotionSites real-time 3D notes](https://github.com/Motionsites-AI/claude-skill/blob/main/plugins/motionsites-web-builder/skills/motionsites-web-builder/references/techniques/3d-and-webgl.md).

## Architecture proposal

```mermaid
flowchart LR
  Browser["React SPA · EN / TR"] -->|HTTPS · session cookie| API["Express API"]
  API -->|Prisma and SQL transactions| DB[("Supabase PostgreSQL")]
  API --> Prices["Market service · cache and quota"]
  Prices --> CG["CoinGecko Demo"]
  Prices --> FX["Frankfurter v2"]
```

Keep actual income and spending in a personal ledger. Give each account a separate TRY 100,000 virtual wallet. Buying an asset must never change the personal balance. Store TRY and quantities as PostgreSQL NUMERIC values and serialize decimals as strings. Authenticate requests with an HTTP-only cookie and check resource ownership on the server. Authorize admin operations against the current account role.

For a simulated trade, resolve the asset on the server, require a fresh timestamped price, then atomically lock the wallet and holding, validate available cash or quantity, record the fill and update both balances. Reuse the same user-scoped request ID on retries. A stale quote is acceptable for a labelled display but must prevent execution.

For historical simulations, resolve each contribution date separately using the most recent observed price on or before that date. Include the observation date when a weekend or holiday shifts it back. Sum the units acquired and value them at the latest observation. Exclude future records. Report missing history explicitly.

## External data

CoinGecko supports batched current prices and per-asset historical series in TRY. Keep the Demo key in a server-side environment variable and send it in the x-cg-demo-api-key header. Coalesce identical in-flight requests, bound retries and retain observation timestamps. [CoinGecko Demo documentation](https://docs.coingecko.com/v3.0.1/reference/simple-price).

Frankfurter v2 publishes daily reference rates. A live check of the endpoint below returned EUR, USD, XAU and XAG observations dated 2026-12-11. With TRY as the base, dividing one by the returned rate gives TRY per quote unit. Convert troy ounces to grams using 31.1034768 grams per troy ounce. A gram-gold quote derived this way is a reference metal value and excludes retail premiums. [Frankfurter documentation](https://frankfurter.dev/) · [Live quote endpoint](https://api.frankfurter.dev/v2/rates?base=TRY&quotes=USD,EUR,XAU,XAG).

A Supabase management access token identifies account permissions. A Prisma deployment needs a database connection string for the selected project and a runtime database role. Keep database credentials, provider keys and signing secrets out of the browser bundle and repository.

## Academic delivery requirements

The course PDF requires React and Tailwind, Express, database integration, a complete CRUD module, interactive data and responsive navigation. It also requires a GitHub repository and public frontend/backend URLs. The submission archive contains report.pdf, presentation.pdf and links.txt. The presentation lasts 15 minutes. The rubric assigns 50% to the presentation and functional demo, 30% to creativity and effort, and 20% to the report.

Finora is an original topic outside the 15 listed ideas, so the course requires instructor topic approval. The PDF specifies a group of 3–4 and group-produced work. Record the group's actual contributions, permitted tools and test results. Only populate deployment links after the corresponding deployment has been verified.

## Implemented character revision

The supplied illustration changed the hero direction after the first geometry job began. The primary scene uses a friendly original guide in a navy suit with a cobalt tie. The metallic study returns in the closing scene. Both are skinned GLBs. The browser blends neck and head rotations smoothly against the torso, adds low-amplitude breathing and samples the guide mesh for the scroll particles. The gaze changes through head rotation. The eyes share the head texture.

Mobile review moved the guide right and lowered it so the eyes clear the introduction. Tablet portrait uses a centred guide below the copy. The screenshot comparison reviewed navigation, title spacing, head placement, wordmark overlap, CTA legibility and particle-card contrast in both languages.
