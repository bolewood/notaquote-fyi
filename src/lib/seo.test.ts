/**
 * The search pages (states, cars, guides) and what search engines read:
 * addresses that never move, pages that each say something of their own,
 * numbers that match the rest of the site, and a sitemap, social images, and
 * structured data that line up with the pages that exist.
 */
import assert from "node:assert/strict"
import { readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"
import type { Metadata } from "next"
import slugFile from "./seo-slugs.json"
import { handleCompare } from "./agent-api"
import { SERVER_CATALOG as catalog } from "./agent-catalog"
import { carId } from "./agent-cars"
import { renderToStaticMarkup } from "react-dom/server"
import { articleFor, becauseWords, carContent, carMainText, noindexCarSlugs, vsAverageWords } from "./car-content"
import { maskDollars, visibleText, withoutShared } from "./rendered-text"
import { jaccard, shingles, uniqueness } from "./uniqueness"
import { carPagePath, MODELS_ENABLED } from "./car-page-links"
import { carFigures, carListings, carPages, carSlug, claimsYearPick, CLAIMS_YEARS } from "./car-pages"
import { FACTOR_BUNDLE, nationalTypicalStart } from "./factor-engine"
import { shownYearly } from "./format"
import { GUIDES, guideModified, teenCarsLead } from "./guides"
import { DEFAULT_SCENARIO, STATES } from "./scenario"
import { decodeShareSearch } from "./share-link"
import factorBundle from "@/data/model-factors.json"
import {
  breadcrumbJsonLd,
  canonicalUrl,
  CAR_PAGES_CONTENT_UPDATED,
  CAR_PAGES_UPDATED,
  DATA_DATES,
  DESCRIPTION_MAX,
  ENGINE_UPDATED,
  faqJsonLd,
  GUIDES_CONTENT_UPDATED,
  GUIDES_UPDATED,
  HOME_CONTENT_UPDATED,
  HOME_UPDATED,
  DISCLAIMER_CONTENT_UPDATED,
  DISCLAIMER_UPDATED,
  METHODOLOGY_CONTENT_UPDATED,
  METHODOLOGY_UPDATED,
  SOURCES_CONTENT_UPDATED,
  SOURCES_UPDATED,
  homeJsonLd,
  jsonLdText,
  SITE_NAME,
  STATE_PAGES_CONTENT_UPDATED,
  STATE_PAGES_UPDATED,
  stateDatasetsJsonLd,
  TITLE_MAX,
} from "./site-meta"
import { sitemapEntries } from "./sitemap-entries"
import { countrywideBaseline } from "./state-baselines"
import {
  leadText,
  liabilityOnlyText,
  minimumWords,
  moveWords,
  SAME_ORDER_NOTE,
  shortName,
  stateDescription,
  stateFaqs,
  stateFigureDollars,
  stateHeading,
  stateMainText,
  stateTitle,
  teenCarsSummary,
  tiedAtTop,
} from "./state-content"
import { NEIGHBORS } from "./state-neighbors"
import { stateFigures, TEEN_TOP } from "./state-pages"
import { STATE_SLUGS, stateBySlug, statePath, stateSlug } from "./state-slugs"
import { isIsoDate, liabilityShorthand, stateRule, todayIso } from "./state-rules"
import StatePage, { generateMetadata as stateMetadata, generateStaticParams as stateParams } from "../app/states/[state]/page"
import CarPage, { generateMetadata as carMetadata, generateStaticParams as carParams } from "../app/cars/[slug]/page"
import HomePage from "../app/page"
import StatesIndexPage from "../app/states/page"
import CarsIndexPage from "../app/cars/page"
import GuidesPage from "../app/guides/page"
import TeenCostGuide from "../app/guides/adding-a-teen-driver/page"
import TeenCarsGuide from "../app/guides/cheapest-cars-to-insure-for-teens/page"
import robots from "../app/robots"
import nextConfig from "../../next.config"

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

// ---------------------------------------------------------------------------
// Addresses

test("state slugs are the state's name, lowercase with dashes, and never change", () => {
  assert.equal(STATE_SLUGS.length, 51)
  for (const item of STATE_SLUGS) {
    assert.match(item.slug, SLUG)
    assert.equal(stateBySlug(item.slug), item.code)
  }
  assert.deepEqual(
    STATE_SLUGS.map((item) => item.slug),
    slugFile.states,
    "A state slug changed. Live links would break; see src/lib/seo-slugs.json.",
  )
  assert.equal(stateSlug("DC"), "district-of-columbia")
  assert.equal(statePath("CA"), "/states/california")
  assert.equal(stateBySlug("OH"), null)
  assert.equal(stateBySlug("Ohio"), null)
})

test("car slugs match the pinned list: none changes or disappears by accident", () => {
  const listings = carListings()
  const slugs = listings.map((item) => item.slug)
  assert.equal(new Set(slugs).size, slugs.length, "two cars share a slug")
  for (const slug of slugs) assert.match(slug, SLUG, slug)
  const pinned = new Set(slugFile.cars)
  const retired = new Set(slugFile.retired)
  const gone = [...pinned].filter((slug) => !slugs.includes(slug) && !retired.has(slug))
  assert.deepEqual(gone, [], "These live slugs disappeared. Keep them with \"slug\" in data/car-pages.json, or retire them with a redirect (docs/DATA-REFRESH.md).")
  const added = slugs.filter((slug) => !pinned.has(slug))
  assert.deepEqual(added, [], "New car slugs: add them to src/lib/seo-slugs.json in the same change.")
  assert.equal(carSlug("Toyota", "RAV4 Prime (PHEV)"), "toyota-rav4-prime")
  assert.equal(carSlug("Ford", "F-150"), "ford-f-150")
})

test("every listed car gets a page when the per-model claims data is on", () => {
  if (!MODELS_ENABLED) {
    assert.equal(carPages(catalog).length, 0)
    return
  }
  const pages = new Set(carPages(catalog).map((page) => page.slug))
  const missing = carListings().filter((listing) => !pages.has(listing.slug))
  assert.deepEqual(
    missing.map((item) => `${item.make} ${item.model}`),
    [],
    "These have no model-level claims data. Fix the name in data/car-pages.json, or retire the car (docs/DATA-REFRESH.md, step 7).",
  )
})

test("car pages exist only for cars with claims results for that exact model", () => {
  for (const page of carPages(catalog)) {
    assert.equal(page.relativity.level, "model", page.slug)
    assert.equal(page.relativity.outsideYears, false, page.slug)
    assert.ok(page.pick.year >= CLAIMS_YEARS.first && page.pick.year <= CLAIMS_YEARS.last, page.slug)
    const newer = catalog.vehicles[String(page.pick.year + 1)]?.[page.make]?.[page.model]
    if (page.pick.year < CLAIMS_YEARS.last) assert.ok(!newer, `${page.slug} could use a newer year`)
    assert.ok(carId(catalog, page.pick))
  }
  assert.equal(claimsYearPick(catalog, "Mitsubishi", "Mirage"), null)
  assert.equal(claimsYearPick(catalog, "Honda", "Prologue"), null)
  assert.equal(carPagePath("Mitsubishi", "Mirage"), null)
})

// ---------------------------------------------------------------------------
// State pages

const ALL_STATES = STATES.map((state) => stateFigures(catalog, state.code))

/**
 * Regression floor for how much of each rendered state page is its own, with
 * every dollar amount masked so numbers alone can't carry a page.
 */
export const RENDERED_STATE_FLOOR = { median: 0.45, page: 0.38, jaccard: 0.35 } as const

test("rendered state pages stay their own, with dollar amounts masked", async () => {
  const pages: { id: string; text: string }[] = []
  for (const { state } of stateParams()) {
    const element = await StatePage({ params: Promise.resolve({ state }) } as never)
    pages.push({ id: state, text: maskDollars(visibleText(renderToStaticMarkup(element))) })
  }
  const report = uniqueness(pages)
  const lowest = [...report.pages].sort((left, right) => left.unique - right.unique)[0]
  console.log(
    `rendered state pages, dollars masked: median ${(report.medianUnique * 100).toFixed(1)}%, lowest ${lowest.id} ${(lowest.unique * 100).toFixed(1)}%, max overlap ${report.maxJaccard.toFixed(3)}`,
  )
  assert.ok(report.medianUnique >= RENDERED_STATE_FLOOR.median, `median ${report.medianUnique.toFixed(3)}`)
  for (const page of report.pages) {
    assert.ok(page.unique >= RENDERED_STATE_FLOOR.page, `${page.id}: ${page.unique.toFixed(3)} of its five-word runs are its own`)
    assert.ok(page.maxJaccard <= RENDERED_STATE_FLOOR.jaccard, `${page.id} vs ${page.closest}: overlap ${page.maxJaccard.toFixed(3)}`)
  }
  assert.doesNotMatch(pages[0].text, /<|schema\.org|\$\d/)
})

test("every state page has its own numbers and words", () => {
  const texts = ALL_STATES.map(stateMainText)
  assert.equal(new Set(texts).size, 51, "two state pages have the same main text")
  for (const f of ALL_STATES) {
    assert.ok(stateMainText(f).length > 1200, `${f.code} is thin`)
    assert.ok(f.start.annual > f.baseline.annual && f.teen.added.increase > 0 && f.rule && f.neighbors.length > 0, f.code)
  }
  for (const pick of [stateTitle, stateDescription, leadText]) assert.equal(new Set(ALL_STATES.map(pick)).size, 51)
  const prices = new Set(ALL_STATES.map((f) => f.baseline.annual))
  const minimums = new Set(ALL_STATES.map((f) => (f.rule ? liabilityShorthand(f.rule) : null)))
  const teen = new Set(ALL_STATES.map((f) => shownYearly(f.teen.added.increase)))
  assert.ok(prices.size >= 48 && minimums.size >= 12 && teen.size >= 30)
})

test("ranks read naturally at both ends, and snippets leave the attribution to the page", () => {
  const highest = ALL_STATES.find((f) => f.liabilityRank.rank === 1)!
  assert.match(liabilityOnlyText(highest), /, the highest of the 50 states and DC/)
  const lowest = ALL_STATES.find((f) => f.liabilityRank.rank === f.liabilityRank.of)!
  assert.match(liabilityOnlyText(lowest), /, the lowest of the 50 states and DC/)
  for (const f of ALL_STATES) {
    assert.doesNotMatch(liabilityOnlyText(f), /\bthe 1st\b/, f.code)
    assert.doesNotMatch(stateDescription(f), /NAIC/, f.code)
  }
})

test("minimums read in full words where there's no injury-liability minimum", () => {
  const fl = stateRule("FL")!
  assert.equal(minimumWords(fl), "the law asks for $10,000 of personal injury protection and $10,000 of property damage liability")
  assert.doesNotMatch(stateDescription(stateFigures(catalog, "FL")), /on the page/)
  assert.match(minimumWords(stateRule("NH")!), /^insurance itself is optional/)
  assert.match(minimumWords(stateRule("NH")!, "cell"), /^Optional/)
  for (const f of ALL_STATES) assert.doesNotMatch(minimumWords(f.rule, "cell"), /See the page/, f.code)
})

test("the cheapest cars for a teen come out in the same order in every state", () => {
  const order = (code: (typeof STATES)[number]["code"]) =>
    stateFigures(catalog, code).teenCars.map((item) => `${item.car.pick.make} ${item.car.pick.model}`).join(",")
  for (const state of STATES) assert.equal(order(state.code), order("OH"), state.code)
  assert.match(SAME_ORDER_NOTE, /same in every state, because our car data is national/)
})

test("the state page's teen cars match the Compare page and the API, to the dollar", () => {
  for (const code of ["OH", "CA", "TX", "NH"] as const) {
    const top = stateFigures(catalog, code).teenCars.slice(0, TEEN_TOP)
    const ids = top.map((item) => carId(catalog, item.car.pick))
    const result = handleCompare(catalog, new URLSearchParams(`state=${code}&age=16-18&policy=added&cars=${ids.join(",")}`))
    const body = result.body as { results: { id: string; teenAdds: { yearly: number } }[] }
    for (const item of top) {
      const row = body.results.find((candidate) => candidate.id === carId(catalog, item.car.pick))!
      assert.equal(row.teenAdds.yearly, shownYearly(item.added.increase), `${code} ${item.car.label}`)
    }
  }
})

test("neighbors are symmetric, and small moves read as about the same", () => {
  for (const [code, list] of Object.entries(NEIGHBORS)) {
    for (const other of list) assert.ok(NEIGHBORS[other].includes(code as never), `${code} and ${other}`)
  }
  assert.equal(moveWords(10, 2000), "About the same")
  assert.equal(moveWords(-40, 2000), "About the same")
  assert.equal(moveWords(-230, 2000), "About $230 less a year")
  const fromIndiana = stateFigures(catalog, "OH").neighbors.find((row) => row.code === "IN")!
  assert.equal(moveWords(fromIndiana.move.delta, fromIndiana.move.current.likely), "About the same")
})

test("state page buttons: the visitor's own car in that state, and the cheapest cars for a teen there", () => {
  const oh = stateFigures(catalog, "OH")
  const whatIf = decodeShareSearch(oh.whatIfHref)
  assert.ok(whatIf.status === "ok" && whatIf.via === "state" && whatIf.scenario.state === "OH" && whatIf.next?.age === "16-18")
  const compare = decodeShareSearch(oh.compareHref)
  assert.ok(compare.status === "ok" && compare.via === "page" && compare.scenario.age === "16-18" && compare.teenOnParentPolicy)
  assert.deepEqual(
    compare.status === "ok" ? compare.cars?.map((car) => car.model) : [],
    oh.teenCars.slice(0, TEEN_TOP).map((item) => item.car.pick.model),
  )
  assert.doesNotMatch(oh.whatIfHref + oh.compareHref, /anchor=|price=|yearly=/)
})

// ---------------------------------------------------------------------------
// Car pages

/**
 * Regression guard for how much of each rendered car page is its own, with
 * every dollar amount masked so numbers alone can't carry a page. Measured on
 * the page's car-specific text: the rendered article without the elements
 * marked `data-shared` (template every car page shows on purpose: headings,
 * coverage names and helper text, the fixed sentence of the price
 * explanation, the 45-year-old note, table captions and headers, buttons).
 *
 * - `words`: an absolute floor on car-specific text per page, so marking
 *   more text as shared can't make a thin page pass. Set just under the
 *   lowest page when it was added (mazda-cx-50, 751 words, November 2026).
 * - `page`: the share of a page's five-word runs found on no other car page.
 *   Set just under the lowest page (mazda-cx-50, 19.0%, November 2026). The
 *   old 38% floor was set against pages that repeated the car's name in
 *   nearly every label ("for the Legacy", "(Subaru Legacy)"), so it measured
 *   repetition, not substance; that repetition is gone on purpose. Raise this
 *   floor with real per-car content, never by repeating the car's name.
 * - `jaccard`: no two car pages may overlap more than this, except the pairs
 *   in CAR_OVERLAP_ALLOWED. Any new pair over the cap fails.
 */
export const RENDERED_CAR_FLOOR = { page: 0.18, jaccard: 0.42, words: 740 } as const

/**
 * Car pages known to overlap more than the cap on car-specific text, with
 * their overlap when listed (November 2026). Not near-twin models, mostly:
 * the generated sentences come out identical when two cars have similar
 * numbers, and that template prose is a tracked issue to fix. A listed pair
 * fails if its overlap rises, and must be removed from the list once it
 * drops under the cap, so the list only shrinks.
 */
export const CAR_OVERLAP_ALLOWED: Readonly<Record<string, number>> = {
}

/** "a / b" with the two slugs in alphabetical order, so a pair has one name. */
export function carPairKey(left: string, right: string): string {
  return [left, right].sort().join(" / ")
}

test("rendered car pages stay their own, with dollar amounts masked", async () => {
  if (!MODELS_ENABLED) return
  const pages: { id: string; text: string }[] = []
  for (const { slug } of carParams()) {
    const element = await CarPage({ params: Promise.resolve({ slug }) } as never)
    pages.push({ id: slug, text: maskDollars(visibleText(withoutShared(renderToStaticMarkup(element)))) })
  }
  const report = uniqueness(pages)
  const lowest = [...report.pages].sort((left, right) => left.unique - right.unique)[0]
  const closest = [...report.pages].sort((left, right) => right.maxJaccard - left.maxJaccard)[0]
  const fewest = [...pages].sort((left, right) => left.text.split(/\s+/).length - right.text.split(/\s+/).length)[0]
  console.log(
    `rendered car pages, car-specific text, dollars masked: median ${(report.medianUnique * 100).toFixed(1)}%, lowest ${lowest.id} ${(lowest.unique * 100).toFixed(1)}%, max overlap ${carPairKey(closest.id, closest.closest)} ${report.maxJaccard.toFixed(3)}, fewest words ${fewest.id} ${fewest.text.split(/\s+/).length}`,
  )
  for (const page of pages) {
    const words = page.text.split(/\s+/).length
    assert.ok(words >= RENDERED_CAR_FLOOR.words, `${page.id}: ${words} car-specific words`)
  }
  for (const page of report.pages) {
    assert.ok(page.unique >= RENDERED_CAR_FLOOR.page, `${page.id}: ${page.unique.toFixed(3)} of its five-word runs are its own`)
  }
  // Every pair, not just each page's closest: a page can overlap two others over the cap.
  const sets = pages.map((page) => ({ id: page.id, set: shingles(page.text) }))
  const over = new Map<string, number>()
  for (let i = 0; i < sets.length; i += 1) {
    for (let j = i + 1; j < sets.length; j += 1) {
      const value = jaccard(sets[i].set, sets[j].set)
      if (value > RENDERED_CAR_FLOOR.jaccard) over.set(carPairKey(sets[i].id, sets[j].id), value)
    }
  }
  for (const [pair, value] of over) {
    const allowed = CAR_OVERLAP_ALLOWED[pair]
    assert.ok(allowed !== undefined, `${pair}: overlap ${value.toFixed(3)} is over ${RENDERED_CAR_FLOOR.jaccard} and not on the list`)
    assert.ok(value <= allowed + 0.0005, `${pair}: overlap rose from ${allowed} to ${value.toFixed(3)}`)
  }
  for (const pair of Object.keys(CAR_OVERLAP_ALLOWED)) {
    assert.ok(over.has(pair), `${pair} is now under the cap: remove it from CAR_OVERLAP_ALLOWED`)
  }
  // The text measured is the page's own words, not its markup or structured data.
  assert.doesNotMatch(pages[0].text, /<|schema\.org|\$\d/)
})

test("noindex is a deliberate choice per car, never automatic", async () => {
  const flagged = noindexCarSlugs(catalog)
  for (const page of carPages(catalog)) assert.equal(flagged.has(page.slug), page.noindex, page.slug)
  if (!MODELS_ENABLED) return
  // The RAV4 Prime was noindexed automatically once; it's indexed now.
  assert.equal(flagged.has("toyota-rav4-prime"), false)
  const metadata = await carMetadata({ params: Promise.resolve({ slug: "toyota-rav4-prime" }) } as never)
  assert.equal(metadata.robots, undefined)
})

test("a car's lead never contradicts its own numbers", () => {
  for (const page of carPages(catalog)) {
    const f = carFigures(catalog, page.slug)!
    const vs = vsAverageWords(f)
    const because = becauseWords(f)
    if (!vs.startsWith("about the same")) {
      assert.doesNotMatch(because, /close to an average|even out/, `${page.slug}: "${vs}" but "${because}"`)
      const up = vs.includes("more than")
      if (because.startsWith("because of")) assert.match(because, up ? /higher|more|pricier/ : /lower|fewer|less|cheaper/, page.slug)
    }
    assert.doesNotMatch(carMainText(f), /\$\d+ (more|less) than the average passenger vehicle in that model year range: its losses/, page.slug)
  }
})

test("car pages: model years, versions, and similar cars from the same segment", () => {
  if (!MODELS_ENABLED) return
  const rav4 = carFigures(catalog, "toyota-rav4")!
  assert.ok(rav4.years.length >= 3, "a used RAV4 table")
  assert.ok(rav4.years[0].adult.likely > rav4.years.at(-1)!.adult.likely, "older is cheaper")
  const similar = [...rav4.similar.cheaper, ...rav4.similar.pricier].map((car) => car.slug)
  for (const slug of similar) assert.equal(carFigures(catalog, slug)!.page.segment, rav4.page.segment, slug)
  assert.ok(!similar.includes("volkswagen-atlas") && !similar.includes("kia-telluride"))
  const content = carContent(rav4)
  assert.doesNotMatch(content.title, /\d{4}/, "no year in the title")
  assert.match(content.lead, /2024/, "the year is in the body")
})

test("the national start is NAIC's countrywide figure, brought up to today like a state's", () => {
  const start = nationalTypicalStart(DEFAULT_SCENARIO)
  const trend = FACTOR_BUNDLE.typicalStart.trend
  assert.equal(start.untrendedAnnual, countrywideBaseline().annual)
  assert.ok(Math.abs(start.annual - (countrywideBaseline().annual * trend.latestValue) / trend.baseValue) <= 1)
})

test("the teen guide answers from the numbers, and never names one winner in a tie", () => {
  const lead = teenCarsLead(catalog)
  if (MODELS_ENABLED) {
    assert.match(lead, /^Of 33 popular first cars, SUVs, and trucks, the 2022 Subaru /)
    assert.doesNotMatch(lead, /without claims results/)
  } else {
    assert.match(lead, /tie for the least/)
  }
})

test("state pages name cars that round to the same price, and only blame missing claims data when it's missing", () => {
  let tiedPages = 0
  for (const f of ALL_STATES) {
    const summary = teenCarsSummary(f)
    if (MODELS_ENABLED) assert.doesNotMatch(summary, /Without claims results/, f.code)
    if (tiedAtTop(f.teenCars) >= 2) {
      tiedPages += 1
      if (MODELS_ENABLED) assert.match(summary, /come out the same, the least of the 33/, f.code)
    }
  }
  if (MODELS_ENABLED) assert.ok(tiedPages > 0, "some states round the cheapest cars to the same $10")
})

test("every state page and every indexable car page has at least 3 inbound links from other sitemap pages", async () => {
  const rendered: { path: string; html: string }[] = [
    { path: "/", html: renderToStaticMarkup(HomePage()) },
    { path: "/states", html: renderToStaticMarkup(StatesIndexPage()) },
    { path: "/guides", html: renderToStaticMarkup(GuidesPage()) },
    { path: "/guides/adding-a-teen-driver", html: renderToStaticMarkup(TeenCostGuide()) },
    { path: "/guides/cheapest-cars-to-insure-for-teens", html: renderToStaticMarkup(TeenCarsGuide()) },
  ]
  if (MODELS_ENABLED) {
    rendered.push({ path: "/cars", html: renderToStaticMarkup(CarsIndexPage()) })
  }
  const noindex = noindexCarSlugs(catalog)
  for (const { state } of stateParams()) {
    rendered.push({
      path: `/states/${state}`,
      html: renderToStaticMarkup(await StatePage({ params: Promise.resolve({ state }) } as never)),
    })
  }
  if (MODELS_ENABLED) {
    for (const { slug } of carParams()) {
      if (noindex.has(slug)) continue
      rendered.push({
        path: `/cars/${slug}`,
        html: renderToStaticMarkup(await CarPage({ params: Promise.resolve({ slug }) } as never)),
      })
    }
  }
  const inbound = new Map<string, Set<string>>()
  for (const page of rendered) {
    const hrefs = new Set([...page.html.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]))
    for (const target of hrefs) {
      if (target === page.path) continue
      const set = inbound.get(target) ?? new Set<string>()
      set.add(page.path)
      inbound.set(target, set)
    }
  }
  for (const { state } of stateParams()) {
    const path = `/states/${state}`
    const count = inbound.get(path)?.size ?? 0
    assert.ok(count >= 3, `${path} has only ${count} inbound links from other sitemap pages`)
  }
  if (MODELS_ENABLED) {
    for (const { slug } of carParams()) {
      if (noindex.has(slug)) continue
      const path = `/cars/${slug}`
      const count = inbound.get(path)?.size ?? 0
      assert.ok(count >= 3, `${path} has only ${count} inbound links from other sitemap pages`)
    }
  }
})

