// Step 1 of going live, and the only safe one: discover + inspect are free,
// `run` is the only billable call and this script never makes it.
//
//   MONID_API_KEY=... npm run monid:inspect -- "youtube search" "tiktok search"
//
// Writes docs/monid-schemas.json with the real schemas and prices. Then a
// human fills each chosen endpoint's `inputTemplate` FROM THAT SCHEMA
// (use {{query}} where the search text goes) and sets `platform`. The server
// refuses to run anything without a template, so no input shape is ever guessed.

import { writeFile } from "node:fs/promises";
import { discover, inspect, balance, hasMonidKey } from "../server/monid.js";

if (!hasMonidKey()) { console.error("Set MONID_API_KEY first (server-side only, never commit it)."); process.exit(1); }
const queries = process.argv.slice(2).length ? process.argv.slice(2) : ["youtube search", "tiktok search", "youtube comments"];
console.log("balance before:", JSON.stringify((await balance()).json));

const found = [];
for (const q of queries) {
  const d = await discover(q);
  console.log(`\ndiscover ${JSON.stringify(q)} -> HTTP ${d.status}`);
  console.log(JSON.stringify(d.json, null, 2).slice(0, 4000));
  found.push({ query: q, discover: d.json });
}
await writeFile(new URL("../docs/monid-discover.json", import.meta.url), JSON.stringify(found, null, 2));
console.log("\nWrote docs/monid-discover.json.");
console.log("Pick FREE endpoints from it, then inspect each one explicitly:");
console.log('  node -e \'import("./server/monid.js").then(async m=>console.log(JSON.stringify((await m.inspect("PROVIDER","/endpoint")).json,null,2)))\'');
console.log("Save the schemas + prices into docs/monid-schemas.json as:");
console.log(JSON.stringify({ endpoints: [{ provider: "<from discover>", endpoint: "<from discover>", platform: "YouTube Shorts", price: "<from inspect>", schema: "<paste inspect output>", inputTemplate: null }] }, null, 2));
console.log("Fill inputTemplate from the schema ({{query}} = search text). Check balance again — discover/inspect must not have moved it.");
console.log("balance after:", JSON.stringify((await balance()).json));
