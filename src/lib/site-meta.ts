/**
 * What search engines, link previews, and AI assistants read about a page:
 * titles and descriptions, the canonical address, Open Graph and Twitter
 * tags, structured data (JSON-LD), and when the data behind a page last
 * changed (for sitemap.xml). No tracking lives here. The only page-view counting is src/components/page-analytics.tsx, which sends the path alone.
 */
import type { Metadata } from "next"
import factorBundle from "@/data/model-factors.json"
import sourceManifest from "@/data/source-manifest.json"
import { CATALOG_RETRIEVED_ON, CATALOG_VERSION } from "./catalog-meta"
import { PUBLISHER, SITE_ORIGIN } from "./copy"
import { STATE_BASELINE_DATA_YEAR, STATE_BASELINE_SOURCES, STATE_BASELINES_CHECKED_ON, STATE_BASELINES_VERSION } from "./state-baselines"
import { isIsoDate, STATE_RULES_CHECKED_ON, STATE_RULES_VERSION } from "./state-rules"
import { RATING_RULES_CHECKED_ON, RATING_RULES_VERSION } from "./rating-rules"
import { GITHUB_REPO_URL } from "./suggest-fix"

export const SITE_NAME = "NotAQuote.FYI"

/** Search results show about this many characters of a title, and about 155 of a description. */
export const TITLE_MAX = 60
export const DESCRIPTION_MAX = 155

/**
 * Why a searcher can click without being sold to. "Not a quote" means no ZIP code, phone number or
 * sales call; search results say so where there's room.
 */
export const SEARCH_PROMISE = "No ZIP code, no phone number, no sales calls."

export type SocialImage = { url: string; alt: string }

/** The site's own social image (src/app/opengraph-image.tsx). */
export const SITE_IMAGE: SocialImage = {
  url: "/opengraph-image",
  alt: "NotAQuote.FYI: what a new car, a teen driver, or a move would do to your car insurance",
}

/** The guides' social image (src/app/guides/opengraph-image.tsx). */
export const GUIDES_IMAGE: SocialImage = {
  url: "/guides/opengraph-image",
  alt: "NotAQuote.FYI guides: teen drivers, cars, and car insurance in your state",
}

/** The llms.txt link every page keeps in its head, for AI assistants. */
const LLMS_TYPES = { "text/plain": [{ url: "/llms.txt", title: "For AI assistants" }] }

/**
 * The canonical full URL for a path: "https://notaquote.fyi" for "/" (no
 * trailing slash, matching what Next.js renders for `<link rel="canonical">`)
 * and "https://notaquote.fyi/<path>" for every other route.
 */
export function canonicalUrl(path: string): string {
  return path === "/" ? SITE_ORIGIN : `${SITE_ORIGIN}${path}`
}

/**
 * Metadata for one page: its title (the layout adds " · NotAQuote.FYI"), a
 * description, its canonical address, and matching Open Graph and Twitter
 * tags. Next.js merges metadata shallowly, so every page sets the whole
 * openGraph and alternates objects here (see `image` for social images).
 */
export function pageMetadata(input: {
  title: string
  description: string
  path: string
  /** Use the title as is, without the site name after it. */
  absoluteTitle?: boolean
  type?: "website" | "article"
  /**
   * The social image. Pass null on routes with their own opengraph-image file
   * (home, Compare, each state and car page): Next.js then uses that file.
   * Otherwise name one here, since a page's openGraph object replaces its
   * parents' (and with it an image inherited from a parent folder). An
   * explicit image here wins over the route's own file, so never set both.
   * Defaults to the site's image.
   */
  image?: SocialImage | null
  /** Keep the page for visitors but out of search results. */
  noindex?: boolean
}): Metadata {
  const fullTitle = input.absoluteTitle || input.title.length + SITE_NAME.length + 3 > TITLE_MAX ? input.title : `${input.title} · ${SITE_NAME}`
  const image = input.image === undefined ? SITE_IMAGE : input.image
  const images = image ? [{ url: image.url, width: 1200, height: 630, alt: image.alt, type: "image/png" }] : undefined
  const url = canonicalUrl(input.path)
  return {
    // A title that won't fit with " · NotAQuote.FYI" after it goes out on its own.
    title: fullTitle === input.title ? { absolute: input.title } : input.title,
    description: input.description,
    alternates: { canonical: url, types: LLMS_TYPES },
    openGraph: {
      type: input.type ?? "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url,
      title: fullTitle,
      description: input.description,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: input.description,
      ...(images ? { images } : {}),
    },
    ...(input.noindex ? { robots: { index: false, follow: true } } : {}),
  }
}

