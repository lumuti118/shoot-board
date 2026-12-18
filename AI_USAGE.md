# AI usage disclosure

This project was built with an AI coding agent, directed by the entrant.
Burn The Chat explicitly encourages coding agents (its FAQ offers an OpenUI
skill for Claude Code / Cursor / Codex), and this file exists so nobody has
to guess what the agent did.

## What the AI agent did

- Researched the official event page, OpenUI docs/repo and Monid docs, and
  wrote up the integration plan and the rules gate before any code.
- Wrote the code in this repo: scoring, Monid client, OpenUI Lang board
  generation, parser, renderer UI, tests, README, and drafts of the launch
  post and demo script.
- Wrote the fictional demo fixtures and the example hooks/shot lists.

## What the human did

- Chose the problem: it is their actual daily work — publishing Shorts and
  TikTok videos every day with no budget, deciding each morning what to make.
- Approved the concept and the constraints ($0 total, no upfront KYC, no card,
  no posting or submitting without their explicit go-ahead).
- Owns the accounts, the post, the demo recording and the entry.

## What is NOT AI-generated at runtime

- **Every number.** Views, channel size, age, outlier score and ranking come
  from data plus `server/score.js`. The live model path (on in the 18 Dec demo,
  gemini-3.5-flash-lite) writes the whole OpenUI Lang program, angle, hooks
  and shots from those facts plus the component contract only — no finished
  board is in its prompt — and is rejected if it alters any computed fact.
- **The demo data is fictional and labelled as fictional** on screen, in the
  receipt and here. It is not scraped, not real channels, and not presented
  as live. No Monid call had been made at the time of this build (no account
  yet); when live data is on, the receipt shows provider, endpoint, runId
  and cost.
- Other creators' work is not copied: metadata and a link, plus an original
  angle.

## Known limitations, stated plainly

- The official `@openuidev/react-lang` Renderer is not in this build yet — see
  `docs/OPENUI-RENDERER.md` for why and for the swap. The streamed program is
  OpenUI Lang in shape and contract; the parser here is ours and small.
- Monid endpoint input shapes are deliberately not guessed. Live mode needs
  the free discover/inspect step and a human-filled template first.
- Free social endpoints are rate-limited and their fields can have holes;
  missing numbers stay missing rather than being filled in.
