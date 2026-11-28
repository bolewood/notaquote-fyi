import type { Metadata } from "next"
import { MODELS_ENABLED } from "@/lib/car-page-links"
import { pageMetadata } from "@/lib/site-meta"
import Link from "next/link"
import { FactorTables } from "@/components/factor-tables"
import { RecordTrustView } from "@/components/record-trust-view"
import { TrustArticle } from "@/components/trust-article"
import { DATA_UPDATED, MODEL_VERSION, SOURCE_COUNT } from "@/lib/copy"
import { HLDI_FACTORS, OLDER_REPORTS } from "@/lib/hldi"
import { HldiCredit } from "@/components/hldi-credit"
import { estimate, FACTOR_BUNDLE, formatDollars, typicalStart } from "@/lib/factor-engine"
import { estimateDollars, rangeDollars } from "@/lib/format"
import { HelpWantedList } from "@/components/help-wanted-list"
import { DEFAULT_SCENARIO, stateName } from "@/lib/scenario"
import { suggestFixUrl } from "@/lib/suggest-fix"
import { ChevronDown } from "lucide-react"
import { OpenBlender } from "@/components/charts/open-blender"
import { SERVER_CATALOG } from "@/lib/agent-catalog"
import { carFigures } from "@/lib/car-pages"
import { EXAMPLE_DRIVER_NOTE } from "@/lib/car-content"
import { hldiReport, premiumWeights, priceMeaning } from "@/lib/hldi"
import { teenYearMethodRows } from "@/lib/teen-years"

export const metadata: Metadata = pageMetadata({
  title: "How the math works",
  description: "Here's how we got the numbers: a starting price, a few adjustments, and a range. Every piece has a public source, or says it doesn't.",
  path: "/methodology",
})

/** How many of the adjustments come from a public source, and how many are our own estimate. */
function basisCounts() {
  const counts = { sourced: 0, indicative: 0, assumed: 0 }
  for (const [id, group] of Object.entries(FACTOR_BUNDLE.groups)) {
    if (id === "range" || id === "premium-split") continue
    for (const cell of Object.values(group.cells)) {
      if (cell.basis !== "reference") counts[cell.basis] += 1
    }
  }
  return counts
}

