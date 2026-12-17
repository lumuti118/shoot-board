// A small, dependency-free parser for the subset of OpenUI Lang this app emits:
//   root = ShootBoard("Title", [winner, hooks])
//   winner = WinnerCard("...", 12.4)
// One statement per line, positional arguments, strings/numbers/booleans/
// arrays/references/component calls. It is streaming-tolerant: lines that are
// still incomplete are skipped, so the screen can grow as tokens arrive.
//
// Why not @openuidev/react-lang yet? See docs/OPENUI-RENDERER.md. The component
// library below is the contract; swapping in the official Renderer means
// re-declaring these same names/positional props with defineComponent.

export const COMPONENT_PROPS = {
  ShootBoard: ["heading", "niche", "mode", "angle", "children"],
  WinnerCard: ["title", "channel", "platform", "views", "audience", "ageDays", "outlierScore", "why", "url"],
  CandidateList: ["heading", "children"],
  Candidate: ["title", "platform", "views", "outlierScore"],
  HookSection: ["heading", "children"],
  HookCard: ["label", "text", "onScreen"],
  FormatControls: ["duration", "format"],
  ShotList: ["heading", "children"],
  Shot: ["number", "seconds", "visual", "line"],
  AudienceQuestions: ["heading", "children"],
  AudienceQuestion: ["text", "source"],
  Receipt: ["provider", "endpoint", "runId", "cost", "fetchedAt", "note"],
  ActionBar: ["angleName", "angleIndex", "angleCount"],
};

class ParseError extends Error {}

function tokenize(src) {
  const tokens = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if ("[]=(),".includes(c)) { tokens.push({ t: c }); i++; continue; }
    if (c === '"') {
      let j = i + 1, out = "";
      while (j < src.length && src[j] !== '"') {
        if (src[j] === "\\" && j + 1 < src.length) {
          const n = src[j + 1];
          out += n === "n" ? "\n" : n === "t" ? "\t" : n;
          j += 2;
        } else { out += src[j++]; }
      }
      if (j >= src.length) throw new ParseError("unterminated string");
      tokens.push({ t: "string", v: out }); i = j + 1; continue;
    }
    const num = /^-?\d+(\.\d+)?/.exec(src.slice(i));
    if (num && /[\d-]/.test(c)) { tokens.push({ t: "number", v: Number(num[0]) }); i += num[0].length; continue; }
    const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
    if (id) { tokens.push({ t: "id", v: id[0] }); i += id[0].length; continue; }
    throw new ParseError(`unexpected character ${JSON.stringify(c)}`);
  }
  return tokens;
}

export function parseOpenUILang(source) {
  const nodes = new Map();
  const errors = [];
  for (const raw of String(source).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("//")) continue;
    try {
      const toks = tokenize(line);
      let p = 0;
      const peek = () => toks[p];
      const eat = (t) => {
        if (!toks[p] || toks[p].t !== t) throw new ParseError(`expected ${t}`);
        return toks[p++];
      };
      const parseValue = () => {
        const tok = peek();
        if (!tok) throw new ParseError("unexpected end");
        if (tok.t === "string" || tok.t === "number") { p++; return tok.v; }
        if (tok.t === "[") {
          p++; const arr = [];
          if (peek()?.t !== "]") {
            arr.push(parseValue());
            while (peek()?.t === ",") { p++; arr.push(parseValue()); }
          }
          eat("]"); return arr;
        }
        if (tok.t === "id") {
          p++;
          if (tok.v === "true") return true;
          if (tok.v === "false") return false;
          if (peek()?.t === "(") return parseCall(tok.v);
          return { ref: tok.v };
        }
        throw new ParseError(`unexpected token ${tok.t}`);
      };
      const parseCall = (name) => {
        eat("(");
        const args = [];
        if (peek()?.t !== ")") {
          args.push(parseValue());
          while (peek()?.t === ",") { p++; args.push(parseValue()); }
        }
        eat(")");
        const props = {};
        (COMPONENT_PROPS[name] || []).forEach((key, idx) => { props[key] = args[idx]; });
        return { component: name, args, props };
      };
      const name = eat("id").v;
      eat("=");
      const value = parseValue();
      if (p !== toks.length) throw new ParseError("trailing tokens");
      nodes.set(name, value);
    } catch (err) {
      errors.push({ line, message: err.message });
    }
  }
  return { nodes, root: nodes.get("root") || null, errors };
}

/** Resolve {ref} values; refs that have not streamed in yet become null. */
export function resolve(value, nodes, seen = new Set()) {
  if (Array.isArray(value)) return value.map((v) => resolve(v, nodes, seen)).filter((v) => v !== null);
  if (value && typeof value === "object" && value.ref) {
    if (seen.has(value.ref) || !nodes.has(value.ref)) return null;
    return resolve(nodes.get(value.ref), nodes, new Set([...seen, value.ref]));
  }
  if (value && typeof value === "object" && value.component) {
    const props = {};
    for (const [k, v] of Object.entries(value.props)) props[k] = resolve(v, nodes, seen);
    return { component: value.component, props };
  }
  return value ?? null;
}

export function validateBoard(source) {
  const { nodes, root, errors } = parseOpenUILang(source);
  if (!root || root.component !== "ShootBoard") return { ok: false, reason: "root is not ShootBoard", errors };
  const tree = resolve(root, nodes);
  const kinds = new Set((tree.props.children || []).map((c) => c.component));
  for (const need of ["WinnerCard", "HookSection", "ShotList", "Receipt"]) {
    if (!kinds.has(need)) return { ok: false, reason: `missing ${need}`, errors };
  }
  return { ok: errors.length === 0, reason: errors.length ? "parse errors" : "", tree, errors };
}

export const q = (s) => JSON.stringify(String(s ?? ""));
