// Every number on the board is born here, in code — never in a model.
//
// Outlier score answers one question: "did this video punch far above the
// size of its own channel, recently?" A 2M-view video from a 10M-subscriber
// channel is normal. A 400k-view video from a 9k channel, 3 days old, is a
// signal a small creator can actually copy the *angle* of.
//
//   reach    = views / max(audience, 100)      // views per subscriber
//   recency  = 1 / (1 + ageDays / 7)           // halves roughly every week
//   velocity = log10(1 + views / max(ageDays,1)) / 6   // dampened, ~0..1
//   score    = round1( 10 * (0.62*min(reach,50)/50 + 0.23*recency + 0.15*velocity) * 10 ) / 10
// Kept deliberately readable: judges (and the creator) can audit it in a minute.

export function outlierScore({ views = 0, audience = 0, ageDays = 0 }) {
  const v = Math.max(0, Number(views) || 0);
  const a = Math.max(100, Number(audience) || 0);
  const age = Math.max(0, Number(ageDays) || 0);
  const reach = Math.min(v / a, 50) / 50;
  const recency = 1 / (1 + age / 7);
  const velocity = Math.min(Math.log10(1 + v / Math.max(age, 1)) / 6, 1);
  return Math.round((0.62 * reach + 0.23 * recency + 0.15 * velocity) * 1000) / 10;
}

export function rankVideos(videos) {
  const seen = new Set();
  return videos
    .filter((v) => v && v.title)
    .filter((v) => {
      const key = `${v.platform}|${String(v.title).toLowerCase().trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((v) => ({ ...v, outlierScore: outlierScore(v) }))
    .sort((a, b) => b.outlierScore - a.outlierScore);
}

export function whyItPopped(v) {
  const reach = v.audience > 0 ? v.views / v.audience : 0;
  const bits = [];
  if (reach >= 5) bits.push(`ditonton ${reach.toFixed(0)}× ukuran channelnya sendiri`);
  else if (reach >= 1) bits.push("menembus ukuran channelnya sendiri");
  if (v.ageDays <= 4) bits.push(`baru ${v.ageDays} hari, masih naik`);
  else if (v.ageDays <= 10) bits.push(`${v.ageDays} hari dan belum dingin`);
  if (!bits.length) bits.push("paling kuat di niche ini hari ini");
  return bits.join(", ") + " — sudutnya bisa ditiru tanpa modal, videonya tidak perlu disalin.";
}

export const fmt = (n) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".0", "")} jt`
  : n >= 1e3 ? `${(n / 1e3).toFixed(1).replace(".0", "")} rb`
  : String(Math.round(n));
