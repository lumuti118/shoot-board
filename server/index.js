import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { NICHES, fixtureReceipt } from "./fixtures.js";
import { buildBoard } from "./board.js";
import { hasMonidKey, liveVideos, loadEndpointConfig } from "./monid.js";
import { llmBoard, llmConfigured } from "./llm.js";

const PUBLIC = new URL("../public/", import.meta.url).pathname;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };
const PORT = Number(process.env.PORT || 4173);

async function boardProgram(nicheKey, angleIndex) {
  const niche = NICHES[nicheKey] || NICHES["hewan-raksasa"];
  const key = NICHES[nicheKey] ? nicheKey : "hewan-raksasa";
  let videos = niche.videos, receipt = fixtureReceipt(key), mode = "DATA CONTOH — fiktif, bukan live";
  if (hasMonidKey() && (await loadEndpointConfig()).length) {
    try {
      const live = await liveVideos(key, niche.query);
      videos = live.videos; receipt = live.receipt;
      mode = live.cached ? "LIVE via Monid (cache 45 mnt)" : "LIVE via Monid";
    } catch (err) {
      // Never a blank screen, never a silent fake: say exactly what happened.
      receipt = { ...fixtureReceipt(key), note: `Monid gagal (${err.message}) — menampilkan data contoh, bukan data live.` };
      mode = "DATA CONTOH — Monid gagal, lihat bukti di bawah";
    }
  }
  const built = buildBoard({ nicheKey: key, niche, videos, questions: niche.questions, receipt, mode, angleIndex });
  if (llmConfigured()) {
    try {
      return await llmBoard({ niche: niche.label, winner: built.winner, ranked: built.ranked.slice(0, 5), questions: niche.questions, receipt, mode }, built.program);
    } catch { /* validated-or-deterministic; the board below is always correct */ }
  }
  return built.program;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (url.pathname === "/api/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, monidKey: hasMonidKey(), inspectedEndpoints: (await loadEndpointConfig()).length, llm: Boolean(llmConfigured()), niches: Object.keys(NICHES) }));
    }
    if (url.pathname === "/api/board") {
      const program = await boardProgram(url.searchParams.get("niche") || "hewan-raksasa", Number(url.searchParams.get("angle") || 0));
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-OpenUI-Lang": "1" });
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
export { server, boardProgram };
