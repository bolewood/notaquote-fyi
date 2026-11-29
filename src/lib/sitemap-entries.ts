/**
 * Every indexable page in sitemap.xml: the home and hub pages, the guides,
 * every state page, every car page that isn't noindexed, and the supporting
 * canonical pages (method, sources, about, and the rest). lastmod is the
 * newest of that page's data date and content revision, never the build
 * date. Tested against the pages Next.js generates (src/lib/seo.test.ts).
 * API routes, social-card images, and the llms.txt guides aren't listed.
 */
import type { VehicleCatalog } from "./catalog"
import { noindexCarSlugs } from "./car-content"
import { carPages } from "./car-pages"
import { SITE_ORIGIN } from "./copy"
import { GUIDES, guideModified } from "./guides"
import {
  canonicalUrl,
  CAR_PAGES_UPDATED,
  DATA_DATES,
  ENGINE_UPDATED,
  DISCLAIMER_UPDATED,
  METHODOLOGY_UPDATED,
  PHOTO_CREDITS_UPDATED,
  PRIVACY_UPDATED,
  GUIDES_UPDATED,
  ABOUT_CONTENT_UPDATED,
  HOME_UPDATED,
  WHAT_WE_DONT_ASK_UPDATED,
  SOURCES_UPDATED,
  STATE_PAGES_UPDATED,
} from "./site-meta"
import { STATE_SLUGS } from "./state-slugs"

export type SitemapEntry = { url: string; lastModified: string }

/** Pages that aren't generated from data, with the date their data or content last changed. */
const STATIC_PAGES: readonly [string, string][] = [
  ["/", HOME_UPDATED],
  ["/compare", ENGINE_UPDATED],
  ["/guides", GUIDES_UPDATED],
  ["/states", STATE_PAGES_UPDATED],
  ["/methodology", METHODOLOGY_UPDATED],
  ["/sources", SOURCES_UPDATED],
  ["/model-version", ENGINE_UPDATED],
  ["/about", ABOUT_CONTENT_UPDATED],
  ["/privacy", PRIVACY_UPDATED],
  ["/disclaimer", DISCLAIMER_UPDATED],
  ["/data-licenses", SOURCES_UPDATED],
  ["/what-we-dont-ask", WHAT_WE_DONT_ASK_UPDATED],
  ["/photo-credits", PHOTO_CREDITS_UPDATED],
  ["/corrections", DATA_DATES.sources],
]

/**
 * Car pages below the uniqueness bar stay out (they carry noindex), and so
 * does /cars when there are no car pages (the per-model claims data is off).
 */
export function sitemapPaths(catalog: VehicleCatalog): [string, string][] {
  const cars = carPages(catalog)
  const noindex = noindexCarSlugs(catalog)
  return [
    ...STATIC_PAGES,
    ...(cars.length > 0 ? [["/cars", CAR_PAGES_UPDATED] as [string, string]] : []),
    ...GUIDES.map((guide): [string, string] => [guide.path, guideModified(guide)]),
    ...STATE_SLUGS.map((item): [string, string] => [`/states/${item.slug}`, STATE_PAGES_UPDATED]),
    ...cars.filter((page) => !noindex.has(page.slug)).map((page): [string, string] => [`/cars/${page.slug}`, CAR_PAGES_UPDATED]),
  ]
}

export function sitemapEntries(catalog: VehicleCatalog): SitemapEntry[] {
  return sitemapPaths(catalog).map(([path, date]) => ({ url: canonicalUrl(path), lastModified: date }))
}
export { SITE_ORIGIN }