// ---------------------------------------------------------------------------
// Sitemap, social images, structured data, titles

test("the sitemap lists every indexable page once, with a real date that reflects data and content revisions", async () => {
  const entries = sitemapEntries(catalog)
  assert.equal(entries[0]?.url, "https://notaquote.fyi")
  const homeMod = (await import("../app/page")) as { metadata: Metadata }
  assert.equal(homeMod.metadata.alternates?.canonical, entries[0]?.url, "home page canonical and sitemap URL must agree")
  const toPath = (url: string) => url.replace("https://notaquote.fyi", "") || "/"
  const urls = entries.map((entry) => toPath(entry.url))
  assert.equal(new Set(urls).size, urls.length, "a page is listed twice")
  const byPath = new Map(entries.map((entry) => [toPath(entry.url), entry.lastModified]))
  const today = todayIso()
  const factorVersionDate = factorBundle.version.replace(/^factors-/, "")
  assert.ok(isIsoDate(factorVersionDate), `factor bundle version ${factorBundle.version} has no date stamp`)
  assert.ok(DATA_DATES.factors >= factorBundle.checkedOn)
  assert.ok(DATA_DATES.factors >= factorVersionDate, "lastmod data dates must follow the factor bundle version, not only checkedOn")
  for (const entry of entries) {
    assert.ok(isIsoDate(entry.lastModified), `invalid date ${entry.lastModified} for ${entry.url}`)
    assert.ok(entry.lastModified <= today, `${entry.url} has future lastModified ${entry.lastModified} (> ${today})`)
    assert.ok(entry.lastModified >= DATA_DATES.sources, `${entry.url} lastModified ${entry.lastModified} is older than base data`)
    assert.ok(!/opengraph-image|\/api\/|llms/.test(toPath(entry.url)), `${entry.url} is not an indexable page`)
  }
  assert.equal(byPath.get("/"), HOME_UPDATED)
  assert.ok(HOME_UPDATED >= HOME_CONTENT_UPDATED)
  assert.ok(HOME_UPDATED >= ENGINE_UPDATED)
  assert.equal(byPath.get("/states"), STATE_PAGES_UPDATED)
  assert.ok(STATE_PAGES_UPDATED >= STATE_PAGES_CONTENT_UPDATED)
  assert.ok(STATE_PAGES_UPDATED >= ENGINE_UPDATED && STATE_PAGES_UPDATED >= DATA_DATES.stateRules)
  assert.equal(byPath.get("/guides"), GUIDES_UPDATED)
  assert.ok(GUIDES_UPDATED >= GUIDES_CONTENT_UPDATED)
  const listed = new Set(urls)
  const expected = new Set<string>()
  for (const path of staticPagePaths()) {
    if (path === "/cars" && carPages(catalog).length === 0) continue
    expected.add(path)
  }
  for (const { state } of stateParams()) {
    expected.add(`/states/${state}`)
    assert.ok(listed.has(`/states/${state}`), state)
    assert.equal(byPath.get(`/states/${state}`), STATE_PAGES_UPDATED, state)
  }
  const noindex = noindexCarSlugs(catalog)
  for (const { slug } of carParams()) {
    assert.equal(listed.has(`/cars/${slug}`), !noindex.has(slug), slug)
    if (!noindex.has(slug)) {
      expected.add(`/cars/${slug}`)
      assert.equal(byPath.get(`/cars/${slug}`), CAR_PAGES_UPDATED, slug)
      assert.ok(CAR_PAGES_UPDATED >= CAR_PAGES_CONTENT_UPDATED)
      assert.ok(CAR_PAGES_UPDATED >= ENGINE_UPDATED)
    }
  }
  for (const guide of GUIDES) {
    expected.add(guide.path)
    assert.ok(listed.has(guide.path), guide.path)
    assert.equal(byPath.get(guide.path), guideModified(guide), guide.path)
  }
  assert.equal(listed.has("/cars"), carPages(catalog).length > 0)
  if (carPages(catalog).length > 0) {
    expected.add("/cars")
    assert.equal(byPath.get("/cars"), CAR_PAGES_UPDATED)
  }
  assert.ok(!listed.has("/llms.txt") && !listed.has("/llms-full.txt"))
  for (const path of expected) {
    assert.ok(listed.has(path), `${path} is missing from the sitemap`)
  }
  for (const path of listed) {
    assert.ok(expected.has(path), `${path} is in the sitemap but is not an indexable page`)
  }
})

