import assert from "node:assert/strict"
import test from "node:test"
import { SERVER_CATALOG } from "./agent-catalog"
import { carFigures, carPages, MODELS_ENABLED } from "./car-pages"
import {
  HLDI_ORG,
  HLDI_PUBLISHES,
  HLDI_RATING_BANDS,
  hldiDataLine,
  hldiReportDates,
  hldiShortLine,
  hldiPercentWords,
  hldiRating,
  hldiReport,
  priceMeaning,
  shareCounted,
  shareWords,
} from "./hldi"
import { carContent } from "./car-content"

test("HLDI's five ratings, with the official cutoffs at their edges", () => {
  assert.equal(HLDI_RATING_BANDS.length, 5)
  assert.equal(hldiRating(69), "Substantially better than average")
  assert.equal(hldiRating(69.9), "Substantially better than average")
  assert.equal(hldiRating(70), "Better than average")
  assert.equal(hldiRating(79), "Better than average")
  assert.equal(hldiRating(79.9), "Better than average")
  assert.equal(hldiRating(80), "Average")
  assert.equal(hldiRating(120), "Average")
  assert.equal(hldiRating(120.9), "Average")
  assert.equal(hldiRating(121), "Worse than average")
  assert.equal(hldiRating(130), "Worse than average")
  assert.equal(hldiRating(130.9), "Worse than average")
  assert.equal(hldiRating(131), "Substantially worse than average")
  // Old provisional edges no longer apply.
  assert.equal(hldiRating(50), "Substantially better than average")
  assert.equal(hldiRating(51), "Substantially better than average")
  assert.equal(hldiRating(122), "Worse than average")
  assert.equal(hldiRating(149), "Substantially worse than average")
  assert.equal(hldiRating(150), "Substantially worse than average")
})

test("HLDI's percent is 100 minus the index; injury results are how often claims are filed", () => {
  assert.equal(hldiPercentWords(79), "21% better than average")
  assert.equal(hldiPercentWords(130), "30% worse than average")
  assert.equal(hldiPercentWords(100), "the same as average")
  assert.equal(hldiPercentWords(76, "frequency"), "filed 24% less often than average")
  assert.equal(hldiPercentWords(110, "frequency"), "filed 10% more often than average")
})

test("the share we count, in words", () => {
  assert.equal(shareWords(0.373), "about 40%")
  assert.equal(shareWords(0.513), "about half")
  assert.equal(shareWords(0.34), "about a third")
  assert.equal(shareCounted(94, 83.93)?.toFixed(3), "0.373")
  assert.equal(shareCounted(99, 99.5), null, "too close to average to say")
})

test("the Subaru Legacy: HLDI's ratings, then 16% → 6% and 21% → 11%", { skip: !MODELS_ENABLED }, () => {
  const f = carFigures(SERVER_CATALOG, "subaru-legacy")!
  const report = hldiReport(f.page.relativity)!
  assert.equal(report.modelYears, "2022–24")
  assert.deepEqual(
    report.rows.map((row) => [row.key, row.index, row.rating]),
    [
      ["collision", 79, "Better than average"],
      ["comprehensive", 96, "Average"],
      ["propertyDamage", 82, "Average"],
      ["bodilyInjury", 76, "Better than average"],
    ],
  )
  const meaning = priceMeaning(f.page.relativity, "the Legacy", f.parts)!
  assert.equal(Math.round(100 - meaning.damage.hldi), 16)
  assert.equal(Math.round(100 - meaning.damage.ours), 6)
  assert.equal(Math.round(100 - meaning.liability.hldi), 21)
  assert.equal(Math.round(100 - meaning.liability.ours), 11)
  assert.equal(meaning.damage.shareText, "about 40%")
  assert.equal(meaning.liability.shareText, "about half")
  assert.match(meaning.paragraph, /weighted about 71% and 29%/)
  assert.match(meaning.paragraph, /the Legacy comes out about 16% better than average\. We count about 40% of that difference, so the part of the bill that fixes the car is about 6% less than average: about \$900 a year vs \$950\./)
  assert.match(meaning.paragraph, /combine to about 21% better than average\. We count about half, so that part is about 11% less: \$880 a year vs \$990\./)
})

