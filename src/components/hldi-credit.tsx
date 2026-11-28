import { cn } from "cn"
import { HLDI_CREDIT, HLDI_CREDIT_URL, HLDI_DISCLAIMER, HLDI_LICENSED, HLDI_US_ONLY } from "@/lib/hldi-license"

const LINKED = "www.iihs.org"

/** The credit word for word, with "www.iihs.org" as a link. */
export function HldiCreditText() {
  const at = HLDI_CREDIT.indexOf(LINKED)
  return (
    <>
      {HLDI_CREDIT.slice(0, at)}
      <a href={HLDI_CREDIT_URL} rel="noreferrer" className="link">
        {LINKED}
      </a>
      {HLDI_CREDIT.slice(at + LINKED.length)}
    </>
  )
}

/**
 * The license line, HLDI's credit, the US-only note, and HLDI's disclaimer.
 * Shown wherever HLDI's data is explained. Body color and a readable size on
 * purpose: the license asks that the credit and disclaimer be easy to see.
 * `shared` marks it as text every car page repeats (see src/lib/seo.test.ts).
 */
export function HldiCredit({ className, shared = false }: { className?: string; shared?: boolean }) {
  return (
    <div
      className={cn("grid gap-2 rounded-2xl bg-card p-5 text-sm leading-relaxed text-foreground ring-1 ring-border", className)}
      data-testid="hldi-credit"
      {...(shared ? { "data-shared": "" } : {})}
    >
      <p>
        {HLDI_LICENSED} {HLDI_US_ONLY}
      </p>
      <p>
        Credit: <HldiCreditText />
      </p>
      <p>{HLDI_DISCLAIMER}</p>
    </div>
  )
}
