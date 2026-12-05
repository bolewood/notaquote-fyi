/**
 * How we explain the Highway Loss Data Institute's (HLDI's) results, in
 * HLDI's own words first and then what we do with them. HLDI asked that the
 * site either match their published results or plainly explain why it looks
 * different. So every explanation here is built from
 * the same values the engine uses (src/lib/factor-engine.ts); nothing is
 * typed in by hand. This file only explains; it never changes a price.
 */
import { FACTOR_BUNDLE, type VehicleRelativity } from "./factor-engine"
import { estimateDollars, longDate } from "./format"

// ---------------------------------------------------------------------------
// Ratings

/** HLDI's five rating levels, best first. */
export const HLDI_RATINGS = [
  "Substantially better than average",
  "Better than average",
  "Average",
  "Worse than average",
  "Substantially worse than average",
] as const

export type HldiRating = (typeof HLDI_RATINGS)[number]

/**
 * HLDI's official bands for relative loss results (100 = average). Each
 * `below` is exclusive: under 70 is substantially better, 70 to under 80
 * better, 80 to under 121 average, 121 to under 131 worse, 131 and above
 * substantially worse. So 120.x is average and 121 is worse.
 */
export const HLDI_RATING_BANDS: readonly { below: number; rating: HldiRating }[] = [
  { below: 70, rating: "Substantially better than average" },
  { below: 80, rating: "Better than average" },
  { below: 121, rating: "Average" },
  { below: 131, rating: "Worse than average" },
  { below: Number.POSITIVE_INFINITY, rating: "Substantially worse than average" },
]

/** HLDI's rating for one result. Boundaries use the official exclusive upper cuts, with no rounding. */
export function hldiRating(index: number): HldiRating {
  return HLDI_RATING_BANDS.find((band) => index < band.below)!.rating
}

// ---------------------------------------------------------------------------
// Coverages, named the same way everywhere

export type CoverageKey = "collision" | "comprehensive" | "propertyDamage" | "bodilyInjury"

export type CoverageName = {
  key: CoverageKey
  /** "Crash repairs (collision)" */
  name: string
  /** "crash repairs", for the middle of a sentence. */
  short: string
  /** What it covers, when the name alone isn't enough. */
  helper: string
  /** HLDI publishes overall losses (how often × how much) for three, and only how often claims are filed for injuries. */
  measures: "losses" | "frequency"
}

export const HLDI_COVERAGES: readonly CoverageName[] = [
  {
    key: "collision",
    name: "Crash repairs (collision)",
    short: "crash repairs",
    helper: "fixing this car after a crash",
    measures: "losses",
  },
  {
    key: "comprehensive",
    name: "Non-crash damage (comprehensive)",
    short: "non-crash damage",
    helper: "theft, weather, fire, vandalism, glass, and animal strikes",
    measures: "losses",
  },
  {
    key: "propertyDamage",
    name: "Damage to others' property (property damage liability)",
    short: "damage to others' property",
    helper: "other people's cars and property, when this car's driver is at fault",
    measures: "losses",
  },
  {
    key: "bodilyInjury",
    name: "Injuries to others (bodily injury liability)",
    short: "injury claims to others",
    helper: "how often injury claims to others are filed against this car's drivers, not how much they cost",
    measures: "frequency",
  },
]

export function coverageName(key: CoverageKey): CoverageName {
  return HLDI_COVERAGES.find((item) => item.key === key)!
}

/**
 * HLDI's result in words, straight from the index: 79 is "21% better than
 * average". Injury results are how often claims are filed, so they read as
 * "filed 24% less often than average".
 */
export function hldiPercentWords(index: number, measures: CoverageName["measures"] = "losses"): string {
  const whole = Math.round(index)
  const percent = Math.abs(100 - whole)
  if (percent === 0) return measures === "frequency" ? "filed about as often as average" : "the same as average"
  if (measures === "frequency") return `filed ${percent}% ${whole < 100 ? "less" : "more"} often than average`
  return `${percent}% ${whole < 100 ? "better" : "worse"} than average`
}

// ---------------------------------------------------------------------------
// What HLDI reports for one car

export type HldiRow = CoverageName & {
  /** The index (100 = an average car), whole, as HLDI publishes it. */
  index: number
  rating: HldiRating
  /** "21% better than average" */
  percent: string
}

export type HldiReport = {
  /** The HLDI report window, like "2022–24". */
  modelYears: string
  /** The HLDI series we matched, like "Subaru Legacy 4WD with EyeSight". */
  series: string[]
  rows: HldiRow[]
  /** Where HLDI publishes the table. */
  url: string | null
}

