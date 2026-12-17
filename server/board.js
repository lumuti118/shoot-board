// Facts in, OpenUI Lang out. The deterministic program is the product's
// spine: it always works, with no key, and every number in it came from
// score.js. An LLM may re-compose the same facts (see llm.js) but its output
// is only used if it parses, contains the required components, and still
// carries the exact computed score — otherwise this program is served.

import { q } from "../public/openui-lang.js";
import { rankVideos, whyItPopped } from "./score.js";

export function buildBoard({ nicheKey, niche, videos, questions, receipt, mode, angleIndex = 0 }) {
  const ranked = rankVideos(videos);
  const winner = ranked[0];
  const angle = niche.angles[((angleIndex % niche.angles.length) + niche.angles.length) % niche.angles.length];
  const lines = [];
  // Root first, so the shell paints before the rest of the stream arrives.
  lines.push(`root = ShootBoard(${q("Papan syuting hari ini")}, ${q(niche.label)}, ${q(mode)}, ${q(angle.name)}, [winner, candidates, hooks, controls, shots, questions, actions, receipt])`);
  lines.push(`winner = WinnerCard(${q(winner.title)}, ${q(winner.channel)}, ${q(winner.platform)}, ${winner.views}, ${winner.audience}, ${winner.ageDays}, ${winner.outlierScore}, ${q(whyItPopped(winner))}, ${q(winner.url || "")})`);
  const cands = ranked.slice(0, 5);
  lines.push(`candidates = CandidateList(${q("Kenapa yang ini, bukan yang paling banyak ditonton")}, [${cands.map((_, i) => `c${i}`).join(", ")}])`);
  cands.forEach((v, i) => lines.push(`c${i} = Candidate(${q(v.title)}, ${q(v.platform)}, ${v.views}, ${v.outlierScore})`));
  lines.push(`hooks = HookSection(${q("Pilih 3 detik pertama")}, [${angle.hooks.map((_, i) => `h${i}`).join(", ")}])`);
  angle.hooks.forEach(([label, text, screen], i) => lines.push(`h${i} = HookCard(${q(label)}, ${q(text)}, ${q(screen)})`));
  lines.push(`controls = FormatControls(30, ${q("Shorts 9:16")})`);
  lines.push(`shots = ShotList(${q("Syuting ini, urut")}, [${angle.shots.map((_, i) => `s${i}`).join(", ")}])`);
  angle.shots.forEach(([seconds, visual, line], i) => lines.push(`s${i} = Shot(${i + 1}, ${seconds}, ${q(visual)}, ${q(line)})`));
  lines.push(`questions = AudienceQuestions(${q("Penonton nanya ini — bahan episode besok")}, [${questions.map((_, i) => `aq${i}`).join(", ")}])`);
  questions.forEach((x, i) => lines.push(`aq${i} = AudienceQuestion(${q(x.text)}, ${q(x.source)})`));
  lines.push(`actions = ActionBar(${q(angle.name)}, ${angleIndex}, ${niche.angles.length})`);
  lines.push(`receipt = Receipt(${q(receipt.provider)}, ${q(receipt.endpoint)}, ${q(receipt.runId)}, ${q(receipt.cost)}, ${q(receipt.fetchedAt)}, ${q(receipt.note)})`);
  return { program: lines.join("\n") + "\n", ranked, winner, angle, nicheKey };
}