/** "/sources" for src/app/sources/page.tsx; dynamic segments are skipped. */
function staticPagePaths(dir = join(process.cwd(), "src/app"), prefix = ""): string[] {
  const paths: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      if (name.startsWith("[") || name.startsWith("(") || name === "api") continue
      paths.push(...staticPagePaths(full, `${prefix}/${name}`))
    } else if (name === "page.tsx") {
      paths.push(prefix || "/")
    }
  }
  return paths
}

/** Header `source` for each opengraph-image.tsx: "/states/:state/opengraph-image". */
function ogImageHeaderSources(dir = join(process.cwd(), "src/app"), prefix = ""): string[] {
  const paths: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      const segment = name.startsWith("[") && name.endsWith("]") ? `:${name.slice(1, -1)}` : name
      paths.push(...ogImageHeaderSources(full, `${prefix}/${segment}`))
    } else if (name === "opengraph-image.tsx") {
      paths.push(`${prefix}/opengraph-image`)
    }
  }
  return paths
}

/** The title a browser tab and search result show: the layout adds " · NotAQuote.FYI" unless the title is absolute. */
function fullTitle(metadata: Metadata): string {
  const title = metadata.title
  if (typeof title === "string") return `${title} · ${SITE_NAME}`
  if (title && "absolute" in title && title.absolute) return title.absolute
  throw new Error("no title")
}

