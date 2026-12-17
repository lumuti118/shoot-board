// Optional live composition: an OpenAI-compatible model (OpenUI Gateway,
// Nebius, or any free endpoint that speaks /chat/completions) re-writes the
// angle as OpenUI Lang. Off unless LLM_BASE_URL + LLM_API_KEY + LLM_MODEL are
// set AND LLM_GENERATE_BOARD=1. Output is untrusted until validated: it must
// parse, carry every required component, and repeat the computed outlier
// score and winner title exactly. Any miss -> deterministic board, labelled.

import { COMPONENT_PROPS, validateBoard } from "../public/openui-lang.js";

export const llmConfigured = () =>
  process.env.LLM_GENERATE_BOARD === "1" && process.env.LLM_BASE_URL && process.env.LLM_API_KEY && process.env.LLM_MODEL;

export function systemPrompt() {
  const lib = Object.entries(COMPONENT_PROPS)
    .map(([name, props]) => `${name}(${props.join(", ")})`).join("\n");
  return [
    "You output ONLY OpenUI Lang. No markdown, no prose, no code fences.",
    "One statement per line: name = Component(positional, args). Root first.",
    "Component library (argument order is exact):", lib,
    "Hard rules: use only the facts given; never invent a number, title, channel or URL;",
    "copy the winner title and outlierScore exactly; root = ShootBoard(...) with children",
    "[winner, candidates, hooks, controls, shots, questions, actions, receipt];",
    "write hooks and shot lines in casual Indonesian for a small Shorts/TikTok creator;",
    "an original angle inspired by the winner, never a copy of its script.",
  ].join("\n");
}

export async function llmBoard(facts, deterministicProgram) {
  const res = await fetch(`${process.env.LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.LLM_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.LLM_MODEL,
      temperature: 0.4,
      messages: [
        { role: "system", content: systemPrompt() },
        { role: "user", content: `FACTS (computed in code):\n${JSON.stringify(facts, null, 2)}\n\nSHAPE EXAMPLE (same components, rewrite the creative text):\n${deterministicProgram}` },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const json = await res.json();
  const program = String(json.choices?.[0]?.message?.content || "").replace(/```[a-z]*|```/g, "").trim();
  const check = validateBoard(program);
  if (!check.ok) throw new Error(`LLM OpenUI Lang rejected: ${check.reason}`);
  if (!program.includes(facts.winner.title) || !program.includes(String(facts.winner.outlierScore))) {
    throw new Error("LLM OpenUI Lang rejected: facts were altered");
  }
  return program + "\n";
}
