import { parseOpenUILang, resolve } from "./openui-lang.js";

const NICHES = [["hewan-raksasa", "🐘 Hewan raksasa"], ["nenek-kaya", "👵 Nenek kaya"], ["kurir", "📦 Kurir"]];
const state = { niche: localStorage.getItem("shootboard-niche") || "hewan-raksasa", angle: 0, hook: 0, duration: 30, format: "Shorts 9:16", done: new Set(), copied: false };
let tree = null, provenance = "";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".0", "")} jt` : n >= 1e3 ? `${(n / 1e3).toFixed(1).replace(".0", "")} rb` : String(Math.round(n || 0));

function chips() {
  $("#chips").innerHTML = NICHES.map(([k, label]) =>
    `<button class="chip" data-niche="${k}" aria-pressed="${state.niche === k}">${label}</button>`).join("");
  document.querySelectorAll(".chip").forEach((b) => b.onclick = () => {
    state.niche = b.dataset.niche; state.angle = 0; localStorage.setItem("shootboard-niche", state.niche); chips();
  });
}

async function load() {
  const go = $("#go"); go.disabled = true; go.textContent = "Mencari yang sedang meledak…";
  state.hook = 0; state.done = new Set(); state.copied = false;
  try {
    const res = await fetch(`/api/board?niche=${encodeURIComponent(state.niche)}&angle=${state.angle}`);
    if (!res.ok) throw new Error(await res.text());
    const h = res.headers;
    provenance = h.get("X-Generated-By") === "model"
      ? `✍️ OpenUI Lang ini DITULIS MODEL LIVE: ${h.get("X-Model")}${h.get("X-Model-Provider") ? " via " + h.get("X-Model-Provider") : ""} · ${h.get("X-Model-Tokens") || "?"} token · ${(Number(h.get("X-Model-Ms"))/1000).toFixed(1)} dtk · ${h.get("X-Generated-At")} · kode cuma memvalidasi angka`
      : `Papan dari kode (${h.get("X-Generated-By")}) — bukan output model`;
    const reader = res.body.getReader(), dec = new TextDecoder();
    let acc = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      acc += dec.decode(value, { stream: true });
      const { nodes, root } = parseOpenUILang(acc);
      if (root) { tree = resolve(root, nodes); render(); }
      $("#raw").textContent = acc; $("#raw-wrap").hidden = false;
    }
    $("#board").scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (err) {
    $("#board").innerHTML = `<div class="card"><h3>Gagal</h3>${esc(err.message)}<br>Coba klik lagi — papannya tidak akan dikarang.</div>`;
  } finally { go.disabled = false; go.textContent = "Apa yang harus saya syuting hari ini?"; }
}

// Shot lengths that always add up to the chosen duration (largest remainder),
// so a 15-second board never shows shots ending at 16s.
function shotDurations(rows, duration) {
  const base = rows.reduce((a, s) => a + s.props.seconds, 0) || 30;
  const exact = rows.map((s) => Math.max(1, s.props.seconds * duration / base));
  const out = exact.map(Math.floor);
  let left = duration - out.reduce((a, n) => a + n, 0);
  const order = exact.map((n, i) => [n - Math.floor(n), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; left > 0 && order.length; k = (k + 1) % order.length) { out[order[k][1]]++; left--; }
  for (let k = order.length - 1; left < 0 && k >= 0; k--) if (out[order[k][1]] > 1) { out[order[k][1]]--; left++; }
  return out;
}

const byKind = (kind) => (tree?.props.children || []).find((c) => c.component === kind);

function scriptText() {
  const hooks = byKind("HookSection")?.props.children || [];
  const shots = byKind("ShotList")?.props.children || [];
  const hook = hooks[state.hook]?.props;
  const lens = shotDurations(shots, state.duration);
  let t = 0;
  const rows = shots.map((s, i) => {
    const d = lens[i];
    const row = `${t}–${t + d}s  [${s.props.visual}]  "${s.props.line}"`; t += d; return row;
  });
  return [`PAPAN SYUTING — ${tree.props.niche} · ${tree.props.angle}`, `Format: ${state.format} · ${state.duration} detik`,
    hook ? `HOOK (${hook.label}): ${hook.text}\nTeks di layar: ${hook.onScreen}` : "", "", ...rows].join("\n");
}

function render() {
  if (!tree) return;
  const p = tree.props, w = byKind("WinnerCard")?.props, cands = byKind("CandidateList"),
    hooks = byKind("HookSection"), controls = byKind("FormatControls"), shots = byKind("ShotList"),
    qs = byKind("AudienceQuestions"), actions = byKind("ActionBar")?.props, r = byKind("Receipt")?.props;
  const shotRows = shots?.props.children || [];
  const lens = shotDurations(shotRows, state.duration);
  let clock = 0;
  const shotHtml = shotRows.map((s, i) => {
    const d = lens[i];
    const from = clock; clock += d;
    return `<label class="shot ${state.done.has(i) ? "done" : ""}"><span class="n">${s.props.number}</span>
      <input type="checkbox" data-shot="${i}" ${state.done.has(i) ? "checked" : ""}>
      <span class="t">${from}–${clock}s</span>
      <span><span class="visual">${esc(s.props.visual)}</span><br><span class="line">“${esc(s.props.line)}”</span></span></label>`;
  }).join("");

  $("#board").innerHTML = `
  <div class="board-head"><h2>${esc(p.heading)}</h2>
    <span class="badge ${String(p.mode).startsWith("LIVE") ? "live" : ""}">${esc(p.mode)}</span>
    <span class="angle">${esc(p.niche)} · sudut: <b>${esc(p.angle)}</b></span></div>
  ${provenance ? `<div class="card provenance">${esc(provenance)}</div>` : ""}
  <div class="grid"><div>
    ${w ? `<article class="card winner"><h3>Yang sedang meledak di niche-mu</h3>
      <div class="winner-top"><div><div class="title">${w.url ? `<a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.title)}</a>` : esc(w.title)}</div>
      <div class="meta">${esc(w.channel)} · ${esc(w.platform)} · ${fmt(w.views)} ditonton · channel ${fmt(w.audience)} · ${w.ageDays} hari</div></div>
      <div class="score">${w.outlierScore}<small>OUTLIER / 100</small></div></div>
      <p class="why"><b>Kenapa ini meledak:</b> ${esc(w.why)}</p></article>` : ""}
    ${hooks ? `<article class="card"><h3>${esc(hooks.props.heading)} — klik satu</h3><div class="hooks">
      ${hooks.props.children.map((h, i) => `<button class="hook" data-hook="${i}" aria-pressed="${state.hook === i}">
        <span class="label">${esc(h.props.label)}</span><div>${esc(h.props.text)}</div>
        <div class="screen">${esc(h.props.onScreen)}</div></button>`).join("")}</div></article>` : ""}
    ${controls ? `<article class="card"><h3>Durasi &amp; format — papan menyesuaikan sekarang</h3><div class="controls">
      <div class="grow"><span class="dur">${state.duration} detik</span>
      <input id="dur" type="range" min="15" max="60" step="5" value="${state.duration}" aria-label="Durasi detik"></div>
      <div class="seg">${["Shorts 9:16", "TikTok"].map((f) => `<button data-format="${f}" aria-pressed="${state.format === f}">${f}</button>`).join("")}</div>
      <div class="phone">${state.format === "TikTok" ? "TikTok<br>9:16" : "Shorts<br>9:16"}<br>${state.duration}s</div>
      </div></article>` : ""}
    ${shots ? `<article class="card"><h3>${esc(shots.props.heading)} · ${state.done.size}/${shotRows.length} beres</h3>${shotHtml}</article>` : ""}
    ${actions ? `<div class="actions">
      <button class="primary" id="copy">${state.copied ? "✓ Naskah tersalin" : "📋 Copy script"}</button>
      <button id="angle">↻ Ganti sudut (${(actions.angleIndex % actions.angleCount) + 1}/${actions.angleCount})</button>
      <button id="tomorrow">Besok saya balik lagi</button></div>` : ""}
  </div><div>
    ${cands ? `<article class="card"><h3>${esc(cands.props.heading)}</h3>
      ${cands.props.children.map((c) => `<div class="cand"><div class="cand-top"><span>${esc(c.props.title)}</span><b>${c.props.outlierScore}</b></div>
        <div class="meta">${esc(c.props.platform)} · ${fmt(c.props.views)} ditonton</div>
        <div class="bar"><i style="width:${Math.min(100, c.props.outlierScore)}%"></i></div></div>`).join("")}
      <p class="meta">Skor = views relatif ukuran channel + kebaruan + kecepatan. Dihitung kode, bisa diaudit di <code>server/score.js</code>.</p></article>` : ""}
    ${qs ? `<article class="card"><h3>${esc(qs.props.heading)}</h3>
      ${qs.props.children.map((x) => `<div class="q">“${esc(x.props.text)}”<small>${esc(x.props.source)}</small></div>`).join("")}</article>` : ""}
    ${r ? `<article class="card receipt" id="receipt"><h3>Bukti data</h3><dl>
      <dt>provider</dt><dd>${esc(r.provider)}</dd><dt>endpoint</dt><dd>${esc(r.endpoint)}</dd>
      <dt>runId</dt><dd>${esc(r.runId)}</dd><dt>biaya</dt><dd class="cost">${esc(r.cost)}</dd>
      <dt>diambil</dt><dd>${esc(r.fetchedAt)}</dd><dt>catatan</dt><dd>${esc(r.note)}</dd></dl></article>` : ""}
  </div></div>`;

  document.querySelectorAll("[data-hook]").forEach((b) => b.onclick = () => { state.hook = Number(b.dataset.hook); state.copied = false; render(); });
  document.querySelectorAll("[data-format]").forEach((b) => b.onclick = () => { state.format = b.dataset.format; render(); });
  document.querySelectorAll("[data-shot]").forEach((b) => b.onchange = () => { b.checked ? state.done.add(Number(b.dataset.shot)) : state.done.delete(Number(b.dataset.shot)); render(); });
  const dur = $("#dur");
  // Re-time in place while dragging: a full render() would replace the slider
  // mid-drag and kill the gesture, so only the numbers move.
  if (dur) dur.oninput = () => {
    state.duration = Number(dur.value); state.copied = false;
    $(".dur").textContent = `${state.duration} detik`;
    const ph = $(".phone"); if (ph) ph.innerHTML = `${state.format === "TikTok" ? "TikTok" : "Shorts"}<br>9:16<br>${state.duration}s`;
    let t = 0; const now = shotDurations(shotRows, state.duration);
    document.querySelectorAll(".shot .t").forEach((el, i) => {
      const d = now[i];
      el.textContent = `${t}–${t + d}s`; t += d;
    });
    const cp = $("#copy"); if (cp) cp.textContent = "📋 Copy script";
  };
  const copy = $("#copy"); if (copy) copy.onclick = async () => {
    try { await navigator.clipboard.writeText(scriptText()); }
    catch { const t = document.createElement("textarea"); t.value = scriptText(); document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
    state.copied = true; render();
  };
  const angle = $("#angle"); if (angle) angle.onclick = () => { state.angle++; load(); };
  const tom = $("#tomorrow"); if (tom) tom.onclick = () => { tom.textContent = "✓ Niche tersimpan — besok 1 klik lagi"; localStorage.setItem("shootboard-niche", state.niche); };
}

chips();
$("#go").onclick = load;
fetch("/api/health").then((r) => r.json()).then((h) => {
  const live = h.monidKey && h.inspectedEndpoints;
  $("#mode-hint").textContent = h.llm ? `Satu klik. Model live (${h.llmLabel}) menulis OpenUI Lang-nya sekarang; data contoh berlabel jelas.` : live ? "Satu klik. Data live via Monid." : "Satu klik. Mode demo $0: data contoh fiktif, berlabel jelas.";
  $("#foot-mode").textContent = h.llm ? "model live · data contoh" : live ? "live via Monid" : "demo tanpa key";
}).catch(() => {});