const STATIC_PAGES = [
  "page",
  "compare/page",
  "methodology/page",
  "sources/page",
  "privacy/page",
  "about/page",
  "disclaimer/page",
  "data-licenses/page",
  "what-we-dont-ask/page",
  "photo-credits/page",
  "corrections/page",
  "model-version/page",
  "states/page",
  "cars/page",
  "guides/page",
  "guides/adding-a-teen-driver/page",
  "guides/cheapest-cars-to-insure-for-teens/page",
]

function pageFileToPath(page: string): string {
  return page === "page" ? "/" : `/${page.replace(/\/page$/, "")}`
}

async function everyPageMetadata(): Promise<{ path: string; metadata: Metadata }[]> {
  const all: { path: string; metadata: Metadata }[] = []
  for (const page of STATIC_PAGES) {
    const mod = (await import(`../app/${page}`)) as { metadata: Metadata }
    all.push({ path: pageFileToPath(page), metadata: mod.metadata })
  }
  for (const { state } of stateParams()) all.push({ path: `/states/${state}`, metadata: await stateMetadata({ params: Promise.resolve({ state }) } as never) })
  for (const { slug } of carParams()) all.push({ path: `/cars/${slug}`, metadata: await carMetadata({ params: Promise.resolve({ slug }) } as never) })
  return all
}