test("every car page's explanation reads cleanly and agrees with its own dollars", { skip: !MODELS_ENABLED }, () => {
  for (const page of carPages(SERVER_CATALOG)) {
    const f = carFigures(SERVER_CATALOG, page.slug)!
    const report = hldiReport(f.page.relativity)
    assert.ok(report && report.rows.length >= 1, `${page.slug}: HLDI rows`)
    const meaning = priceMeaning(f.page.relativity, "this car", f.parts)!
    assert.doesNotMatch(meaning.paragraph, /NaN|Infinity|undefined|\b0% (better|worse|less|more)/, page.slug)
    for (const side of [meaning.damage, meaning.liability]) {
      if (side.share !== null) assert.ok(side.share > 0 && side.share <= 1.2, `${page.slug}: share ${side.share}`)
    }
    // Our percent is the same one the dollars show (the rest of the bill is the same for both cars).
    const ownCar = (1 - f.parts.car.ownCar / f.parts.average.ownCar) * 100
    const liability = (1 - f.parts.car.liability / f.parts.average.liability) * 100
    assert.ok(Math.abs(ownCar - (100 - meaning.damage.ours)) < 1, `${page.slug}: damage ${ownCar} vs ${100 - meaning.damage.ours}`)
    assert.ok(Math.abs(liability - (100 - meaning.liability.ours)) < 1, `${page.slug}: liability ${liability} vs ${100 - meaning.liability.ours}`)
  }
})

