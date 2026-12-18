import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { NICHES, fixtureReceipt } from "./fixtures.js";
import { buildBoard } from "./board.js";
import { hasMonidKey, liveVideos, loadEndpointConfig } from "./monid.js";
import { llmBoard, llmConfigured, llmLabel } from "./llm.js";

const PUBLIC = new URL("../public/", import.meta.url).pathname;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };
const PORT = Number(process.env.PORT || 4173);

async function boardResult(nicheKey, angleIndex) {
  const niche = NICHES[nicheKey] || NICHES["hewan-raksasa"];
  const key = NICHES[nicheKey] ? nicheKey : "hewan-raksasa";
  let videos = niche.videos, receipt = fixtureReceipt(key), mode = "DATA CONTOH — fiktif, bukan live";
  if (hasMonidKey() && (await loadEndpointConfig()).length) {
    try {
      const live = await liveVideos(key, niche.query);
      videos = live.videos; receipt = live.receipt;
      mode = live.cached ? "LIVE via Monid (cache 45 mnt)" : "LIVE via Monid";
    } catch (err) {
      receipt = { ...fixtureReceipt(key), note: `Monid gagal (${err.message}) — menampilkan data contoh, bukan data live.` };
      mode = "DATA CONTOH — Monid gagal, lihat bukti di bawah";
    }
  }
  const built = buildBoard({ nicheKey: key, niche, videos, questions: niche.questions, receipt, mode, angleIndex });
  if (llmConfigured()) {
    // The model gets facts + the component contract only. built.program is
    // deliberately NOT passed: no finished board to copy, no pre-written
    // hooks or shots. Ranking/scores stay code-computed and validated.
    const modelMode = `OpenUI Lang ditulis MODEL LIVE · ${llmLabel()} · data: ${mode}`;
    try {
      const { program, meta } = await llmBoard({
        niche: niche.label, mode: modelMode, angleIndex, angleCount: niche.angles.length,
        winner: built.winner, ranked: built.ranked.slice(0, 5),
        questions: niche.questions, receipt,
      });
      return { program, meta: { generatedBy: "model", ...meta } };
    } catch (err) {
      const fb = buildBoard({ nicheKey: key, niche, videos, questions: niche.questions,
        receipt: { ...receipt, note: `Model live gagal (${err.message}) — ini papan cadangan dari kode, BUKAN output model. ${receipt.note}` },
        mode: `CADANGAN KODE — model gagal · data: ${mode}`, angleIndex });
      return { program: fb.program, meta: { generatedBy: "code-fallback", error: err.message } };
    }
  }
  return { program: built.program, meta: { generatedBy: "code-no-model-configured" } };
}
const boardProgram = async (n, a) => (await boardResult(n, a)).program;

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname === "/api/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, monidKey: hasMonidKey(), inspectedEndpoints: (await loadEndpointConfig()).length, llm: Boolean(llmConfigured()), llmLabel: llmConfigured() ? llmLabel() : null, niches: Object.keys(NICHES) }));
    }
    if (url.pathname === "/api/board") {
      const { program, meta } = await boardResult(url.searchParams.get("niche") || "hewan-raksasa", Number(url.searchParams.get("angle") || 0));
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-OpenUI-Lang": "1",
        "X-Generated-By": meta.generatedBy, "X-Model": meta.model || "", "X-Model-Provider": meta.provider || "",
        "X-Model-Run-Id": meta.runId || "", "X-Model-Tokens": String(meta.usage?.total_tokens || ""),
        "X-Model-Ms": String(meta.ms || ""), "X-Model-Attempts": String(meta.attempts || ""),
        "X-Generated-At": meta.generatedAt || "" });
      // Stream statement by statement so the screen visibly assembles itself,
      // the same shape a model stream arrives in.
      const delay = url.searchParams.get("instant") ? 0 : 55;
      for (const line of program.split("\n").filter(Boolean)) {
        res.write(line + "\n");
        if (delay) await new Promise((r) => setTimeout(r, delay));
      }
      return res.end();
    }
    const rel = url.pathname === "/" ? "index.html" : normalize(url.pathname).replace(/^\/+/, "");
    if (rel.includes("..")) { res.writeHead(400); return res.end("bad path"); }
    const body = await readFile(join(PUBLIC, rel));
    res.writeHead(200, { "Content-Type": TYPES[extname(rel)] || "application/octet-stream" });
    res.end(body);
  } catch (err) {
    res.writeHead(err.code === "ENOENT" ? 404 : 500, { "Content-Type": "text/plain" });
    res.end(err.code === "ENOENT" ? "not found" : `error: ${err.message}`);
  }
});

if (process.argv[1] === new URL(import.meta.url).pathname) {
  server.listen(PORT, () => console.log(`Shoot Board  http://localhost:${PORT}   (no chat box, one click)`));
}
export { server, boardProgram, boardResult };
