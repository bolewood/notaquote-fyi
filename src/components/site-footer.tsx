import Link from "next/link"
import { MODELS_ENABLED } from "@/lib/car-page-links"
import { DATA_UPDATED, PUBLISHER } from "@/lib/copy"
import { GITHUB_REPO_URL } from "@/lib/suggest-fix"
import { HldiCreditText } from "@/components/hldi-credit"
import { HLDI_DISCLAIMER, HLDI_LICENSED, HLDI_US_ONLY } from "@/lib/hldi-license"

const GROUPS: { heading: string; links: { href: string; label: string; external?: boolean; plain?: boolean }[] }[] = [
  {
    heading: "Use it",
    links: [
      { href: "/", label: "Try a change" },
      { href: "/compare", label: "Compare cars" },
      { href: "/states", label: "States" },
      ...(MODELS_ENABLED ? [{ href: "/cars", label: "Cars" }] : []),
      { href: "/guides", label: "Guides" },
    ],
  },
  {
    heading: "How we know",
    links: [
      { href: "/methodology", label: "How the math works" },
      { href: "/sources", label: "Where the numbers come from" },
      { href: "/what-we-dont-ask", label: "What we don't ask" },
      { href: "/model-version", label: "What's changed" },
    ],
  },
  {
    heading: "The fine print",
    links: [
      { href: "/about", label: "Who made this" },
      { href: "/privacy", label: "Privacy" },
      { href: "/disclaimer", label: "What this site is (and isn't)" },
      { href: "/data-licenses", label: "Data licenses" },
      { href: "/photo-credits", label: "Photo credits" },
    ],
  },
  {
    heading: "Pitch in",
    links: [
      { href: "/corrections", label: "Suggest a fix" },
      { href: GITHUB_REPO_URL, label: "Source code on GitHub", external: true },
      { href: "/llms.txt", label: "For AI assistants (text file)", plain: true },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-muted/40">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 text-sm lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:px-6">
        <div className="grid content-start gap-2">
          <p className="text-base font-semibold tracking-tight">
            NotAQuote<span className="text-muted-foreground">.FYI</span>
          </p>
          <p className="max-w-xs leading-relaxed text-muted-foreground">
            Non-commercial and open source. No ads, no data sales, no insurance partners. Published by {PUBLISHER}.
          </p>
          <p className="text-muted-foreground">Data updated {DATA_UPDATED}.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {GROUPS.map((group) => (
            <div key={group.heading} className="grid content-start gap-2">
              <p className="font-semibold">{group.heading}</p>
              <ul className="grid gap-1.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    {link.external || link.plain ? (
                      <a href={link.href} rel={link.external ? "noreferrer" : undefined} className="rounded-sm text-muted-foreground hover:text-foreground hover:underline">
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className="rounded-sm text-muted-foreground hover:text-foreground hover:underline">
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="grid gap-1 border-t border-border pt-6 leading-relaxed text-muted-foreground lg:col-span-2" data-testid="footer-hldi">
          <p>
            {HLDI_LICENSED} Credit: <HldiCreditText /> {HLDI_US_ONLY}
          </p>
          <p>{HLDI_DISCLAIMER}</p>
        </div>
      </div>
    </footer>
  )
}
