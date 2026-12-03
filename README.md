# AI Calc Lab (`aicalc`)

Six browser-only calculators that turn AI subscription credits into money, one that prices the manual work a workflow should be doing instead, and a GEO toolkit for AI search.

| Page | Question it answers |
| --- | --- |
| `index.html` | Hub, price index, what changed this month, method and disclosure |
| `ai-voice-cost-calculator.html` | ElevenLabs vs Murf vs OpenAI TTS at your monthly minutes, plus dubbing cost per language |
| `ai-shorts-clipper-calculator.html` | OpusClip vs Vizard vs Klap at your long-form hours and clip count |
| `ai-video-gen-calculator.html` | Runway vs Kling vs Google per generated second; Sora 2 kept as a retired reference |
| `llm-api-token-calculator.html` | 17 models from OpenAI, Anthropic and Google on your input/output tokens, cache and batch |
| `heygen-vs-did-cost-calculator.html` | HeyGen credits vs D-ID minutes for your monthly avatar video volume, with the 15-second rounding and the cheapest plan on each |
| `elevenlabs-character-cost-calculator.html` | Characters per video into ElevenLabs credits, the plan that covers the month, and cost per finished minute including dubbing |
| `b2b-automation-roi.html` | Manual hours vs a Make workflow: credits, annual cost, net saving, payback and ROI |
| `llms-txt-generator.html` | llms.txt generator (llmstxt.org v2.1), an auditor scored 0–100, and a robots.txt check for 15 AI crawlers |

## How it is built

- Static HTML, one stylesheet, three scripts. No build step, no dependencies, no backend.
- `assets/js/data.js` — every price with its vendor, unit and source URL, plus `LAST_CHECKED`. The Make credit ladder (`MAKE`) and the task-time assumptions (`ROI_PROCESSES`) live here too.
- `assets/js/engines.js` — pure functions (`voiceEstimate`, `clipperEstimate`, `videoEstimate`, `llmEstimate`, `roiEstimate`, `makePlanCost`, `choosePlan`). No DOM access, so the same code is testable.
- `assets/js/app.js` — page controllers, theme toggle, copy-result.
- `dev-tests.html` — 55 assertions against hand-computed figures. Open it after any price change.

## Updating prices

1. Re-read each vendor's pricing page and edit `assets/js/data.js`.
2. Update `LAST_CHECKED` and the visible date strings on the pages plus `sitemap.xml` `lastmod`.
3. Open `dev-tests.html`, confirm 0 failures, then fix any test whose expected value legitimately changed.
4. Bump the `?v=` query on the CSS/JS links if you need to defeat a cache.

Make's ladder is read from its own product feed — `https://www.make.com/api/cashier/public/products?type=PLAN` — which returns the monthly and yearly price of every credit tier for Core, Pro and Teams. Yearly prices there are the amount billed once for twelve months.

## Deployment

GitHub Pages, branch `main`, root. A commit to `main` redeploys in about a minute. Note: `git push` from the Pickle workspace returns 403 (the connection token is read-only), so deploys go through the GitHub web UI upload page, one commit per folder.

## Affiliate links

- `https://try.elevenlabs.io/t0wwjabuaaqx` (voice page, `rel="sponsored"`)
- `https://opus.pro/?via=kihyun` (clipping page, `rel="sponsored"`)
- `https://www.make.com/en/register?pc=rkh0943` (workflow ROI page, `rel="sponsored"`; Make pays 35% of subscription payments for 12 months)

All three are disclosed on the page and in `index.html#disclosure`. Do not add affiliate codes to vendors without a programme; the video and LLM pages deliberately link nowhere.
