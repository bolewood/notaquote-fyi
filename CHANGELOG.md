# Changelog

Every release that changes the data or the math goes here, newest first. The site's [What's changed](https://notaquote.fyi/model-version) page has the short version for visitors. How to do a refresh is in [docs/DATA-REFRESH.md](docs/DATA-REFRESH.md).

Data versions are date-stamped (`factors-YYYY-MM-DD`, `state-rules-YYYY-MM-DD`, `state-baselines-YYYY-MM-DD`, `catalog-YYYY-MM-DD`, `manifest-YYYY-MM-DD`). Annual refreshes are tagged `data-YYYY.MM`.

## 2026-12-05: HLDI review wording and official rating bands

### Site
- Car-page HLDI ratings now use HLDI's official bands (under 70 substantially better, 70 to under 80 better, 80 to under 121 average, 121 to under 131 worse, 131 and above substantially worse). The previous provisional cuts were 50 / 79 / 122 / 149.
- On car pages, bodily injury liability copy now says "injury claims to others".
- The similar-cars list on each car page is the full comparison set for that HLDI class (not a 4+4 slice). Per-coverage ranks that omit a peer without data say so.
- How the math works and Who made this describe HLDI as "an independent, nonprofit scientific organization wholly supported by auto insurers and insurance associations" that publishes "overall insurance losses, which reflect both the frequency of claims and the average loss payment per claim". The fallback line is now "When HLDI doesn't publish results for a vehicle model".

## 2026-11-27: HLDI data used under license

### Site
- HLDI's insurance loss data is now used under license from the Highway Loss Data Institute. How the math works, Where the numbers come from, Data licenses, What this site is (and isn't), every car page, the teen car guide, and the footer show HLDI's credit, a note that its data covers US vehicles only, and HLDI's disclaimer. The calculator's "How we got this" panel carries the credit. The wording lives in `src/lib/hldi-license.ts`, and a test pins it.
- The API's compare and what-if answers add `dataCredit`, and the index's `licenses` adds `hldi`. `llms.txt` says the same.
- `DATA-LICENSE.md` now says plainly that HLDI's figures, including the copies in `src/data/model-factors.json`, are excluded from our MIT and CC BY 4.0 licenses.
- Removed the wording that injury severity "takes too long to develop" from `assumptions.json` and the data notes.

### Data
- Only license and terms text changed in `sources.json`, `source-manifest.json`, and `model-factors.json`. No factor or price moved, and the bundle version is unchanged.

## 2026-11-15: The next four years for a new teen (`factors-2026-11-15`)