test("every page has a unique title of at most 60 characters and a description of at most 155", async () => {
  const pages = await everyPageMetadata()
  const titles = pages.map((page) => fullTitle(page.metadata))
  assert.equal(new Set(titles).size, titles.length, "two pages share a title")
  for (const [index, page] of pages.entries()) {
    assert.ok(titles[index].length <= TITLE_MAX, `${page.path}: "${titles[index]}" is ${titles[index].length} characters`)
    const description = String(page.metadata.description ?? "")
    assert.ok(description.length > 50 && description.length <= DESCRIPTION_MAX, `${page.path}: description is ${description.length} characters`)
    assert.equal(page.metadata.alternates?.canonical, canonicalUrl(page.path), `${page.path} canonical must be its own address`)
  }
  // The answer goes in the title when it fits (the figure changes with each data refresh).
  assert.match(fullTitle(pages.find((page) => page.path === "/states/ohio")!.metadata), /^How much is car insurance in Ohio\? About \$[\d,]+ a year$/)
  assert.match(fullTitle(pages.find((page) => page.path === "/states/district-of-columbia")!.metadata), /^How much is car insurance in DC\? About \$[\d,]+ a year$/)
  // Car pages lead with the words people search, then the figure.
  assert.match(fullTitle(pages.find((page) => page.path === "/cars/ford-escape")!.metadata), /^\d{4} Ford Escape insurance cost: about \$[\d,]+ a year$/)
})