// ---------------------------------------------------------------------------
// Structured data

export const ORGANIZATION = {
  "@type": "Organization",
  name: PUBLISHER,
  url: SITE_ORIGIN,
} as const

export const CC_BY = "https://creativecommons.org/licenses/by/4.0/"

export type JsonLd = Record<string, unknown>

/** JSON-LD for a <script> tag. "<" is escaped so the text can't close the tag. */
export function jsonLdText(data: JsonLd | JsonLd[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}

export type Crumb = { name: string; path: string }

/** A BreadcrumbList for the trail at the top of a page. */
export function breadcrumbJsonLd(crumbs: readonly Crumb[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${SITE_ORIGIN}${crumb.path}`,
    })),
  }
}

export type FaqItem = { question: string; answer: string }

/** A FAQPage for questions and answers shown on a page. */
export function faqJsonLd(items: readonly FaqItem[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  }
}

/** The home page: the site, and the tool on it. */
export function homeJsonLd(description: string): JsonLd[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: `${SITE_ORIGIN}/`,
      description,
      inLanguage: "en-US",
      publisher: ORGANIZATION,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: SITE_NAME,
      url: `${SITE_ORIGIN}/`,
      description,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any (runs in a web browser)",
      browserRequirements: "Requires JavaScript for the calculator.",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      license: "https://opensource.org/license/mit",
      codeRepository: GITHUB_REPO_URL,
      publisher: ORGANIZATION,
    },
  ]
}

/** A guide page, as an Article. */
export function articleJsonLd(input: { title: string; description: string; path: string; dateModified: string; datePublished: string }): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    url: `${SITE_ORIGIN}${input.path}`,
    mainEntityOfPage: `${SITE_ORIGIN}${input.path}`,
    image: `${SITE_ORIGIN}${GUIDES_IMAGE.url}`,
    datePublished: input.datePublished,
    dateModified: input.dateModified > input.datePublished ? input.dateModified : input.datePublished,
    inLanguage: "en-US",
    author: ORGANIZATION,
    publisher: ORGANIZATION,
    isAccessibleForFree: true,
  }
}

/** A state or car page, as a WebPage with its dateModified. */
export function webPageJsonLd(input: { title: string; description: string; path: string; dateModified: string }): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.title,
    description: input.description,
    url: `${SITE_ORIGIN}${input.path}`,
    dateModified: input.dateModified,
    inLanguage: "en-US",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_ORIGIN}/` },
    publisher: ORGANIZATION,
  }
}

/**
 * The state data on /sources, as two Datasets, because they're owned
 * differently:
 * - the minimum coverage rules, which we compiled from statutes and
 *   insurance departments (ours, CC BY 4.0);
 * - the typical prices, which are NAIC's figures. We use them as facts, with
 *   credit, and claim no license or authorship for them.
 */
