import assert from "node:assert/strict"
import test from "node:test"
import { HLDI_CREDIT, HLDI_CREDIT_SHORT, HLDI_CREDIT_URL, HLDI_DISCLAIMER, HLDI_LICENSED, HLDI_NOTICE } from "./hldi-license"

// These two strings are required word for word by our license with HLDI.
// If this test fails, put the text back; don't update the test.
test("the HLDI credit and disclaimer are word for word", () => {
  assert.equal(HLDI_CREDIT, "Highway Loss Data Institute, Arlington, Virginia USA. www.iihs.org.")
  assert.equal(HLDI_CREDIT_SHORT, "Highway Loss Data Institute")
  assert.equal(
    HLDI_DISCLAIMER,
    "Use of the Data from the Highway Loss Data Institute does not constitute or imply its endorsement, recommendation or approval of NotAQuote.FYI (https://notaquote.fyi) or the Bolewood Group, LLC.",
  )
  assert.equal(HLDI_CREDIT_URL, "https://www.iihs.org")
})

test("the HLDI notice carries the license line, credit, US-only note, and disclaimer", () => {
  assert.ok(HLDI_NOTICE.includes(HLDI_LICENSED))
  assert.ok(HLDI_NOTICE.includes(HLDI_CREDIT))
  assert.ok(HLDI_NOTICE.includes(HLDI_DISCLAIMER))
  assert.match(HLDI_NOTICE, /United States market/)
  // We never say HLDI approved or endorses the site, outside its own disclaimer.
  assert.doesNotMatch(HLDI_NOTICE.replace(HLDI_DISCLAIMER, ""), /approv|endors|recommend/i)
})

test("the API and llms.txt carry HLDI's credit and disclaimer", async () => {
  const { handleCompare, handleIndex } = await import("./agent-api")
  const { SERVER_CATALOG } = await import("./agent-catalog")
  const { llmsText, llmsFullText } = await import("./agent-docs")
  const index = handleIndex(new URLSearchParams()).body as { licenses: { hldi: string } }
  assert.ok(index.licenses.hldi.includes(HLDI_CREDIT) && index.licenses.hldi.includes(HLDI_DISCLAIMER))
  const compare = handleCompare(SERVER_CATALOG, new URLSearchParams("cars=2022-honda-civic-4dr")).body as { dataCredit?: string }
  assert.equal(compare.dataCredit, HLDI_NOTICE)
  for (const text of [llmsText(), llmsFullText()]) {
    assert.ok(text.includes(HLDI_CREDIT))
    assert.ok(text.includes(HLDI_DISCLAIMER))
  }
})
