import { test } from "node:test";
import assert from "node:assert/strict";
import { parseOpenUILang, resolve, validateBoard } from "../public/openui-lang.js";
import { outlierScore, rankVideos } from "../server/score.js";
import { NICHES, fixtureReceipt } from "../server/fixtures.js";
import { buildBoard } from "../server/board.js";
import { normalizeVideos, fillTemplate } from "../server/monid.js";
import { boardProgram } from "../server/index.js";

test("outlier score beats raw views: small channel, recent, wins", () => {
  const small = { title: "s", views: 842000, audience: 9100, ageDays: 3 };
  const huge = { title: "h", views: 5600000, audience: 3900000, ageDays: 21 };
  assert.ok(outlierScore(small) > outlierScore(huge), `${outlierScore(small)} vs ${outlierScore(huge)}`);
  assert.equal(rankVideos([huge, small, small])[0].title, "s"); // dedup too
  assert.ok(outlierScore({ views: 0, audience: 0, ageDays: 0 }) >= 0);
});

test("parser: positional args, refs, arrays, escapes, streaming gaps", () => {
  const src = 'root = ShootBoard("Papan \\"hari ini\\"", "Kurir", "DEMO", "Alamat", [winner, missing])\nwinner = WinnerCard("T", "C", "TikTok", 100, 10, 2, 55.5, "kenapa", "")\nhalf = HookCard("belum sel';
  const { nodes, root, errors } = parseOpenUILang(src);
  const tree = resolve(root, nodes);
  assert.equal(tree.props.heading, 'Papan "hari ini"');
  assert.equal(tree.props.children.length, 1); // unstreamed ref skipped, no crash
  assert.equal(tree.props.children[0].props.outlierScore, 55.5);
  assert.equal(errors.length, 1); // the half line, reported not fatal
});

test("every niche x angle builds a valid, honest board", () => {
  for (const [key, niche] of Object.entries(NICHES)) {
    niche.angles.forEach((_, i) => {
      const { program, winner } = buildBoard({ nicheKey: key, niche, videos: niche.videos, questions: niche.questions, receipt: fixtureReceipt(key), mode: "DATA CONTOH — fiktif, bukan live", angleIndex: i });
      const v = validateBoard(program);
      assert.ok(v.ok, `${key}/${i}: ${v.reason}`);
      assert.ok(program.startsWith("root = ShootBoard("), "root streams first");
      assert.ok(program.includes(String(winner.outlierScore)));
      assert.match(program, /DATA CONTOH/);
      assert.match(program, /bukan data live|Bukan data live/);
      const shots = v.tree.props.children.find((c) => c.component === "ShotList").props.children;
      assert.equal(shots.reduce((a, s) => a + s.props.seconds, 0), 30, `${key}/${i} shots must total 30s`);
    });
  }
});

test("no keys -> demo board, never a fake live claim", async () => {
  const program = await boardProgram("nenek-kaya", 1);
  assert.ok(validateBoard(program).ok);
  assert.doesNotMatch(program, /LIVE via Monid/);
  assert.match(program, /belum ada panggilan Monid/);
});

test("Monid normalizer maps only present fields; templates fill {{query}}", () => {
  const rows = normalizeVideos({ items: [{ title: "A", viewCount: "12,300", channelTitle: "X" }, { nope: 1 }] }, "YouTube Shorts");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].views, 12300);
  assert.equal(rows[0].audience, 0); // missing stays missing
  assert.deepEqual(fillTemplate({ q: "{{query}}", n: 10 }, { query: "kurir" }), { q: "kurir", n: 10 });
});

test("validator rejects a chat-shaped or incomplete program", () => {
  assert.equal(validateBoard('root = ShootBoard("a","b","c","d", [])').ok, false);
  assert.equal(validateBoard("just some prose from a model").ok, false);
});

import { validateModelBoard, systemPrompt } from "../server/llm.js";
test("model validator: facts exact or rejected; prompt carries no finished board", () => {
  const niche = NICHES["kurir"];
  const mode = "OpenUI Lang ditulis MODEL LIVE · TestModel · data: DATA CONTOH — fiktif, bukan live";
  const receipt = fixtureReceipt("kurir");
  const built = buildBoard({ nicheKey: "kurir", niche, videos: niche.videos, questions: niche.questions, receipt, mode, angleIndex: 0 });
  const facts = { niche: niche.label, mode, angleIndex: 0, angleCount: 3, winner: built.winner, ranked: built.ranked.slice(0,5), questions: niche.questions, receipt };
  assert.ok(validateModelBoard(built.program, facts).ok, "a fact-exact program passes");
  assert.equal(validateModelBoard(built.program.replace(String(built.winner.outlierScore), "99.9"), facts).ok, false, "invented score rejected");
  assert.doesNotMatch(systemPrompt(), /Kucing sebesar|Jam 3 pagi|SHAPE EXAMPLE/, "no pre-written board in the prompt");
});
