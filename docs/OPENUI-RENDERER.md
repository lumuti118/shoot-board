# Official OpenUI Renderer — status and swap

## Status (17 Dec 2026)

`@openuidev/react-lang` is **not executed in this build**, and that is a
decision, not an oversight we are hiding.

During research, `@openuidev/lang-core` 1.3.0 was installed in a scratch
folder ($0, no account). The local execution environment then flagged that
third-party package content in an execution-risk check, and the rule in this
workspace is simple: flagged third-party code is not run, imported or built
on without the owner's explicit approval for that specific step. That
approval had not been given for executing the package, so we stopped instead
of working around the check.

Consequence, stated plainly: the official Renderer has **not** been proven
running here. What has been proven: the server streams an OpenUI Lang program
(root first, one statement per line, positional args, refs), and a small
dependency-free parser renders it progressively, with tests.

## Why the swap is small

The contract already lives in one place: `COMPONENT_PROPS` in
`public/openui-lang.js` — same component names, same positional order the
official library would declare with Zod (argument order = key order). The
board program does not change at all.

Swap steps, once the owner approves running the package:

1. `npm install @openuidev/react-lang zod react react-dom` (+ a bundler), or
   scaffold with `npx @openuidev/cli@latest create`.
2. Re-declare each component with `defineComponent({ name, description,
   props: z.object({…in COMPONENT_PROPS order…}), component })`, reusing the
   markup in `public/app.js`; `z.array(Child.ref)` for children,
   `action()` + `useTriggerAction()` for hook/copy/angle buttons.
3. `createLibrary({ root: "ShootBoard", components: [...] })` once at module
   scope; generate the system prompt with `library.prompt({ preamble,
   additionalRules, examples })` instead of `server/llm.js`'s hand-built one.
4. Render `<Renderer library response={accumulated} isStreaming onAction />`,
   handling `continue_conversation` (new angle) and `open_url` (source link).
5. Re-run the tests: they assert the program, not the renderer, so they stay
   valid; add one render smoke test.

Until then this repo claims exactly what it does: OpenUI Lang, streamed and
parsed for real, rendered by our own small renderer.