test("a car HLDI publishes without an injury figure says so instead of claiming a combination", { skip: !MODELS_ENABLED }, () => {
  const f = carFigures(SERVER_CATALOG, "toyota-tacoma")!
  assert.equal(hldiReport(f.page.relativity)!.rows.some((row) => row.key === "bodilyInjury"), false)
  const meaning = priceMeaning(f.page.relativity, "the Tacoma", f.parts)!
  assert.match(meaning.paragraph, /HLDI publishes damage to others' property but not injury claims to others for the Tacoma/)
  assert.doesNotMatch(meaning.paragraph, /injury claims to others combine/)
})

test("the What-if panel's short form: HLDI's line, then ours", { skip: !MODELS_ENABLED }, () => {
  const f = carFigures(SERVER_CATALOG, "subaru-legacy")!
  assert.equal(
    hldiShortLine(hldiReport(f.page.relativity)!),
    "crash repairs 21% better than average, non-crash damage 4% better, damage to others' property 18% better, and injury claims to others filed 24% less often",
  )
  assert.equal(
    priceMeaning(f.page.relativity, "it", null)!.short,
    "We estimate the part of the bill that fixes the car is about 6% less than average, and the liability part is about 11% less than average.",
  )
})

test("the sources page gives each report's real retrieved date, and no publication date we don't know", () => {
  const dates = hldiReportDates()
  const newest = dates[0]
  assert.equal(newest.modelYears, "2022–24")
  assert.equal(newest.retrieved, "2026-09-22", "sources.json: the 2022–24 report")
  assert.ok(dates.slice(1).every((report) => report.retrieved === "2026-10-26"), "the older reports, fetched for PR #13")
  assert.ok(dates.every((report) => report.published === null), "no publication dates until HLDI confirms them")
  assert.equal(
    hldiDataLine(),
    "HLDI data through 2022–24 models. We retrieved the 2022–24 report on September 22, 2026 and the 2006–08 through 2021–23 reports on October 26, 2026. HLDI's online tables don't show when each report was published, so we don't list publication dates yet.",
  )
})

test("a luxury make says our own adjustment moves the number, not HLDI's results", { skip: !MODELS_ENABLED }, () => {
  const f = carFigures(SERVER_CATALOG, "tesla-model-y")!
  assert.notEqual(f.page.relativity.valueTier, "none")
  const meaning = priceMeaning(f.page.relativity, "the Model Y", f.parts)!
  assert.match(meaning.short, /including our adjustment for luxury makes, fitted to published prices/)
  assert.match(meaning.paragraph, /Published prices for luxury makes like this one run higher than their loss results alone suggest/)
  assert.doesNotMatch(meaning.paragraph, /don't measure/)
})

test("the Legacy page shows HLDI's chips: better, average, average, better", { skip: !MODELS_ENABLED }, async () => {
  const { renderToStaticMarkup } = await import("react-dom/server")
  const CarPage = (await import("../app/cars/[slug]/page")).default
  const html = renderToStaticMarkup(await CarPage({ params: Promise.resolve({ slug: "subaru-legacy" }) } as never))
  const list = html.slice(html.indexOf('data-testid="car-hldi"'), html.indexOf("</ul>", html.indexOf('data-testid="car-hldi"')))
  const chips = [...list.matchAll(/data-rating="([^"]+)"/g)].map((match) => match[1])
  assert.deepEqual(chips, ["Better than average", "Average", "Average", "Better than average"])
  // The words are inside each chip, and HLDI's percent sits next to it.
  assert.match(list, /data-rating="Better than average"[^>]*>Better than average<\/span>/)
  assert.match(list, /21% better than average/)
  // One legend, with all six levels.
  assert.equal(html.split('data-testid="hldi-legend"').length - 1, 1)
  assert.equal([...html.matchAll(/data-testid="hldi-legend"[\s\S]*?<\/div>/g)][0][0].split("data-rating=").length - 1, 6)
})

test("a coverage HLDI doesn't publish shows an Insufficient data chip", { skip: !MODELS_ENABLED }, async () => {
  const { renderToStaticMarkup } = await import("react-dom/server")
  const CarPage = (await import("../app/cars/[slug]/page")).default
  const html = renderToStaticMarkup(await CarPage({ params: Promise.resolve({ slug: "toyota-tacoma" }) } as never))
  const list = html.slice(html.indexOf('data-testid="car-hldi"'), html.indexOf("</ul>", html.indexOf('data-testid="car-hldi"')))
  const chips = [...list.matchAll(/data-rating="([^"]+)"/g)].map((match) => match[1])
  assert.equal(chips.length, 4)
  assert.equal(chips[3], "Insufficient data")
})

test("the legend's note on 'Average' follows the cutoffs", async () => {
  const { averageBandNote } = await import("./hldi")
  assert.equal(averageBandNote(), "HLDI rates results within about 20% of average as “Average.”")
  const other = HLDI_RATING_BANDS.map((band) => (band.rating === "Better than average" ? { ...band, below: 69 } : band))
  assert.equal(averageBandNote(other), "HLDI rates results from about 30% better to about 20% worse than average as “Average.”")
})

test("the Legacy Why section names injury claims to others, and lists every comparison car", { skip: !MODELS_ENABLED }, async () => {
  const f = carFigures(SERVER_CATALOG, "subaru-legacy")!
  const content = carContent(f)
  assert.match(content.hldi!.intro, /76 for injury claims to others/)
  assert.deepEqual(
    content.hldi!.rows.map((row) => row.peers),
    [
      "best of the 9 midsize four-door cars we compare",
      "4th best of the 9 midsize four-door cars we compare",
      "best of the 9 midsize four-door cars we compare",
      "best of the 8 midsize four-door cars we compare that have this result (one of the 9 has none)",
    ],
  )
  assert.equal(content.similarHeading, "The 9 midsize four-door cars we compare")
  assert.equal(content.similar.length, 9)
  assert.deepEqual(
    content.similar.map((car) => car.slug),
    [
      null,
      "hyundai-ioniq-6",
      "volkswagen-jetta",
      "honda-accord",
      "toyota-camry",
      "hyundai-sonata",
      "chevrolet-malibu",
      "kia-k5",
      "nissan-altima",
    ],
  )
})

test("methodology and About use HLDI's requested description", async () => {
  const { createElement } = await import("react")
  const { renderToStaticMarkup } = await import("react-dom/server")
  const MethodologyPage = (await import("../app/methodology/page")).default
  const AboutPage = (await import("../app/about/page")).default
  const decode = (html: string) => html.replace(/&#x27;|&apos;|&#39;/g, "'")
  const methodology = decode(renderToStaticMarkup(createElement(MethodologyPage)))
  const about = decode(renderToStaticMarkup(createElement(AboutPage)))
  for (const html of [methodology, about]) {
    assert.match(html, new RegExp(HLDI_ORG.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    assert.match(html, new RegExp(HLDI_PUBLISHES.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    assert.doesNotMatch(html, /insurance-industry research group/)
    assert.doesNotMatch(html, /how much insurers pay out/)
  }
  assert.match(methodology, /When HLDI doesn't publish results for a vehicle model/)
  assert.doesNotMatch(methodology, /When HLDI doesn't publish a model,/)
})
