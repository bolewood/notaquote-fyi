import type { Metadata } from "next"
import { pageMetadata } from "@/lib/site-meta"
import Link from "next/link"
import { RecordTrustView } from "@/components/record-trust-view"
import { TrustArticle } from "@/components/trust-article"
import { HldiCredit } from "@/components/hldi-credit"
import { DISCLAIMER, PUBLISHER } from "@/lib/copy"

export const metadata: Metadata = pageMetadata({
  title: "What this site is (and isn't)",
  description: "What this site is and isn't: a planning estimate from public data, not a quote, an insurer, or an agent. Only an insurer can give you a real price.",
  path: "/disclaimer",
})

export default function DisclaimerPage() {
  return (
    <TrustArticle title="What this site is (and isn't)" lead={DISCLAIMER} closingDisclaimer={false}>
      <RecordTrustView />
      <h2>What the numbers are</h2>
      <p>
        Every dollar figure here is a ballpark worked out from public data: a typical price for your state (or what you tell
        us you pay), adjusted for the driver, the car, the coverage, and where the car is kept. Real quotes can land well
        above or below it. Every insurance company prices things its own way, and they use things we don&apos;t ask about,
        like your credit and your exact address. <Link href="/methodology">Here&apos;s how we got the numbers</Link>.
      </p>

      <h2>What the coverage choices mean</h2>
      <ul className="bullets">
        <li>
          <strong>State minimum</strong> is the least liability coverage your state&apos;s law allows, as we found it on the
          date shown on the <Link href="/sources#state-rules">Where the numbers come from</Link> page. It&apos;s a floor, not a suggestion.
        </li>
        <li>
          <strong>Liability only, solid limits</strong> pays for injuries and damage you cause to others, up to $100,000
          per person, $300,000 per crash and $100,000 for property, well above most states&apos; minimums. It doesn&apos;t
          fix your own car.
        </li>
        <li>
          <strong>Full coverage</strong> adds collision and comprehensive, which fix or replace your own car after a crash,
          theft, or storm.
        </li>
        <li>
          <strong>Full coverage, extra protection</strong> is full coverage with higher limits for injuries and damage you
          cause: up to $250,000 per person, $500,000 per crash and $250,000 for property.
        </li>
      </ul>
      <p>We don&apos;t push anyone toward more or less coverage. That&apos;s your call. Try both on the <Link href="/">Try a change</Link> page to see the trade-off.</p>

      <h2>Who we are</h2>
      <p>
        {PUBLISHER} publishes NotAQuote.FYI as a non-commercial, open-source tool. We&apos;re not an insurance company,
        agent, or broker. There are no ads, affiliate links, paid rankings or lead sales, and no insurer or agent pays to be
        here. Free to use, with no account required. <Link href="/about">Who made this, and why</Link>. Spot something
        wrong? <Link href="/corrections">Tell us</Link>.
      </p>

      <h2>Insurance loss data</h2>
      <p>
        Our estimate for each car is based on the Highway Loss Data Institute&apos;s insurance loss data. Combining it with
        other data and turning it into a price is our own work, not HLDI&apos;s.
      </p>
      <HldiCredit />
    </TrustArticle>
  )
}
