/**
 * The wording our license with the Highway Loss Data Institute (HLDI) asks the
 * site to carry wherever HLDI's data is used. The credit and the disclaimer are
 * required word for word: don't edit, shorten, or "fix" them
 * (src/lib/hldi-license.test.ts pins them). Keep the license's other terms out
 * of the site and the repository; the one thing we say about it is that the
 * data is used under license.
 */

/** The full credit, word for word. Link the "www.iihs.org" part to HLDI_CREDIT_URL. */
export const HLDI_CREDIT = "Highway Loss Data Institute, Arlington, Virginia USA. www.iihs.org."

/** The short credit, allowed only where the full one won't fit (a list of source names, a compact panel). */
export const HLDI_CREDIT_SHORT = "Highway Loss Data Institute"

/** Where the credit's "www.iihs.org" links to. */
export const HLDI_CREDIT_URL = "https://www.iihs.org"

/** The non-endorsement disclaimer, word for word. */
export const HLDI_DISCLAIMER =
  "Use of the Data from the Highway Loss Data Institute does not constitute or imply its endorsement, recommendation or approval of NotAQuote.FYI (https://notaquote.fyi) or the Bolewood Group, LLC."

/** What we may say about the license itself. */
export const HLDI_LICENSED = "Insurance loss data is used under license from the Highway Loss Data Institute."

/** HLDI's data covers US vehicles only; say so for anyone reading from outside the US. */
export const HLDI_US_ONLY = "HLDI's data applies only to vehicles in the United States market."

/** For the HLDI figures kept in the public repository and returned by the API. */
export const HLDI_REPO_TERMS =
  "HLDI's figures (the source files in data/factors/sources/ and the copies carried in src/data/model-factors.json) are HLDI's data, used under license. They're excluded from this project's MIT and CC BY 4.0 licenses, and no one else gets any right to them from this project; to reuse them, ask HLDI."

/** All of it as one plain-text paragraph, for text and JSON outputs. */
export const HLDI_NOTICE = `${HLDI_LICENSED} Credit: ${HLDI_CREDIT} ${HLDI_US_ONLY} ${HLDI_DISCLAIMER}`