### Data
- New `teenYears` block in `src/data/model-factors.json`: single-age factors for ages 16–20 (Oklahoma's 16, Texas's 18, and Oklahoma's 21 as published points; 17, 19, and 20 filled in between), and our estimate of how much of a teen's added cost is left in each later year. Used only by the four-year view. No existing factor or price changed; the bundle version moves from `factors-2026-09-22` to `factors-2026-11-15`. Details in `data/factors/README.md`, "The next four years".

### Site
- **The next four years**: a chart and table of years 1–4 of driving for a new 16-year-old, with each year's range, basis label, and a link to the method. It's collapsed under the calculator's teen result (added to your policy, or their own policy) and open on `/guides/adding-a-teen-driver`. How it works has a new section with the single-age numbers.

## 2026-10-30: Answer-first, state-specific state pages

### Site
- **State pages**: updated titles, H1s, meta descriptions, and opening answer blocks to answer "how much is car insurance in <state>" and "average car insurance cost in <state>" directly with the 2023 NAIC full-coverage and liability-only averages, the August 2026 CPI-adjusted figure, and the state's minimum liability limits. Added state-specific section headings and a sourced FAQ section with matching `FAQPage` JSON-LD.
- **State rate surveys and statutory details**: added state insurance department sample rate-comparison tables for Texas (TDI HelpInsure, 5 ZIPs), California (CDI 2026, 3 territories), Colorado (DOI 2023, 6 ZIPs), Oklahoma (OID 2026, 5 cities), North Dakota (NDISD 2026, 5 regions), and DC (DISB 2024, 29 insurer filings), plus North Carolina's Safe Driver Incentive Plan (SDIP) surcharge points schedule, computed directly from `data/factors/sources/*.csv`. Surfaced each state's statutory effective-date history (`rule.effective`), primary statute/agency quotes (`data/state-rules/evidence.json`), NAIC `averageExpenditure` vs `combinedAveragePremium` comparisons, and neighbor price spreads, and added a rendered state-page uniqueness floor (`RENDERED_STATE_FLOOR`) in `src/lib/seo.test.ts`.
- **Internal linking across home, hubs, guides, states, and cars**: added crawlable links on `/` to all 51 state pages, popular car pages, and family guides; added "States with similar prices" and a rotating 8-car "What popular cars cost to insure in <State>" table on every state page so all 121 car pages receive state-page links; added a 6-state "What a <car> costs in your state" table on every car page; and enriched `/states`, `/cars`, `/guides`, and both teen guides with cross-links.
- **Freshness signals**: separated data-refresh dates (`DATA_DATES`) from content-revision dates (`HOME_CONTENT_UPDATED`, `STATE_PAGES_CONTENT_UPDATED`, `CAR_PAGES_CONTENT_UPDATED`, `GUIDES_CONTENT_UPDATED`) in `src/lib/site-meta.ts` and `src/lib/sitemap-entries.ts` so `sitemap.xml` `lastModified`, `WebPage`/`Article` `dateModified` JSON-LD, and visible `<time>` dates on state and car pages agree on the newest of the page's data date and content revision date.
- **Car page differentiation (all 121 models)**: surfaced per-model HLDI loss-bucket breakdowns (`ownCar` vs `liability` bill shares), exact catalog trims priced in each model-year age band, full-coverage vs liability-only savings on older model years, family-policy vs standalone teen policy comparisons, powertrain-specific commentary (EV, plug-in hybrid, hybrid, combustion), closest cheaper/pricier segment peers, and rotated 6-state price tables across `src/lib/car-content.ts` and `src/lib/car-pages.ts`. Raised `RENDERED_CAR_FLOOR` in `src/lib/seo.test.ts` from `{ median: 0.2, page: 0.15, jaccard: 0.63 }` to `{ median: 0.38, page: 0.32, jaccard: 0.42 }`.
- **Technical SEO fixes**: unified the home page canonical URL and `sitemap.xml` `<loc>` on `https://notaquote.fyi` (no trailing slash), added an `X-Robots-Tag: noindex` response header for `*.vercel.app` preview/alias hosts in `next.config.ts`, and fixed indefinite articles (`"a"` vs `"an"`) before vowel-sound vehicle makes/models (`an Audi Q5`, `an Acura MDX`, `an Acura RDX`, `an Acura Integra`, `an F-150`) and state names (`an Ohio policy`).

## 2026-09-24: Page-view counts

### Site
- Added Vercel Web Analytics for cookieless page-view counts. Only the page's path is sent; anything after `?` or `#` (where share links keep choices) is removed first, and there are no custom events. The Privacy page, README, and CONTRIBUTING say so.

## 2026-09-23: Pages for search: states, cars, and guides

### Site
- **State pages** (`/states/<state>`, 51 pages, plus `/states`): the typical price (NAIC 2023, brought up to today), how it ranks and compares with the national figure and the neighbors, what a move from a neighbor might do, the state's minimum coverage with its sources, what adding a 16-year-old costs, and the five popular cars that cost least to insure for a teen there. The page says plainly that the order of cars is the same in every state.
- **Car pages** (`/cars/<make-model>`, 121 pages, plus `/cars`): for each popular model with its own HLDI claims results, led by the newest model year our claims data covers (2024): a typical 45-year-old's yearly estimate, a table of older model years (full coverage, liability only, adding a teen, the teen's own policy), the spread across versions, other ages, what adding a 16-year-old costs, why (claims in plain words and each part of the bill in dollars), and the nearest cars in the same HLDI size class. The list is the site's popular lists plus `data/car-pages.json`; every live slug is pinned in `src/lib/seo-slugs.json`. `npm test` renders every car page with dollar amounts masked and fails if the pages read too much alike (median at least 20% of five-word runs their own, every page at least 15%, overlap at most 0.63). Nothing is noindexed automatically; `"noindex": true` in `data/car-pages.json` keeps a page out of search by choice (none are, today).
- **Guides**: `/guides/cheapest-cars-to-insure-for-teens` and `/guides/adding-a-teen-driver`, with a `/guides` index linked from the footer.
- Every page has its own title, description, and canonical address, plus Open Graph and Twitter tags. Social preview images are drawn at build time for the site, Compare, the guides, and each state and car page.
- Structured data: `WebSite` and `WebApplication` on the home page, two `Dataset`s on /sources (the state minimums, ours under CC BY 4.0; the typical prices, NAIC's figures with credit and no license claimed), `Article` on the guides, and breadcrumbs.
- `sitemap.xml` lists every indexable page, with `lastModified` from the data's own check dates (not the llms.txt guides).
- Links: state pages from the /sources state picker and the footer, car pages from the What-if result, Compare rows, and the footer. Buttons on the new pages open the What-if and Compare pages filled in, without changing anything the visitor saved until they choose (new share-link `via` values: `page`, `add`, `state`, `teen`).
- If the per-model claims data is switched off, every car page, `/cars`, and the links to them go away together, and the teen guide and state pages say cars of the same kind tie instead of naming one.

### Math
- No change to the math. A national starting point (`nationalTypicalStart`, NAIC's countrywide figure brought up to today the same way as a state's) is new, for pages that aren't about one state.

## 2026-09-23: Open to search engines

### Site
- Search engines may now index the site. The `noindex` header and meta tag are gone, and `robots.txt` and `sitemap.xml` allow everything.
- Added this changelog, the refresh runbook, and a yearly reminder issue.

## 2026-09-22: Help for AI assistants

### Site
- Added a read-only JSON API (`/api/v1`: `cars`, `compare`, `whatif`) that uses the same math as the site. It doesn't accept a premium, VIN, ZIP code, or name.
- Added `/llms.txt` and `/llms-full.txt`, a guide for AI assistants with recipes and ready-to-fetch links.

## 2026-09-22: Community release (model 0.2.0)

### Data
- **State rules** (`state-rules-2026-09-22`): minimum liability limits and required coverages for all 50 states and DC, each with a primary source, a check date, and quotes in `evidence.json`. Scheduled changes for DC (2027) and California (2035) are recorded, with a test that fails when one takes effect.
- **Typical price per state** (`state-baselines-2026-09-22`): NAIC 2022/2023 Auto Insurance Database Report, 2023 combined average premium, used as facts with credit. Brought up to August 2026 with BLS CPI series CUUR0000SETE (×1.1847).
- **Factors** (`factors-2026-09-22`):
  - Driver, record, mileage, area, and coverage factors come from rate surveys in California, Texas, Colorado, Oklahoma, North Dakota, and DC, plus North Carolina's surcharge rule. The raw CSVs and derivation script are in the repo.
  - Of the 26 adjustments, 9 come from published prices, 4 are worked out from public data, and 13 are our best guesses.
- **Vehicles:** HLDI insurance losses by make and model (2022–24), calibrated against California's multi-vehicle survey. Class and powertrain come from EPA data in the catalog. We've asked IIHS for permission; `useHldiModels` turns it off.

### Math
- One pricing engine for every dollar on the site. The old sample weights are gone.
- A teen can be priced on their own policy or added to a parent's policy (a household increase).

### Site
- A What-if home page and a Compare page for up to 15 cars (sorting, stars, CSV, print, share links).
- Plain-language rewrite of every page (docs/VOICE.md).
- "Suggest a fix" links that open prefilled GitHub issues.
- MIT license for the code; CC BY 4.0 for the data we compile.

## 2026-09-21: Prototype (model 0.1.0)

- The first version: a labeled sample calculator, the NHTSA/FuelEconomy vehicle catalog, and six sourced state rows.
