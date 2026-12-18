// Live model path: an OpenAI-compatible model WRITES the OpenUI Lang program.
//
// This is the Application-track path the organizer asked to see. The model is
// NOT given a finished board to copy: no deterministic program, no pre-written
// hooks, no pre-written shot list. It receives only
//   1. the component contract (names + positional props), and
//   2. facts computed in code (ranked videos, scores, questions, receipt).
// The angle, hooks, shots, headings and every line of OpenUI Lang are the
// model's own output. Code then acts as a bouncer, not an author: the program
// must parse, carry every component, and repeat the computed facts exactly.
// On a miss the model gets the validation error and repairs its own program
// once; if it still fails, the caller falls back and SAYS so on screen.
//
// Any OpenAI-compatible endpoint works (LLM_BASE_URL / LLM_API_KEY /
// LLM_MODEL). Our demo runs DeepSeek-V4.1-Flash on AMD Token Lab's free tier.

import { COMPONENT_PROPS, validateBoard } from "../public/openui-lang.js";

export const llmConfigured = () =>
  process.env.LLM_GENERATE_BOARD === "1" && process.env.LLM_BASE_URL && process.env.LLM_MODEL;
export const llmLabel = () =>
  `${process.env.LLM_MODEL}${process.env.LLM_PROVIDER_LABEL ? ` via ${process.env.LLM_PROVIDER_LABEL}` : ""}`;

export function systemPrompt() {
  const lib = Object.entries(COMPONENT_PROPS)
    .map(([name, props]) => `${name}(${props.join(", ")})`).join("\n");
  return [
    "You are the UI generator for Shoot Board. You output ONLY OpenUI Lang.",
    "No markdown, no prose, no code fences, no comments.",
    "One statement per line: name = Component(positional, args). Strings in double quotes, numbers bare, references bare, arrays in [ ].",
    "Component library (argument order is exact, use every argument):", lib,
    "",
    "Required program shape (these reference names, root FIRST):",
    "root = ShootBoard(heading, niche, mode, angle, [winner, candidates, hooks, controls, shots, questions, actions, receipt])",
    "winner, then candidates with one Candidate per ranked video (c0..),",
    "hooks with exactly h0, h1, h2, controls, shots with exactly s0..s4,",
    "questions with one AudienceQuestion per given question (aq0..), actions, receipt.",
    "",
    "Hard rules:",
    "- Facts are computed in code and are not yours to change: copy every title, channel, platform, views, audience, ageDays, outlierScore, url, question text/source, mode and receipt field EXACTLY as given.",
    "- Everything creative IS yours: invent the angle name, headings, the why-it-popped line, 3 hooks and 5 shots. Nothing pre-written is provided.",
    "- Casual Indonesian for a small Shorts/TikTok creator who shoots today with $0. Concrete, funny, shootable on one phone. An original angle inspired by the winner, never a copy of its script.",
    "- Hooks: three different first-3-seconds (shock / number / question), each with short on-screen text.",
    "- Shots: number 1..5, seconds are integers totalling exactly 30, visual + one spoken line each, a real arc with a payoff and a tomorrow hook.",
    "- controls = FormatControls(30, \"Shorts 9:16\"). actions carries the given angleIndex and angleCount.",
    "- Keep every string on one line. Do not use double quotes inside strings; use single quotes if needed.",
  ].join("\n");
}

const clean = (s) => String(s || "").replace(/```[a-zA-Z]*|```/g, "").trim();

export function validateModelBoard(program, facts) {
  const check = validateBoard(program);
  if (!check.ok) return { ok: false, reason: check.reason + (check.errors?.length ? `: ${check.errors.map(e => e.message).join("; ")}` : "") };
  const kids = check.tree.props.children || [];
  const by = (k) => kids.find((c) => c.component === k);
  for (const need of ["WinnerCard","CandidateList","HookSection","FormatControls","ShotList","AudienceQuestions","ActionBar","Receipt"])
    if (!by(need)) return { ok: false, reason: `missing ${need}` };
  const w = by("WinnerCard").props, f = facts.winner;
  for (const k of ["title","channel","platform","views","audience","ageDays","outlierScore"])
    if (w[k] !== f[k]) return { ok: false, reason: `winner.${k} altered: got ${JSON.stringify(w[k])}, fact is ${JSON.stringify(f[k])}` };
  const cands = by("CandidateList").props.children || [];
  if (cands.length !== facts.ranked.length) return { ok: false, reason: `candidates ${cands.length}, expected ${facts.ranked.length}` };
  for (let i = 0; i < cands.length; i++)
    if (cands[i].props.title !== facts.ranked[i].title || cands[i].props.outlierScore !== facts.ranked[i].outlierScore || cands[i].props.views !== facts.ranked[i].views)
      return { ok: false, reason: `candidate ${i} facts altered` };
  const hooks = by("HookSection").props.children || [];
  const shots = by("ShotList").props.children || [];
  if (hooks.length !== 3) return { ok: false, reason: `hooks ${hooks.length}, expected 3` };
  if (shots.length !== 5) return { ok: false, reason: `shots ${shots.length}, expected 5` };
  const total = shots.reduce((a, s) => a + Number(s.props.seconds || 0), 0);
  if (total !== 30) return { ok: false, reason: `shot seconds total ${total}, expected 30` };
  if (check.tree.props.mode !== facts.mode) return { ok: false, reason: "mode label altered" };
  const r = by("Receipt").props;
  if (r.provider !== facts.receipt.provider || r.cost !== facts.receipt.cost)
    return { ok: false, reason: "receipt facts altered" };
  return { ok: true, tree: check.tree };
}

async function callModel(messages) {
  const started = Date.now();
  const res = await fetch(`${process.env.LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { ...(process.env.LLM_API_KEY ? { Authorization: `Bearer ${process.env.LLM_API_KEY}` } : {}), "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.LLM_MODEL, temperature: 0.7, max_tokens: 2000, messages }),
  });
  if ((res.status === 503 || res.status === 429) && !callModel._retried) { callModel._retried = true; await new Promise(r => setTimeout(r, 2500)); try { return await callModel(messages); } finally { callModel._retried = false; } }
  if (!res.ok) throw new Error(`LLM ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  return { text: clean(json.choices?.[0]?.message?.content), id: json.id || "", usage: json.usage || {}, ms: Date.now() - started };
}

export async function llmBoard(facts) {
  const messages = [
    { role: "system", content: systemPrompt() },
    { role: "user", content: `FACTS (computed in code; copy exactly, invent only the creative parts):\n${JSON.stringify(facts, null, 2)}\n\nWrite the complete OpenUI Lang program now. Variation seed: ${facts.angleIndex} — a different angle from other seeds.` },
  ];
  let last = "", meta = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const out = await callModel(messages);
    meta = { model: process.env.LLM_MODEL, provider: process.env.LLM_PROVIDER_LABEL || "", runId: out.id, usage: out.usage, ms: out.ms, attempts: attempt, generatedAt: new Date().toISOString() };
    const check = validateModelBoard(out.text, facts);
    if (check.ok) return { program: out.text + "\n", meta };
    last = check.reason;
    messages.push({ role: "assistant", content: out.text });
    messages.push({ role: "user", content: `Your OpenUI Lang was rejected by the validator: ${last}. Output the complete corrected program only, facts unchanged.` });
  }
  throw new Error(`model program rejected twice: ${last}`);
}