export function stateDatasetsJsonLd(): JsonLd[] {
  const raw = `${GITHUB_REPO_URL.replace("https://github.com/", "https://raw.githubusercontent.com/")}/main`
  const naic = STATE_BASELINE_SOURCES.filter((source) => /naic/i.test(source.id)).map((source) => ({
    "@type": "CreativeWork",
    name: source.name,
    publisher: { "@type": "Organization", name: source.publisher },
    url: source.url,
  }))
  const shared = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    isAccessibleForFree: true,
    spatialCoverage: { "@type": "Place", name: "United States" },
  }
  return [
    {
      ...shared,
      name: "Minimum car insurance required by each US state",
      description:
        "For each of the 50 states and DC, the least car insurance the law requires: liability limits, personal injury protection, medical payments, uninsured and underinsured motorist coverage, and no-fault rules, each row with its statute or insurance department source and the date it was checked.",
      url: `${SITE_ORIGIN}/sources#all-states`,
      sameAs: `${SITE_ORIGIN}/states`,
      license: CC_BY,
      creator: ORGANIZATION,
      publisher: ORGANIZATION,
      dateModified: DATA_DATES.stateRules,
      temporalCoverage: DATA_DATES.stateRules.slice(0, 4),
      keywords: ["car insurance", "minimum coverage", "state insurance requirements", "no-fault"],
      variableMeasured: [
        "Minimum bodily-injury liability per person and per crash",
        "Minimum property-damage liability",
        "Personal injury protection, medical payments, uninsured and underinsured motorist requirements",
        "No-fault rules",
      ],
      isBasedOn: { "@type": "CreativeWork", name: "State statutes and insurance department pages (one or more per state, listed in the data)" },
      distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${raw}/data/state-rules/state-rules.json` }],
    },
    {
      ...shared,
      name: "Average car insurance premium by US state, 2023 (NAIC)",
      description:
        "For each of the 50 states and DC, the average yearly cost of full coverage and of liability-only coverage in 2023, as published by the National Association of Insurance Commissioners (NAIC). The figures are NAIC's; we use them as facts, with credit.",
      url: `${SITE_ORIGIN}/sources#state-baselines`,
      creditText: "Source: NAIC, 2022/2023 Auto Insurance Database Report",
      publisher: ORGANIZATION,
      dateModified: DATA_DATES.stateBaselines,
      temporalCoverage: String(STATE_BASELINE_DATA_YEAR),
      keywords: ["car insurance", "average premium", "NAIC"],
      variableMeasured: ["Average full-coverage premium (combined average premium), 2023", "Average liability premium, 2023"],
      isBasedOn: naic,
      citation: naic.map((source) => `${source.publisher.name}, ${source.name}`),
      distribution: [{ "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${raw}/data/state-baselines/state-baselines.json` }],
    },
  ]
}

// ---------------------------------------------------------------------------
// When the data last changed, for sitemap.xml and dateModified

function newest(...dates: string[]): string {
  return [...dates].sort().at(-1) ?? dates[0]
}

/** The YYYY-MM-DD stamp in a version like "factors-2026-11-15", if it's a real date. */
function dateFromVersion(version: string): string | undefined {
  const match = version.match(/(\d{4}-\d{2}-\d{2})$/)
  return match && isIsoDate(match[1]) ? match[1] : undefined
}

/**
 * When this data last changed for sitemap.xml: the check date, or the version
 * stamp if the file moved later (a derived block, a revision) without a new
 * source check. Never `new Date()` at build time.
 */
function dataDate(checkedOn: string, version: string): string {
  const stamped = dateFromVersion(version)
  return stamped ? newest(checkedOn, stamped) : checkedOn
}

const MANIFEST_DATE = sourceManifest.version.replace(/^manifest-/, "")

/** Every page shows the factor bundle's numbers, so it counts everywhere. */
export const DATA_DATES = {
  factors: dataDate(factorBundle.checkedOn, factorBundle.version),
  stateRules: dataDate(STATE_RULES_CHECKED_ON, STATE_RULES_VERSION),
  ratingRules: dataDate(RATING_RULES_CHECKED_ON, RATING_RULES_VERSION),
  stateBaselines: dataDate(STATE_BASELINES_CHECKED_ON, STATE_BASELINES_VERSION),
  catalog: dataDate(CATALOG_RETRIEVED_ON, CATALOG_VERSION),
  sources: MANIFEST_DATE,
} as const

/**
 * When the words or structure of these page groups last changed in git.
 * Bumped deliberately in commits that revise page copy or layout; never set
 * from `new Date()` at build time.
 */
export const HOME_CONTENT_UPDATED = "2026-11-11"
export const STATE_PAGES_CONTENT_UPDATED = "2026-11-15"
export const CAR_PAGES_CONTENT_UPDATED = "2026-12-05"
export const GUIDES_CONTENT_UPDATED = "2026-12-05"
/** The /about page: who made the site and what they promise. A change to a promise bumps this. */
export const ABOUT_CONTENT_UPDATED = "2026-12-05"

/** How it works (/methodology): its explanations, not just the numbers it shows. */
export const METHODOLOGY_CONTENT_UPDATED = "2026-12-05"
/** The source and license pages (/sources, /data-licenses): their words, credits, and terms. */
export const SOURCES_CONTENT_UPDATED = "2026-11-27"
/** What this site is (and isn't) (/disclaimer). */
export const DISCLAIMER_CONTENT_UPDATED = "2026-11-27"
/** /privacy. */
export const PRIVACY_CONTENT_UPDATED = "2026-11-05"
/** /photo-credits: the list grows when photos are added. */
export const PHOTO_CREDITS_CONTENT_UPDATED = "2026-11-11"

/** The /what-we-dont-ask page's words and structure. */
export const WHAT_WE_DONT_ASK_CONTENT_UPDATED = "2026-11-15"

/** Pages whose numbers come from the engine alone (what-if, compare, how it works). */
export const ENGINE_UPDATED = newest(DATA_DATES.factors, DATA_DATES.stateBaselines, DATA_DATES.catalog)

/** Home page: the engine plus the home page's own copy and links. */
export const HOME_UPDATED = newest(ENGINE_UPDATED, HOME_CONTENT_UPDATED)

/** State pages and /states: the engine, the state rules, and the state-page content revision. */
export const STATE_PAGES_UPDATED = newest(ENGINE_UPDATED, DATA_DATES.stateRules, DATA_DATES.ratingRules, STATE_PAGES_CONTENT_UPDATED)

/** /what-we-dont-ask: the engine, the survey files, the state rating rules, and the page's own words. */
export const WHAT_WE_DONT_ASK_UPDATED = newest(ENGINE_UPDATED, DATA_DATES.ratingRules, WHAT_WE_DONT_ASK_CONTENT_UPDATED)

/** Car pages and /cars: the engine plus the car-page content revision. */
export const CAR_PAGES_UPDATED = newest(ENGINE_UPDATED, CAR_PAGES_CONTENT_UPDATED)

/** Guides index (/guides): the engine plus the guides content revision. */
export const GUIDES_UPDATED = newest(ENGINE_UPDATED, GUIDES_CONTENT_UPDATED)

/** Pages that list every source (sources, data licenses). */
export const SOURCES_UPDATED = newest(ENGINE_UPDATED, DATA_DATES.stateRules, DATA_DATES.sources, SOURCES_CONTENT_UPDATED)

/** /methodology: the engine plus the page's own explanations. */
export const METHODOLOGY_UPDATED = newest(ENGINE_UPDATED, METHODOLOGY_CONTENT_UPDATED)

/** Pages that change with their own words and the source list: /disclaimer, /privacy, /photo-credits. */
export const DISCLAIMER_UPDATED = newest(DATA_DATES.sources, DISCLAIMER_CONTENT_UPDATED)
export const PRIVACY_UPDATED = newest(DATA_DATES.sources, PRIVACY_CONTENT_UPDATED)
export const PHOTO_CREDITS_UPDATED = newest(DATA_DATES.sources, PHOTO_CREDITS_CONTENT_UPDATED)