test("state page titles, H1s, and FAQs answer the cost question with figures from StateFigures", async () => {
  for (const f of ALL_STATES) {
    const metadata = await stateMetadata({ params: Promise.resolve({ state: f.slug }) } as never)
    const title = fullTitle(metadata)
    assert.ok(title.length <= TITLE_MAX, `${f.code}: "${title}" is ${title.length} chars`)
    assert.ok(title.includes(shortName(f.code)), `${f.code}: title "${title}" missing state name`)
    assert.match(title, /car insurance/i, `${f.code}: title "${title}" missing "car insurance"`)

    const h1 = stateHeading(f)
    assert.match(h1, /^How much is car insurance in /, `${f.code}: H1 "${h1}"`)

    const element = await StatePage({ params: Promise.resolve({ state: f.slug }) } as never)
    const html = renderToStaticMarkup(element)
    const visible = visibleText(html)
    assert.ok(visible.includes(h1), `${f.code}: rendered page missing H1`)

    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
    const faqLd = scripts.find((item) => item["@type"] === "FAQPage") as {
      "@type": string
      mainEntity: { "@type": string; name: string; acceptedAnswer: { "@type": string; text: string } }[]
    } | undefined
    assert.ok(faqLd, `${f.code}: missing FAQPage JSON-LD`)
    assert.deepEqual(faqLd, JSON.parse(jsonLdText(faqJsonLd(stateFaqs(f)))))
    assert.ok(faqLd.mainEntity.length >= 3, `${f.code}: fewer than 3 FAQ items`)

    const allowedDollars = stateFigureDollars(f)
    for (const entity of faqLd.mainEntity) {
      const answer = entity.acceptedAnswer.text
      assert.ok(visible.includes(entity.name), `${f.code}: FAQ question not in visible text: ${entity.name}`)
      assert.ok(visible.includes(answer), `${f.code}: FAQ answer not in visible text: ${answer}`)
      const dollarsInAnswer = answer.match(/\$[\d,]+(\.\d+)?/g) ?? []
      for (const amount of dollarsInAnswer) {
        assert.ok(allowedDollars.has(amount), `${f.code}: FAQ dollar figure ${amount} not found in StateFigures (${answer})`)
      }
    }
  }
})