export default function MethodologyPage() {
  // A worked example, from the same math the site runs: the page's default situation.
  const start = typicalStart(DEFAULT_SCENARIO)
  const example = start ? estimate(start, DEFAULT_SCENARIO) : null
  const counts = basisCounts()
  const total = counts.sourced + counts.indicative + counts.assumed
  const state = stateName(DEFAULT_SCENARIO.state)
  // The worked example for HLDI's results, from the same math as the car pages.
  const legacy = MODELS_ENABLED ? carFigures(SERVER_CATALOG, "subaru-legacy") : null
  const legacyReport = legacy ? hldiReport(legacy.page.relativity) : null
  const legacyMeaning = legacy ? priceMeaning(legacy.page.relativity, "the Legacy", legacy.parts) : null
  const weights = premiumWeights()

  return (
    <TrustArticle
      title="How the math works"
      lead="Every number on this site comes from one small piece of math that runs in your browser. It's simple on purpose, so anyone can check it."
    >
      <OpenBlender />
      <RecordTrustView />

      <h2>The whole idea, in one line</h2>
      <div className="grid gap-2 rounded-2xl bg-card p-5 shadow-[0_1px_2px_oklch(0.24_0.025_255/0.05)] ring-1 ring-border sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center sm:gap-3">
        <div className="grid gap-0.5">
          <span className="text-sm text-muted-foreground">Your starting price</span>
          <span className="money text-xl font-semibold">{start ? `about ${formatDollars(Math.round(start.annual / 10) * 10)}` : "Your price"}</span>
          <span className="text-sm text-muted-foreground">what you pay, or typical for your state</span>
        </div>
        <span className="text-2xl font-light text-muted-foreground sm:text-center" aria-label="times">
          ×
        </span>
        <div className="grid gap-0.5">
          <span className="text-sm text-muted-foreground">A few adjustments</span>
          <span className="text-xl font-semibold">driver, car, place, coverage</span>
          <span className="text-sm text-muted-foreground">each one a percentage up or down</span>
        </div>
        <span className="text-2xl font-light text-muted-foreground sm:text-center" aria-label="equals">
          =
        </span>
        <div className="grid gap-0.5">
          <span className="text-sm text-muted-foreground">A range</span>
          <span className="money text-xl font-semibold">
            {example ? rangeDollars(example.low, example.high) : "a range"}
          </span>
          <span className="text-sm text-muted-foreground">
            {example ? `our best guess: ${estimateDollars(example.likely)}` : "with a best guess"}
          </span>
        </div>
      </div>
      {example ? (
        <p className="text-sm text-muted-foreground">
          That example is the page&apos;s starting situation: a 40–64-year-old in the {state} suburbs with a 2020 Toyota Camry
          and full coverage.
        </p>
      ) : null}

      <h2 id="starting-price" className="scroll-mt-4">1. A starting price</h2>
      <p>
        If you tell us what you pay now, we start from your real number. It stays on your device, and it&apos;s the most
        accurate starting point there is.
      </p>
      <p>
        If you don&apos;t, we start from what drivers in your state paid on average in 2023 for <strong>full coverage</strong>:
        liability (which pays for damage you cause to others) plus collision and comprehensive (which fix or replace your
        own car). That figure comes from the National Association of Insurance Commissioners (NAIC). Prices have gone up
        since 2023, so we bring it up to today with the government&apos;s price index for car insurance.
      </p>
      <p>
        We treat that average as the price for a middle-aged driver with no at-fault accidents, living in the suburbs, with an
        average car and a $1,000 deductible (the part of a repair bill you pay yourself). Then we adjust from there.
        Because it&apos;s an average across everyone, starting from it makes the range wider.{" "}
        <Link href="/sources#state-baselines">See the starting price for every state</Link>.
      </p>

      <h2 id="adjustments" className="scroll-mt-4">2. A few adjustments</h2>
      <p>
        Each thing that matters moves the price up or down by a percentage. A 16–18-year-old on their own policy, for
        example, costs almost three times what a 40–64-year-old does. One at-fault accident adds about half (+52%).
      </p>
      <p>
        The best evidence comes from state insurance departments that publish real prices from many companies for the
        same sample drivers, changing one thing at a time. It&apos;s sitting in PDFs and web tools that few people ever
        open. Of our {total} adjustments, {counts.sourced} come straight from those published prices, {counts.indicative}{" "}
        are worked out from public data less directly, and {counts.assumed} are still our best guess.
      </p>
      <p>
        Some adjustments only touch part of the bill. About half of a full-coverage bill is liability; the rest fixes your
        own car. So the deductible, the car&apos;s age, and a loan only move the second part, and liability limits only move
        the first.
      </p>

      <h3 id="the-car" className="scroll-mt-4">The car</h3>
      <p>
        <strong>In short:</strong> an insurance-industry research group, the Highway Loss Data Institute (HLDI), publishes
        how much insurers pay out for each car model compared with the average passenger vehicle in that model year range. Cars with higher losses cost more to
        insure, so we move the price up or down to match. These are loss results, not prices.
      </p>

      {/* What HLDI publishes, in its own box so its wording can be updated on its own. */}
      <div className="rounded-2xl bg-card p-5 ring-1 ring-border" data-testid="hldi-description">
        <p>
          HLDI publishes how each model&apos;s insurance losses compare with the average passenger vehicle in that model year range, for each coverage
          separately: overall losses (how often claims happen times how much they cost) for crash repairs (collision),
          non-crash damage (comprehensive: theft, weather, fire, vandalism, glass, and animal strikes), and damage to
          others&apos; property (property damage liability), and how often injury claims are filed for injuries to others
          (bodily injury liability). HLDI&apos;s results combine drivers of all ages.
        </p>
      </div>

      <p>
        For each car&apos;s model year, we use the most recent HLDI report that applies to the vehicle model: the one whose
        three-year window includes that year (for example, the 2020–22 report for a 2020 car, or 2022–24 for a 2023 car).
        We use the nearest report only when no window covers the year.
      </p>
      <p>{OLDER_REPORTS}</p>
      <p>{HLDI_FACTORS}</p>

      <p>
        HLDI also publishes medical payments and personal injury protection (PIP) results. We don&apos;t use them,
        because med pay covers people in your own car and PIP rules vary by state.
      </p>
      <p>
        HLDI publishes each coverage separately. Combining them and counting only part of the result is our choice, made
        to estimate a price:
      </p>
      <ul className="bullets">
        <li>
          For the part of the bill that fixes your own car, we combine crash repairs and non-crash damage, weighted about{" "}
          {weights.collision}% and {weights.comprehensive}%, the share each makes up of industry claim costs.
        </li>
        <li>
          For the liability part, we combine damage to others&apos; property with how often injury claims are filed,
          weighted about {weights.property}% and {weights.injury}%, assuming a model&apos;s injury claims cost about as much
          as the average passenger vehicle&apos;s (and widening the range for that).
        </li>
        <li>
          We count only part of each combined result, because a car&apos;s loss record is only one of many things insurers
          weigh, and how each weighs it is a trade secret. On the liability side we count about half, and never move it
          more than {100 - FACTOR_BUNDLE.vehicle.liabilityFloor}% below or {FACTOR_BUNDLE.vehicle.liabilityCap - 100}% above
          the average passenger vehicle. On the damage side, how much we count was fitted to published prices, so it differs from car to
          car.
        </li>
      </ul>
      <p>
        When HLDI doesn&apos;t publish a model, we use HLDI&apos;s average for that kind of car (small SUV, midsize car, and
        so on), from that report for 2020 and newer models, or from the 2020–22 report for earlier years where HLDI
        doesn&apos;t publish class averages, and widen the range. That&apos;s the &ldquo;Why&rdquo; you see when you tap a
        car on the Compare page.
      </p>
      <HldiCredit />

      {legacy && legacyReport && legacyMeaning ? (
        <>
          <h3 id="why-percentages-differ" className="scroll-mt-4">
            Why our percentages differ from HLDI&apos;s
          </h3>
          <p>
            Take the {legacy.page.name}. What HLDI reports ({legacyReport.modelYears} models, all drivers combined):
          </p>
          <ul className="bullets">
            {legacyReport.rows.map((row) => (
              <li key={row.key}>
                {row.name}: {row.percent} ({row.rating.toLowerCase()})
              </li>
            ))}
          </ul>
          <p>What we estimate that means for price: {legacyMeaning.paragraph}</p>
          <p>
            <Link href={`/cars/${legacy.page.slug}`}>See the {legacy.page.shortName} page</Link>, or any{" "}
            <Link href="/cars">car page</Link>, for the same two steps.
          </p>
        </>
      ) : null}

      <h2>3. A range, not a price</h2>
      <p>
        Two companies can quote the same driver very different prices. So every estimate is our estimated range, with our
        central estimate marked in the middle. The more we had to estimate ourselves, the wider it gets. Actual quotes can
        fall outside it.
      </p>

      <h2 id="car-pages">The car and state pages</h2>
      <p>
        The pages for {MODELS_ENABLED ? <Link href="/cars">each car</Link> : "each car"} and <Link href="/states">each state</Link> use this same math,
        worked out when the site is built, for one typical driver: a 45-year-old (our 40–64 group) with a clean record,
        7,500–15,000 miles a year, in the suburbs, with full coverage and a $1,000 deductible. {EXAMPLE_DRIVER_NOTE}
      </p>
      <ul className="bullets">
        <li>
          Car pages start from the national typical price: NAIC&apos;s 2023 average for full coverage across the country,
          brought up to today with the government&apos;s price index for car insurance, which is only a rough guide.
        </li>
        <li>
          Each state moves every car&apos;s price by the same share, so a car&apos;s place against other cars is the same
          everywhere. State pages use that state&apos;s typical price.
        </li>
        <li>
          We haven&apos;t found a public source for how a car&apos;s age changes the price, so that part is our estimate.
          The typical price stands for a car about 8 to 12 years old; a newer one costs more to replace.
        </li>
        <li>
          Companies&apos; prices differ a lot, even for the same driver and car, so real quotes can land well above or
          below any range here.
        </li>
        <li>
          Teen cars are 2022 models, about the age of a typical first car. What adding a teen costs comes from
          California&apos;s published prices, so its range is wide everywhere.
        </li>
      </ul>

      <h2 id="sourced-vs-guess" className="scroll-mt-4">What&apos;s sourced, and what&apos;s our estimate</h2>
      <p>We label every adjustment one of three ways, right next to the number:</p>
      <ul className="bullets">
        <li>
          <strong>From published prices</strong> ({counts.sourced} of {total}). Taken from a state&apos;s published price
          survey or rules, with the source linked. When those prices come from another state, we say which one, since
          yours may differ.
        </li>
        <li>
          <strong>Worked out from public data</strong> ({counts.indicative} of {total}). Less direct, so the range is a
          little wider.
        </li>
        <li>
          <strong>Our best guess</strong> ({counts.assumed} of {total}). We couldn&apos;t find a public source yet, so we
          made a careful guess and widened the range. These are the best places to help.
        </li>
      </ul>

      <h2 id="next-four-years" className="scroll-mt-4">The next four years for a new teen</h2>
      <p>
        For a new 16-year-old, we also show each of the first four years of driving. Everywhere else, we price young drivers in
        three age groups (16–18, 19–21, and 22–25). For this view we use single ages where a state publishes them:
        Oklahoma prices a 16-year-old and a 21-year-old, and Texas an 18-year-old. Ages 17, 19, and 20 are filled in
        between those, with each year dropping by the same share. The age groups, and every other price on the site,
        stay as they are.
      </p>
      <p>
        Oklahoma&apos;s 16-year-old drives to school and fewer miles than its 21-year-old, who commutes, so age 16 is
        rough, and its range reaches higher. When a teen joins your policy, we assume the increase shrinks the way a
        teen&apos;s own price does. That&apos;s our best guess, so those years carry a wider range. Each year&apos;s range
        is its own; the four-year range adds them up, which makes it wider than it&apos;s likely to be.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm" data-testid="teen-years-method">
          <caption className="pb-2 text-left text-sm text-muted-foreground">
            Their own policy: compared with a 40–64-year-old (1.00). Added to your policy: how much of the first
            year&apos;s increase is left.
          </caption>
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-medium">Age</th>
              <th scope="col" className="py-2 pr-3 font-medium">Their own policy</th>
              <th scope="col" className="py-2 pr-3 font-medium">Where it comes from</th>
              <th scope="col" className="py-2 pr-3 font-medium">Added to your policy</th>
              <th scope="col" className="py-2 font-medium">Where it comes from</th>
            </tr>
          </thead>
          <tbody>
            {teenYearMethodRows().map((row) => (
              <tr key={row.age} className="border-b border-border/60 align-top">
                <th scope="row" className="py-2 pr-3 font-normal">{row.age}</th>
                <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{row.own}</td>
                <td className="py-2 pr-3">
                  {row.ownBasis}
                  <span className="block text-xs text-muted-foreground">{row.ownHow}</span>
                </td>
                <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{row.added}</td>
                <td className="py-2">{row.addedBasis}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        The worked details, with every comparison, are in the{" "}
        <a href="https://github.com/bolewood/notaquote-fyi/blob/main/data/factors/README.md#the-next-four-years" rel="noreferrer">
          factors notes on GitHub
        </a>
        .
      </p>

      <h2>What we don&apos;t do</h2>
      <p>
        <Link href="/what-we-dont-ask">What we don&apos;t ask, and how much it can matter</Link> shows how far each of
        these can move a price, and what each state allows.
      </p>
      <ul className="bullets">
        <li>
          <strong>We don&apos;t ask about credit.</strong> Many insurers use it where the law allows, so your real quote
          could move up or down because of it.
        </li>
        <li>
          <strong>We don&apos;t use gender or marital status.</strong> Where a survey gives both, we average them.
        </li>
        <li>
          <strong>We don&apos;t know your address or your history with an insurer.</strong> Only your state, and whether the
          car is kept in a city, the suburbs, or a small town.
        </li>
        <li>
          <strong>We can&apos;t see every discount</strong>, like safe-driving apps or paying in full.
        </li>
        <li>
          <strong>We don&apos;t sell anything.</strong> No leads and no ads.
        </li>
      </ul>

      <h2>How you can help</h2>
      <p>
        {counts.assumed} of our adjustments are still our best guess. If your state&apos;s insurance department publishes
        sample prices (many do, often as a PDF called a &ldquo;rate comparison guide&rdquo;), it could turn a guess into a
        sourced number for everyone. These five would help the most. Four are our best guesses; the fifth rests on one
        state&apos;s prices.
      </p>
      <div className="rounded-2xl bg-sun-soft p-5">
        <HelpWantedList compact />
      </div>
      <p className="flex flex-wrap gap-3">
        <a href={suggestFixUrl({ kind: "factor" })} rel="noreferrer" className="btn btn-primary plain">
          Suggest a better number
        </a>
        <Link href="/corrections" className="btn plain">
          Other ways to help
        </Link>
      </p>

      <h2>Every number the math uses</h2>
      <p>
        Here&apos;s the full list, with how sure we are about each one. Each change is measured from the row marked
        &ldquo;Measured from here&rdquo;. The worked details are in the{" "}
        <a href="https://github.com/bolewood/notaquote-fyi/blob/main/data/factors/README.md" rel="noreferrer">
          factors notes on GitHub
        </a>
        , and all {SOURCE_COUNT} sources are on the <Link href="/sources">Where the numbers come from</Link> page.
      </p>
      <details className="disclosure">
        <summary>
          Show every adjustment
          <ChevronDown className="size-4" aria-hidden="true" />
        </summary>
        <div className="pb-4">
          <FactorTables />
        </div>
      </details>

      <h2 id="ai-assistants">For AI assistants</h2>
      <p>
        Using an AI assistant to help, say to pick a few cars for a new driver? Ask it to read{" "}
        <a href="/llms.txt">notaquote.fyi/llms.txt</a> first. That page shows it how to get the same numbers you see here, from
        the same math, and asks it to show ranges, not single prices.
      </p>
      <p>
        The assistant only sends a state, a few choices like an age band or a coverage level, and car names. There&apos;s no
        place to send a premium, a VIN, a ZIP code, or a name, and we turn away requests that plainly include one.{" "}
        <Link href="/privacy">More about privacy</Link>.
      </p>

      <h2>Saving and sharing</h2>
      <p>
        Your choices are kept in this browser, so the pages remember them. The link carries your choices, not our
        estimates. It includes what you pay only if you check the box. It all sits after the &ldquo;#&rdquo; in the
        address, which browsers don&apos;t send to any server, and whoever opens the link gets the numbers worked out
        fresh.{" "}
        <Link href="/privacy">More about privacy</Link>.
      </p>

      <p className="text-sm text-muted-foreground">
        Data updated {DATA_UPDATED}. Math version {MODEL_VERSION}. <Link href="/model-version">What&apos;s changed</Link>
      </p>
    </TrustArticle>
  )
}
