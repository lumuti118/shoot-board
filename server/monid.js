// Monid client — inspect first, never guess an input shape.
//
// Official surface (docs.monid.ai, checked 17 Dec 2026):
//   POST /v1/discover   {query}                    free
//   POST /v1/inspect    {provider, endpoint}       free
//   POST /v1/run        {provider, endpoint, input}  the only billable call
//   GET  /v1/runs/:id                               poll async runs
//   GET  /v1/wallet/balance
// Sync providers answer 200 + output; async answer 202 + runId. `status` is
// the run lifecycle, `providerResponse.httpStatus` is the provider's own
// result (404 = no data, normal, not billed).
//
// The per-endpoint `input` shape is NOT documented centrally and differs by
// provider, so this code refuses to run an endpoint until
// `npm run monid:inspect` has written docs/monid-schemas.json and a human has
// filled in `inputTemplate` from the real schema ({{query}} is substituted).
// That refusal is a feature: a guessed input is how a $0 demo becomes a bill.

import { readFile } from "node:fs/promises";

const BASE = process.env.MONID_BASE_URL || "https://api.monid.ai";
export const hasMonidKey = () => Boolean(process.env.MONID_API_KEY);

async function call(path, { method = "POST", body } = {}) {
  if (!hasMonidKey()) throw new Error("MONID_API_KEY is not set");
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.MONID_API_KEY}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
  return {
    status: res.status,
    json,
    rateLimit: {
      limit: res.headers.get("ratelimit-limit"),
      remaining: res.headers.get("ratelimit-remaining"),
      reset: res.headers.get("ratelimit-reset"),
    },
  };
}

export const discover = (query) => call("/v1/discover", { body: { query } });
export const inspect = (provider, endpoint) => call("/v1/inspect", { body: { provider, endpoint } });
export const balance = () => call("/v1/wallet/balance", { method: "GET" });

export async function run(provider, endpoint, input, { pollMs = 2000, timeoutMs = 120000 } = {}) {
  const first = await call("/v1/run", { body: { provider, endpoint, input } });
  if (first.status === 429) throw Object.assign(new Error("Monid rate limit (429) — not billed, serve cache"), { code: 429 });
  if (first.status !== 202) return { ...first, receipt: receiptOf(provider, endpoint, first.json) };
  const runId = first.json.runId || first.json.id;
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    await new Promise((r) => setTimeout(r, pollMs));
    const polled = await call(`/v1/runs/${encodeURIComponent(runId)}`, { method: "GET" });
    const s = polled.json.status;
    if (s === "COMPLETED" || s === "FAILED") return { ...polled, receipt: receiptOf(provider, endpoint, polled.json) };
  }
  throw new Error(`Monid run ${runId} did not finish in ${timeoutMs}ms`);
}

function receiptOf(provider, endpoint, json = {}) {
  const micro = json.billing?.microDollars ?? json.billing?.micro_dollars;
  return {
    provider,
    endpoint,
    runId: String(json.runId || json.id || "—"),
    cost: json.price != null ? `$${json.price}` : micro != null ? `$${(micro / 1e6).toFixed(4)}` : "lihat billing run",
    fetchedAt: new Date().toISOString(),
    note: `provider HTTP ${json.providerResponse?.httpStatus ?? "?"} · hasil ${json.resultCount ?? "?"}`,
  };
}

/** Endpoint config written by scripts/monid-inspect.js, templates filled by a human. */
export async function loadEndpointConfig(path = new URL("../docs/monid-schemas.json", import.meta.url)) {
  try {
    const cfg = JSON.parse(await readFile(path, "utf8"));
    return (cfg.endpoints || []).filter((e) => e.provider && e.endpoint && e.inputTemplate);
  } catch { return []; }
}

export function fillTemplate(template, vars) {
  return JSON.parse(JSON.stringify(template).replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? "")));
}

// Provider outputs differ; pull the first array of objects we can find and map
// only fields that are actually present. Missing numbers stay 0 and are shown
// as missing — they are never invented to make a card look complete.
export function normalizeVideos(output, platform) {
  const rows = findRows(output);
  return rows.map((r) => ({
    title: pick(r, ["title", "name", "caption", "desc", "text"]) || "",
    channel: pick(r, ["channelTitle", "channel", "author", "username", "owner", "nickname"]) || "—",
    platform,
    views: num(pick(r, ["viewCount", "views", "playCount", "plays", "view_count"])),
    audience: num(pick(r, ["subscriberCount", "subscribers", "followerCount", "followers"])),
    ageDays: ageDaysOf(pick(r, ["publishedAt", "published_at", "createTime", "createdAt", "date"])),
    url: pick(r, ["url", "link", "webUrl", "shareUrl"]) || "",
  })).filter((v) => v.title);
}

function findRows(x, depth = 0) {
  if (Array.isArray(x)) return x.filter((i) => i && typeof i === "object");
  if (!x || typeof x !== "object" || depth > 4) return [];
  for (const k of ["items", "results", "videos", "data", "output", "list"]) {
    const rows = findRows(x[k], depth + 1);
    if (rows.length) return rows;
  }
  return [];
}
const pick = (o, keys) => { for (const k of keys) if (o?.[k] != null && o[k] !== "") return typeof o[k] === "object" ? (o[k].name ?? o[k].title ?? "") : o[k]; return ""; };
const num = (v) => { const n = Number(String(v).replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? n : 0; };
function ageDaysOf(v) {
  if (!v) return 0;
  const t = typeof v === "number" ? (v < 1e12 ? v * 1000 : v) : Date.parse(v);
  return Number.isFinite(t) ? Math.max(0, Math.round((Date.now() - t) / 86400000)) : 0;
}

const cache = new Map(); // niche -> {at, value}; free social endpoints are rate-limited

export async function liveVideos(niche, query, { maxCalls = 12, ttlMs = 45 * 60 * 1000 } = {}) {
  const hit = cache.get(niche);
  if (hit && Date.now() - hit.at < ttlMs) return { ...hit.value, cached: true };
  const endpoints = await loadEndpointConfig();
  if (!endpoints.length) throw new Error("no inspected Monid endpoints yet — run `npm run monid:inspect` and fill inputTemplate");
  const videos = [], receipts = [];
  for (const e of endpoints.slice(0, maxCalls)) {
    const out = await run(e.provider, e.endpoint, fillTemplate(e.inputTemplate, { query, niche }));
    receipts.push(out.receipt);
    if ((out.json.providerResponse?.httpStatus ?? 200) < 400) {
      videos.push(...normalizeVideos(out.json.output ?? out.json, e.platform || e.provider));
    }
  }
  if (!videos.length) throw new Error("Monid returned no usable videos");
  const value = { videos, receipt: { ...receipts[0], note: `${receipts.length} panggilan Monid · ` + receipts.map((r) => `${r.provider}${r.endpoint} ${r.cost}`).join(" · ") } };
  cache.set(niche, { at: Date.now(), value });
  return value;
}