test("state and car pages use their own social image, not the site's", async () => {
  // A page-level image would override the route's opengraph-image file, so these set none.
  const ohio = await stateMetadata({ params: Promise.resolve({ state: "ohio" }) } as never)
  assert.equal(ohio.openGraph && "images" in ohio.openGraph ? ohio.openGraph.images : undefined, undefined)
  assert.equal(ohio.twitter && "images" in ohio.twitter ? ohio.twitter.images : undefined, undefined)
  if (MODELS_ENABLED) {
    const rav4 = await carMetadata({ params: Promise.resolve({ slug: "toyota-rav4" }) } as never)
    assert.equal(rav4.openGraph && "images" in rav4.openGraph ? rav4.openGraph.images : undefined, undefined)
  }
  for (const page of ["page", "compare/page"]) {
    const mod = (await import(`../app/${page}`)) as { metadata: Metadata }
    assert.equal(mod.metadata.openGraph && "images" in mod.metadata.openGraph ? mod.metadata.openGraph.images : undefined, undefined, page)
  }
  // Pages without their own file name the site's image, since their openGraph replaces the parent's.
  const privacy = (await import("../app/privacy/page")) as { metadata: Metadata }
  assert.ok(privacy.metadata.openGraph && "images" in privacy.metadata.openGraph && privacy.metadata.openGraph.images)
})

