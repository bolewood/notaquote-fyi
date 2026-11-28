# Data license

The code in this repository is under the MIT license (see [LICENSE](LICENSE)). The data we put together is under a separate license, described here.

## Data we compile: CC BY 4.0

The tables, factors, and notes that NotAQuote.FYI contributors research and assemble are licensed under the [Creative Commons Attribution 4.0 International license (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). You can copy, share, and adapt them for any purpose, including commercial use, as long as you give credit.

That covers, for example:

- the factor bundle and source manifest in `src/data/` (except HLDI's figures carried in the factor bundle; see below)
- the state rule values and their sources (the values and citations only, not the code around them)
- the research notes and assumption logs in `data/`
- our selection and arrangement of the vehicle catalog in `public/catalog/`

## HLDI's insurance loss data: used under license, not ours to share

The Highway Loss Data Institute's (HLDI) insurance loss results are used under license from HLDI. HLDI's figures in this repository are HLDI's data:

- the source files in `data/factors/sources/` (`hldi-*.csv` and `hldi-class-subtotals-*.csv`)
- the copies of HLDI's results carried in the factor bundle, `src/data/model-factors.json` (the `vehicle` section's model and class results)

They're excluded from this project's MIT and CC BY 4.0 licenses, and nothing in this repository grants anyone else any right to them. To reuse them, ask HLDI.

Credit: Highway Loss Data Institute, Arlington, Virginia USA. www.iihs.org.

HLDI's data applies only to vehicles in the United States market.

Use of the Data from the Highway Loss Data Institute does not constitute or imply its endorsement, recommendation or approval of NotAQuote.FYI (https://notaquote.fyi) or the Bolewood Group, LLC.

If you're not sure which license a file falls under, [ask us](https://github.com/bolewood/notaquote-fyi/issues/new?template=5-question.yml).

A credit line like this is plenty:

> Data from NotAQuote.FYI contributors, https://github.com/bolewood/notaquote-fyi, licensed CC BY 4.0.

Copyright (c) 2026 Bolewood Group, LLC and contributors.

## Third-party sources keep their own terms

Much of what we compile points to, or is drawn from, other people's public information: for example NHTSA's vPIC vehicle listings, FuelEconomy.gov's vehicle file, HLDI's insurance loss and claim-frequency tables, state insurance department pages, and state statutes. Our license covers our own work, not theirs. HLDI's figures are covered above. Each third-party source keeps its own terms, and we list them, with links, on the site's **Data licenses** page (`src/app/data-licenses/page.tsx`) and in `src/data/source-manifest.json`.

If you reuse our data, please check the terms of any third-party source it relies on, too.

## Not a quote, not advice

The data is shared to help people plan. It isn't an insurance quote, and it isn't legal advice. It's provided as-is, without warranty, as described in section 5 of the CC BY 4.0 license.
