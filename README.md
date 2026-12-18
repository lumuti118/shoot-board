# Shoot Board — what should I shoot today?

**One click, no chat box.** A small Indonesian Shorts/TikTok creator opens this
in the morning, taps one button, and the answer is not an essay — it is a
shoot board: the video actually popping in their niche, why it popped, three
hooks to tap, a duration slider that re-times the shots live, a numbered shot
list with checkboxes, the questions viewers are asking, and a copy-script
button. Then they go shoot.

Built for **Burn The Chat: the OpenUI Buildathon** — Application track +
Application track.

## Run it (no keys, no install, $0)

```bash
npm start          # http://localhost:4173
npm test           # 6 tests
```

Zero dependencies, Node ≥ 20. With no keys it runs on **fictional demo data,
labelled `DATA CONTOH — fiktif, bukan live` on the screen and in the receipt**.
Nothing demo is ever presented as live.

## The idea in one number

Raw views lie to small creators. In the demo niche, a 5.6M-view video from a
3.9M-subscriber channel scores **21.1**, while an 842k-view video from a
9.1k channel, three days old, scores **91.7** — because it was watched 93×
the size of its own channel. That second one is the angle a creator with no
budget can actually use. The board shows both bars side by side, so the choice
is auditable, not vibes.

`server/score.js` is the whole formula, readable in a minute:
views relative to channel size (62%), recency (23%), dampened velocity (15%).

## How it works

```
[one click]
  → server: Monid (YouTube + TikTok search, cached, call-budgeted) or demo data
  → code: normalize, dedupe, outlier score, rank        ← all numbers born here
  → OpenUI Lang program, root first, streamed statement by statement
  → browser: parses the stream as it arrives, screen assembles itself
  → taps, not typing: hook, slider, format, checkboxes, copy, new angle
```

The server really streams OpenUI Lang — open "Lihat OpenUI Lang yang di-stream
server" under the board, or:

```bash
curl 'localhost:4173/api/board?niche=hewan-raksasa&instant=1'
# root = ShootBoard("Papan syuting hari ini", "Hewan raksasa", …, [winner, candidates, hooks, …])
# winner = WinnerCard("[Contoh] Kucing sebesar rumah…", …, 842000, 9100, 3, 91.7, …)
```

Component library (`public/openui-lang.js`, positional props, root-first):
`ShootBoard, WinnerCard, CandidateList, Candidate, HookSection, HookCard,
FormatControls, ShotList, Shot, AudienceQuestions, AudienceQuestion,
ActionBar, Receipt`.

**Renderer note, honestly:** this build ships a small dependency-free OpenUI
Lang parser/renderer instead of `@openuidev/react-lang`. Why, and the exact
swap, is in [docs/OPENUI-RENDERER.md](docs/OPENUI-RENDERER.md). The program
shape, component names and positional contract are the same either way.

**Anti-hallucination rule:** a model never invents a number. If the optional
LLM path is on, its OpenUI Lang is rejected unless it parses, carries every
required component, and repeats the computed winner title and score exactly —
otherwise the deterministic board is served. The demo can never be a blank
screen, and can never quietly become fake.

## Where Monid is the product, not a garnish

Without live social data there is no board — only yesterday's opinion. One
click is meant to spend a small, budgeted set of Monid calls across platforms
(search, then channel/profile and comments for the leaders), cache them for
45 minutes so a demo never eats a 429, and print the receipt on screen:
provider, endpoint, `runId`, cost, timestamp.

`server/monid.js` implements the official surface — `/v1/discover`,
`/v1/inspect`, `/v1/run` (200 sync and 202 + poll), `/v1/runs/:id`,
`/v1/wallet/balance`, rate-limit headers, `providerResponse.httpStatus`.

**It refuses to guess an input shape.** Per-endpoint inputs are not documented
centrally and differ by provider, so going live is deliberately two steps:

```bash
MONID_API_KEY=… npm run monid:inspect   # discover + inspect only; both free, never runs anything
# fill docs/monid-schemas.json from the real schemas: inputTemplate with {{query}}, price, platform
MONID_API_KEY=… npm start
```

Only inspected endpoints with a human-filled template are ever called, only
free ones should be listed, and the balance is printed before/after inspect.
Keys are server-side env only (`.env.example`); nothing is hardcoded.

Status today: **no Monid account/key yet, so no live call has been made and
none is claimed.** That is the next step, and the code path is ready for it.

## Live model path — the model writes the OpenUI Lang

**Update, 18 Dec 2026, after organizer feedback.** The demo now runs with the
live model path ON: `gemini-3.5-flash-lite` on Google Gemini's free tier
writes the complete OpenUI Lang program on every click.

Crucially, the model is **not given a finished board to copy**. No
deterministic program, no pre-written hooks, no pre-written shot list enter
the prompt (`server/llm.js`, and a test asserts it). It receives only:

1. the component contract (names + positional props), and
2. facts computed in code — ranked videos, outlier scores, questions, receipt.

The angle, headings, hooks, shots and every line of OpenUI Lang are the
model's own output. Code is the bouncer, not the author: the program must
parse, carry all eight components, have 3 hooks and 5 shots totalling 30s,
and repeat every computed fact exactly. On a miss the model gets the
validator's error and repairs its own program once. If it still fails, the
deterministic board is served **labelled as a code fallback, never as model
output**. Provenance is on screen and in response headers (`X-Generated-By`,
`X-Model`, `X-Model-Tokens`, `X-Model-Ms`, `X-Generated-At`).

```bash
LLM_GENERATE_BOARD=1 \
LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai \
LLM_API_KEY=... LLM_MODEL=gemini-3.5-flash-lite \
LLM_PROVIDER_LABEL="Google Gemini (free tier)" npm start
```

Any OpenAI-compatible endpoint works the same way. Verified live 18 Dec 2026:
two niches, two different model-written boards in one continuous recording
(2,494 and 3,209 tokens, ~4–5s each), demo data still labelled demo —
the data is fictional, the model generation is real. Monid live data remains
the separate next step; no Monid call is claimed.

## Respect for other creators

Metadata and a source link, an original angle and script. Never someone
else's video, script or thumbnail.

## Files

| Path | What |
|---|---|
| `server/score.js` | outlier score, ranking, "why it popped" |
| `server/monid.js` | Monid client, cache, receipts, inspect-first guard |
| `server/board.js` | facts → OpenUI Lang |
| `server/llm.js` | live model writes OpenUI Lang from facts + validator/repair loop |
| `server/fixtures.js` | fictional demo data + the creator's angle playbook |
| `public/openui-lang.js` | component contract, streaming-tolerant parser |
| `public/app.js` | renderer and every tap on the board |
| `scripts/monid-inspect.js` | free discover/inspect step |
| `test/` | scoring, parser, every niche × angle, honesty, normalizer |

AI involvement is disclosed in [AI_USAGE.md](AI_USAGE.md).