test("structured data is valid JSON, and credits NAIC's figures to NAIC", () => {
  const home = JSON.parse(jsonLdText(homeJsonLd("A description"))) as Record<string, unknown>[]
  assert.equal(home.find((item) => item["@type"] === "WebSite")!.name, SITE_NAME)
  assert.equal(home.find((item) => item["@type"] === "WebApplication")!.applicationCategory, "FinanceApplication")

  const [rules, prices] = JSON.parse(jsonLdText(stateDatasetsJsonLd())) as Record<string, any>[] // eslint-disable-line @typescript-eslint/no-explicit-any
  assert.equal(rules["@type"], "Dataset")
  assert.equal(rules.license, "https://creativecommons.org/licenses/by/4.0/")
  assert.equal(rules.creator.name, "Bolewood Group, LLC")
  assert.equal(prices["@type"], "Dataset")
  assert.equal(prices.license, undefined, "we don't license NAIC's figures")
  assert.equal(prices.creator, undefined, "we didn't create NAIC's figures")
  assert.ok(prices.isBasedOn.some((source: { url?: string }) => source.url?.includes("naic.org")))
  for (const item of [rules, prices]) {
    assert.ok(item.name && item.description.length > 50 && item.distribution[0].contentUrl.endsWith(".json"))
    assert.match(item.dateModified, /^\d{4}-\d{2}-\d{2}$/)
  }
  const crumbs = JSON.parse(jsonLdText(breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Ohio", path: "/states/ohio" }])))
  assert.equal(crumbs.itemListElement[1].item, "https://notaquote.fyi/states/ohio")
  assert.doesNotMatch(jsonLdText({ name: "</script><script>alert(1)</script>" }), /</)
})

test("state and car pages emit matching visible <time> and WebPage JSON-LD dateModified", async () => {
  const ohioHtml = renderToStaticMarkup(await StatePage({ params: Promise.resolve({ state: "ohio" }) } as never))
  assert.ok(ohioHtml.includes(`<time dateTime="${STATE_PAGES_UPDATED}">`))
  const ohioScripts = [...ohioHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
  const ohioWebPage = ohioScripts.find((item) => item["@type"] === "WebPage") as { dateModified?: string; url?: string } | undefined
  assert.ok(ohioWebPage, "Ohio state page missing WebPage JSON-LD")
  assert.equal(ohioWebPage.dateModified, STATE_PAGES_UPDATED)
  assert.equal(ohioWebPage.url, "https://notaquote.fyi/states/ohio")

  if (MODELS_ENABLED) {
    const rav4Html = renderToStaticMarkup(await CarPage({ params: Promise.resolve({ slug: "toyota-rav4" }) } as never))
    assert.ok(rav4Html.includes(`<time dateTime="${CAR_PAGES_UPDATED}">`))
    const rav4Scripts = [...rav4Html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
    const rav4WebPage = rav4Scripts.find((item) => item["@type"] === "WebPage") as { dateModified?: string; url?: string } | undefined
    assert.ok(rav4WebPage, "RAV4 car page missing WebPage JSON-LD")
    assert.equal(rav4WebPage.dateModified, CAR_PAGES_UPDATED)
    assert.equal(rav4WebPage.url, "https://notaquote.fyi/cars/toyota-rav4")
  }
})

test("indefinite articles (a vs an) match vowel and consonant sounds across car and state pages", () => {
  assert.equal(articleFor("Audi Q5"), "an")
  assert.equal(articleFor("Acura MDX"), "an")
  assert.equal(articleFor("Acura RDX"), "an")
  assert.equal(articleFor("Acura Integra"), "an")
  assert.equal(articleFor("F-150"), "an")
  assert.equal(articleFor("Honda Civic"), "a")
  assert.equal(articleFor("Hyundai Ioniq 5"), "a")
  assert.equal(articleFor("2024 Audi Q5"), "a")

  if (MODELS_ENABLED) {
    for (const page of carPages(catalog)) {
      const c = carContent(carFigures(catalog, page.slug)!)
      for (const text of [c.title, c.description, c.lead, c.teenHeading, c.statesHeading, carMainText(carFigures(catalog, page.slug)!)]) {
        assert.doesNotMatch(text, /\ba (Acura|Audi|Infiniti|Outback|Odyssey|Outlander|Equinox|Escape|Explorer|Expedition|Escalade|Elantra|Enclave|Encore|Envista|Impreza|Integra|Ioniq|ID\.4|Atlas|Ascent|Acadia|Accord|Altima|F-150|HR-V|MDX|NX|RDX|RX|X3|X5)\b/i, `${page.slug}: "${text}"`)
        assert.doesNotMatch(text, /\ban (Ford|Honda|Hyundai|Toyota|Subaru|Chevrolet|Nissan|Kia|BMW|Jeep|Lexus|Mazda|Mercedes|Ram|Tesla|Volkswagen|GMC|Buick|Cadillac|Chrysler|Dodge|Mitsubishi|202\d)\b/i, `${page.slug}: "${text}"`)
      }
    }
  }
  for (const f of ALL_STATES) {
    const text = stateMainText(f)
    assert.doesNotMatch(text, /\ba (Alabama|Alaska|Arizona|Arkansas|Idaho|Illinois|Indiana|Iowa|Ohio|Oklahoma|Oregon)\b/i, f.code)
    assert.doesNotMatch(text, /\ban Utah\b/i, f.code)
  }
})

test("preview *.vercel.app hosts receive X-Robots-Tag: noindex, and robots.txt allows / with the canonical sitemap", async () => {
  assert.ok(nextConfig.headers, "nextConfig.headers is defined")
  const headerRules = await nextConfig.headers()
  const vercelNoindex = headerRules.find((rule) =>
    rule.has?.some((cond) => cond.type === "header" && cond.key === "host" && cond.value?.includes("vercel\\.app")),
  )
  assert.ok(vercelNoindex, "missing *.vercel.app header rule")
  assert.equal(vercelNoindex.source, "/:path*")
  assert.ok(vercelNoindex.headers.some((h) => h.key.toLowerCase() === "x-robots-tag" && h.value === "noindex"))

  const r = robots()
  assert.equal(r.sitemap, "https://notaquote.fyi/sitemap.xml")
  const rules = Array.isArray(r.rules) ? r.rules[0] : r.rules
  assert.equal(rules?.allow, "/")
  assert.equal(rules?.disallow, "/api/")
  const disallows = [rules?.disallow].flat()
  assert.ok(!disallows.some((path) => String(path).includes("opengraph-image")), "social-card images must stay fetchable")
})

test("the API, llms-full.txt, and social-card images answer noindex on every host; pages and llms.txt don't", async () => {
  const headerRules = await nextConfig.headers!()
  const everywhere = headerRules.filter(
    (rule) => !rule.has && rule.headers.some((h) => h.key.toLowerCase() === "x-robots-tag" && h.value === "noindex"),
  )
  const sources = new Set(everywhere.map((rule) => rule.source))
  const ogSources = ogImageHeaderSources()
  for (const source of ["/api/:path*", "/llms-full.txt", ...ogSources]) {
    assert.ok(sources.has(source), `missing noindex rule for ${source}`)
  }
  // Nothing broader: a rule like "/:path*" without a host condition would take the whole site out of search.
  for (const source of sources) {
    assert.ok(source.startsWith("/api/") || source === "/llms-full.txt" || source.includes("opengraph-image"), source)
  }
})

test("the sitemap dates the source, license, method, and disclaimer pages by their own last revision", () => {
  const byPath = new Map(sitemapEntries(catalog).map((entry) => [entry.url.replace("https://notaquote.fyi", "") || "/", entry.lastModified]))
  for (const path of ["/sources", "/data-licenses"]) assert.equal(byPath.get(path), SOURCES_UPDATED, path)
  assert.ok(SOURCES_UPDATED >= SOURCES_CONTENT_UPDATED)
  assert.equal(byPath.get("/methodology"), METHODOLOGY_UPDATED)
  assert.ok(METHODOLOGY_UPDATED >= METHODOLOGY_CONTENT_UPDATED)
  assert.equal(byPath.get("/disclaimer"), DISCLAIMER_UPDATED)
  assert.ok(DISCLAIMER_UPDATED >= DISCLAIMER_CONTENT_UPDATED)
})

test("shared text is left out of the measure by its markup, nothing else", () => {
  const html = '<div><p>Kept one.</p><p data-shared=""><span>Gone <b>too</b></span></p><span data-shared="">gone</span><p>Kept two.</p></div>'
  assert.equal(visibleText(withoutShared(html)), "Kept one. Kept two.")
})