function medianOf(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

/**
 * HLDI's own results for a car, one row per coverage. Null unless HLDI
 * publishes this exact model (class averages aren't one car's results).
 * When a model has more than one HLDI series, each figure is the middle of
 * them, the same value the engine uses.
 */
export function hldiReport(relativity: VehicleRelativity): HldiReport | null {
  if (relativity.level !== "model" || relativity.rows.length === 0 || !relativity.modelYears) return null
  const rows = HLDI_COVERAGES.flatMap((coverage): HldiRow[] => {
    const value = medianOf(relativity.rows.flatMap((row) => (row[coverage.key] === null ? [] : [row[coverage.key] as number])))
    if (value === null) return []
    const index = Math.round(value)
    return [{ ...coverage, index, rating: hldiRating(index), percent: hldiPercentWords(index, coverage.measures) }]
  })
  const source = FACTOR_BUNDLE.sources.find((item) => item.id === relativity.sourceId)
  return { modelYears: relativity.modelYears, series: relativity.rows.map((row) => row.series), rows, url: source?.url ?? null }
}

// ---------------------------------------------------------------------------
// What we estimate that means for price

/** The share of collision in the damage side, and of injuries in the liability side (whole percents, from the bundle). */
export function premiumWeights(): { collision: number; comprehensive: number; injury: number; property: number } {
  const cells = FACTOR_BUNDLE.groups["premium-split"].cells
  const collision = cells["collision-in-physical"].value
  const injury = cells["bodily-injury-in-liability"].value
  return { collision, comprehensive: 100 - collision, injury, property: 100 - injury }
}

/**
 * How much of HLDI's difference from average we count: (1 − our factor) ÷
 * (1 − HLDI's combined result). Null when HLDI's combined result is too
 * close to average for the ratio to mean anything.
 */
export function shareCounted(ours: number, hldi: number): number | null {
  if (Math.abs(100 - hldi) < 2) return null
  return (100 - ours) / (100 - hldi)
}

/** 0.37 as "about 40%", 0.51 as "about half", 0.33 as "about a third". */
export function shareWords(share: number): string {
  if (Math.abs(share - 1 / 3) < 0.03) return "about a third"
  if (Math.abs(share - 2 / 3) < 0.03) return "about two-thirds"
  if (Math.abs(share - 0.25) < 0.025) return "about a quarter"
  const tens = Math.round(share * 10) * 10
  if (tens === 50) return "about half"
  if (tens >= 100) return "about all"
  if (tens <= 0) return "very little"
  return `about ${tens}%`
}

/** 0.94 as "about 6% less than average"; within half a percent, "about the same as average". */
function factorWords(index: number): string {
  const percent = Math.round(100 - index)
  if (percent === 0) return "about the same as average"
  return `about ${Math.abs(percent)}% ${percent > 0 ? "less" : "more"} than average`
}

/** HLDI's combined result as words: 83.9 as "about 16% better than average". */
function combinedWords(index: number): string {
  const percent = Math.round(100 - index)
  if (percent === 0) return "about average"
  return `about ${Math.abs(percent)}% ${percent > 0 ? "better" : "worse"} than average`
}

function ratio(value: { num: bigint; den: bigint }): number {
  return (Number((value.num * BigInt(1000000)) / value.den) / 1000000) * 100
}

/** The two parts of a full-coverage bill, for this car and an average car of the same age. */
export type BillPair = { car: { liability: number; ownCar: number }; average: { liability: number; ownCar: number } }

export type PriceSide = {
  /** HLDI's combined result for this side (100 = average). */
  hldi: number
  /** Our factor for this side (100 = average). */
  ours: number
  /** The share of HLDI's difference we count, or null when it can't be said that way. */
  share: number | null
  /** "about 40%" */
  shareText: string | null
}

export type PriceMeaning = {
  damage: PriceSide
  liability: PriceSide
  /** The full plain paragraph (step B on a car page). */
  paragraph: string
  /** The paragraph without its fixed opening (SOFTENING_REASON): the part about this car. */
  own: string
  /** One short line for the What-if panel. */
  short: string
}

/** The opening every explanation shares: why prices move less than loss results. */
export const SOFTENING_REASON =
  "Prices move less than loss results do: a car's loss record is only one of many things insurers weigh, and each weighs it differently. So we count only part of HLDI's difference."

/**
 * Step B: what we estimate HLDI's results mean for price, in one paragraph,
 * from the engine's own values. `name` is how the car is called in a
 * sentence ("the Legacy").
 */
export function priceMeaning(relativity: VehicleRelativity, name: string, bill: BillPair | null): PriceMeaning | null {
  const combined = relativity.hldiCombined
  if (!combined) return null
  const weights = premiumWeights()
  const damageOurs = ratio(relativity.physical)
  const liabilityOurs = ratio(relativity.liability)
  const damageShare = relativity.valueTier && relativity.valueTier !== "none" ? null : shareCounted(damageOurs, combined.physical)
  const liabilityShare = relativity.liabilityClipped ? null : shareCounted(liabilityOurs, combined.liability)
  // A share outside 0–120% means something besides HLDI's result moved our number; say it that way instead.
  const usable = (share: number | null) => (share !== null && share > 0 && share <= 1.2 ? share : null)
  const damage: PriceSide = {
    hldi: combined.physical,
    ours: damageOurs,
    share: usable(damageShare),
    shareText: usable(damageShare) === null ? null : shareWords(usable(damageShare)!),
  }
  const liability: PriceSide = {
    hldi: combined.liability,
    ours: liabilityOurs,
    share: usable(liabilityShare),
    shareText: usable(liabilityShare) === null ? null : shareWords(usable(liabilityShare)!),
  }
  const dollars = (part: "ownCar" | "liability", lead: boolean) =>
    bill ? `: ${lead ? "about " : ""}${estimateDollars(bill.car[part])} a year vs ${estimateDollars(bill.average[part])}` : ""

  // Which coverages HLDI publishes for this car: the engine uses whatever is there.
  const has = (key: CoverageKey) => relativity.rows.some((row) => row[key] !== null)
  const damageResult =
    has("collision") && has("comprehensive")
      ? `Combining crash repairs and non-crash damage (weighted about ${weights.collision}% and ${weights.comprehensive}%, the share each makes up of industry claim costs), ${name} comes out ${combinedWords(combined.physical)}.`
      : has("collision") || has("comprehensive")
        ? `HLDI publishes ${has("collision") ? "crash repairs" : "non-crash damage"} but not ${has("collision") ? "non-crash damage" : "crash repairs"} for ${name}, so we go by that one result: ${combinedWords(combined.physical)}.`
        : `HLDI doesn't publish damage results for ${name}, so we use its average for this kind of car: ${combinedWords(combined.physical)}.`
  let damageCount: string
  if (relativity.valueTier && relativity.valueTier !== "none") {
    damageCount = `Published prices for luxury makes like this one run higher than their loss results alone suggest, so we also add ${relativity.valueTier === "half" ? "a smaller version of an adjustment we fitted to those prices (how much smaller is our estimate)" : "an adjustment fitted to those prices"}. With it, the part of the bill that fixes the car is ${factorWords(damageOurs)}${dollars("ownCar", true)}.`
  } else if (damage.shareText) {
    damageCount = `We count ${damage.shareText} of that difference, so the part of the bill that fixes the car is ${factorWords(damageOurs)}${dollars("ownCar", true)}.`
  } else {
    damageCount = `So the part of the bill that fixes the car is ${factorWords(damageOurs)}${dollars("ownCar", true)}.`
  }

  const liabilityResult =
    has("propertyDamage") && has("bodilyInjury")
      ? `On the liability side, damage to others and injury claims to others combine to ${combinedWords(combined.liability)}.`
      : has("propertyDamage") || has("bodilyInjury")
        ? `On the liability side, HLDI publishes ${has("propertyDamage") ? "damage to others' property" : "injury claims to others"} but not ${has("propertyDamage") ? "injury claims to others" : "damage to others' property"} for ${name}, so we go by that one result: ${combinedWords(combined.liability)}.`
        : `On the liability side, HLDI doesn't publish results for ${name}, so we use its average for this kind of car: ${combinedWords(combined.liability)}.`
  let liabilityCount: string
  if (relativity.liabilityClipped) {
    const { liabilityFloor, liabilityCap } = FACTOR_BUNDLE.vehicle
    const limit = relativity.liabilityClipped === "floor" ? `${100 - liabilityFloor}% less` : `${liabilityCap - 100}% more`
    liabilityCount = `Counting about half would go past the band insurers' own car ratings stay inside, so we hold that part at ${limit} than average${dollars("liability", false)}.`
  } else if (liability.shareText) {
    liabilityCount = `We count ${liability.shareText}, so that part is ${factorWords(liabilityOurs).replace(" than average", "")}${dollars("liability", false)}.`
  } else {
    liabilityCount = `So that part is ${factorWords(liabilityOurs)}${dollars("liability", false)}.`
  }

  const own = [damageResult, damageCount, liabilityResult, liabilityCount].join(" ")
  const paragraph = `${SOFTENING_REASON} ${own}`
  const valueNote =
    relativity.valueTier && relativity.valueTier !== "none" ? " (including our adjustment for luxury makes, fitted to published prices)" : ""
  const clipNote = relativity.liabilityClipped ? " (the most we ever move it)" : ""
  const short = `We estimate the part of the bill that fixes the car is ${factorWords(damageOurs)}${valueNote}, and the liability part is ${factorWords(liabilityOurs)}${clipNote}.`
  return { damage, liability, paragraph, own, short }
}

// ---------------------------------------------------------------------------
// Why one car costs more or less than another, in HLDI's coverages

/** How each coverage reads as a reason: "lower crash-repair losses", "fewer injury claims to others". */
export const LOSS_PHRASES: Record<CoverageKey, { lower: string; higher: string }> = {
  collision: { lower: "lower crash-repair losses", higher: "higher crash-repair losses" },
  comprehensive: { lower: "lower non-crash losses", higher: "higher non-crash losses" },
  propertyDamage: { lower: "less damage to others' property", higher: "more damage to others' property" },
  bodilyInjury: { lower: "fewer injury claims to others", higher: "more injury claims to others" },
}

/**
 * When no single coverage stands out (a class average, or the car-value term
 * on a luxury make), the side of the bill in plain words.
 */
export const SIDE_PHRASES = {
  damage: { lower: "lower costs to fix or replace", higher: "higher costs to fix or replace" },
  liability: { lower: "lower liability losses", higher: "higher liability losses" },
} as const

const SIDE_KEYS: Record<keyof typeof SIDE_PHRASES, readonly CoverageKey[]> = {
  damage: ["collision", "comprehensive"],
  liability: ["propertyDamage", "bodilyInjury"],
}

/** A car's HLDI index per coverage (the middle of its rows); an average car is 100 everywhere; a class average has none. */
export function coverageIndexes(relativity: VehicleRelativity): Partial<Record<CoverageKey, number>> {
  if (relativity.level === "average") return { collision: 100, comprehensive: 100, propertyDamage: 100, bodilyInjury: 100 }
  if (relativity.level !== "model") return {}
  const found: Partial<Record<CoverageKey, number>> = {}
  for (const coverage of HLDI_COVERAGES) {
    const value = medianOf(relativity.rows.flatMap((row) => (row[coverage.key] === null ? [] : [row[coverage.key] as number])))
    if (value !== null) found[coverage.key] = value
  }
  return found
}

export type ReasonPhrase = { size: number; words: string }

/**
 * Why `to` is higher or lower than `from` on one side of the bill: the HLDI
 * coverages on that side that moved the same way by at least 5 points,
 * biggest first. When none did, the side in plain words, so a reason never
 * contradicts the price.
 */
export function sideReasons(
  from: VehicleRelativity,
  to: VehicleRelativity,
  side: keyof typeof SIDE_PHRASES,
  direction: "lower" | "higher",
  sideSize: number,
): ReasonPhrase[] {
  const before = coverageIndexes(from)
  const after = coverageIndexes(to)
  const found: ReasonPhrase[] = []
  for (const key of SIDE_KEYS[side]) {
    const left = before[key]
    const right = after[key]
    if (left === undefined || right === undefined) continue
    const change = right - left
    if (direction === "lower" ? change <= -5 : change >= 5) found.push({ size: Math.abs(change), words: LOSS_PHRASES[key][direction] })
  }
  if (found.length === 0) return [{ size: Math.abs(sideSize), words: SIDE_PHRASES[side][direction] }]
  return found.sort((left, right) => right.size - left.size)
}

/** "a", "a and b", "a, b, and c" */
export function listWords(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? ""
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`
}

/**
 * HLDI's results in one line, for the What-if panel: "crash repairs 21%
 * better than average, non-crash damage 4% better, damage to others'
 * property 18% better, injury claims to others filed 24% less often".
 */
export function hldiShortLine(report: HldiReport): string {
  const parts = report.rows.map((row, index) => {
    const words = index === 0 ? row.percent : row.percent.replace(" than average", "")
    return `${row.short} ${words}`
  })
  return listWords(parts)
}

/**
 * TODO(HLDI): when HLDI published each report, by source id ("2025-01-15").
 * HLDI's online tables don't show it, so it's empty until we know them.
 * Only dates added here are shown.
 */
export const HLDI_PUBLISHED: Readonly<Record<string, string>> = {}

/** The newest HLDI window, like "2022–24". */
export function newestHldiWindow(): string | null {
  const windows = FACTOR_BUNDLE.vehicle.windows
  if (windows.length === 0) return null
  return [...windows].sort((left, right) => right.yearMax - left.yearMax)[0].modelYears.replace("-", "–")
}

export type HldiReportDates = {
  /** "2022–24" */
  modelYears: string
  /** When we retrieved this report (its source entry's checkedOn). */
  retrieved: string
  /** When HLDI published it, if we know. */
  published: string | null
}

/** Each HLDI report we use, newest first, with when we retrieved it and (if known) when HLDI published it. */
export function hldiReportDates(): HldiReportDates[] {
  return [...FACTOR_BUNDLE.vehicle.windows]
    .sort((left, right) => right.yearMax - left.yearMax)
    .flatMap((window) => {
      const source = FACTOR_BUNDLE.sources.find((item) => item.id === window.sourceId)
      if (!source) return []
      return [{ modelYears: window.modelYears.replace("-", "–"), retrieved: source.checkedOn, published: HLDI_PUBLISHED[source.id] ?? null }]
    })
}

/**
 * For the sources page: the newest report, then when we retrieved each
 * group of reports, then when HLDI published them (or that we don't know):
 * "HLDI data through 2022–24 models. We retrieved the 2022–24 report on
 * September 22, 2026, and the 2006–08 through 2021–23 reports on October 26,
 * 2026. …"
 */
export function hldiDataLine(): string | null {
  const reports = hldiReportDates()
  if (reports.length === 0) return null
  // Runs of reports retrieved on the same day, newest first.
  const runs: { newest: string; oldest: string; count: number; retrieved: string }[] = []
  for (const report of reports) {
    const last = runs.at(-1)
    if (last && last.retrieved === report.retrieved) {
      last.oldest = report.modelYears
      last.count += 1
    } else {
      runs.push({ newest: report.modelYears, oldest: report.modelYears, count: 1, retrieved: report.retrieved })
    }
  }
  const runWords = runs.map((run) =>
    run.count === 1
      ? `the ${run.newest} report on ${longDate(run.retrieved)}`
      : `the ${run.oldest} through ${run.newest} reports on ${longDate(run.retrieved)}`,
  )
  const published = reports.filter((report) => report.published)
  const publishedWords =
    published.length === 0
      ? "HLDI's online tables don't show when each report was published, so we don't list publication dates yet."
      : `HLDI published ${listWords(published.map((report) => `the ${report.modelYears} report on ${longDate(report.published!)}`))}.`
  return `HLDI data through ${reports[0].modelYears} models. We retrieved ${listWords(runWords)}. ${publishedWords}`
}

/**
 * Under the ratings legend: how wide "Average" is, worded from
 * HLDI_RATING_BANDS so it follows the official cutoffs.
 * With 80 to under 121: "HLDI rates results within about 20% of average as “Average.”"
 */
export function averageBandNote(bands: typeof HLDI_RATING_BANDS = HLDI_RATING_BANDS): string {
  const index = bands.findIndex((band) => band.rating === "Average")
  const lowest = index > 0 ? bands[index - 1].below : 0
  const highest = Number.isFinite(bands[index].below) ? bands[index].below - 1 : bands[index].below
  const nearest5 = (value: number) => Math.round(value / 5) * 5
  const below = nearest5(100 - lowest)
  const above = nearest5(highest - 100)
  const span = below === above ? `within about ${below}% of average` : `from about ${below}% better to about ${above}% worse than average`
  return `HLDI rates results ${span} as “Average.”`
}

/** HLDI's wording for what its index compares with: use it, not "an average car". */
export const HLDI_AVERAGE = "the average passenger vehicle in that model year range"

/** How HLDI asked the site to describe the organization. */
export const HLDI_ORG =
  "an independent, nonprofit scientific organization wholly supported by auto insurers and insurance associations"

/** How HLDI asked the site to describe what it publishes. */
export const HLDI_PUBLISHES =
  "overall insurance losses, which reflect both the frequency of claims and the average loss payment per claim"

/** HLDI's wording. */
export const HLDI_FACTORS =
  "There are many factors that impact insurance losses. A vehicle that costs more to repair, or crashes more often, may affect the collision (coverage for fixing your vehicle) portion of the insurance premium."

/** HLDI's caveat about older model years, in its wording. */
export const OLDER_REPORTS =
  "HLDI's reports for older model years reflect those vehicles when they were fairly new. Insurers likely use more current data for older model years, and a redesign can make the latest data an imperfect comparison."
