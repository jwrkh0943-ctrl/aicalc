# AI Calc Lab (`aicalc`)

Four browser-only calculators that turn AI subscription credits into money:

| Page | Question it answers |
| --- | --- |
| `index.html` | Hub, price index, what changed this month, method and disclosure |
| `ai-voice-cost-calculator.html` | ElevenLabs vs Murf vs OpenAI TTS at your monthly minutes, plus dubbing cost per language |
| `ai-shorts-clipper-calculator.html` | OpusClip vs Vizard vs Klap at your long-form hours and clip count |
| `ai-video-gen-calculator.html` | Runway vs Kling vs Google per generated second; Sora 2 kept as a retired reference |
| `llm-api-token-calculator.html` | 17 models from OpenAI, Anthropic and Google on your input/output tokens, cache and batch |

## How it is built

- Static HTML, one stylesheet, three scripts. No build step, no dependencies, no backend.
- `assets/js/data.js` — every price with its vendor, unit and source URL, plus `LAST_CHECKED`.
- `assets/js/engines.js` — pure functions (`voiceEstimate`, `clipperEstimate`, `videoEstimate`, `llmEstimate`, `choosePlan`). No DOM access, so the same code is testable.
- `assets/js/app.js` — page controllers, theme toggle, copy-result.
- `dev-tests.html` — 40 assertions against hand-computed figures. Open it after any price change.

## Updating prices

1. Re-read each vendor's pricing page and edit `assets/js/data.js`.
2. Update `LAST_CHECKED` and the visible date strings on the pages plus `sitemap.xml` `lastmod`.
3. Open `dev-tests.html`, confirm 0 failures, then fix any test whose expected value legitimately changed.
4. Bump the `?v=` query on the CSS/JS links if you need to defeat a cache.

## Deployment

GitHub Pages, branch `main`, root. Pushing to `main` redeploys in about a minute.

## Affiliate links

- `https://try.elevenlabs.io/t0wwjabuaaqx` (voice page, `rel="sponsored"`)
- `https://opus.pro/?via=kihyun` (clipping page, `rel="sponsored"`)

Both are disclosed on the page and in `index.html#disclosure`. Do not add affiliate codes to vendors without a programme; the video and LLM pages deliberately link nowhere.
