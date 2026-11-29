// Checks that es / ca / en have exactly the same keys and that every key used in the frontend
// (t("…"), t(`prefix.${…}`), data-i18n…) exists.   Usage: node scripts/check_i18n.mjs
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "frontend");
const load = async (path) => (await import(pathToFileURL(join(root, "js/i18n/locales", path)).href)).default;

const isPlural = (v) => v && typeof v === "object" && "one" in v && "other" in v;
function merge(...dicts) {
  const out = {};
  dicts.forEach((dict) =>
    Object.entries(dict).forEach(([k, v]) => {
      const obj = v && typeof v === "object" && !Array.isArray(v) && !isPlural(v);
      out[k] = obj && out[k] && typeof out[k] === "object" ? merge(out[k], v) : v;
    }),
  );
  return out;
}
const flatten = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === "object" && !isPlural(v) ? flatten(v, key) : [key];
  });

const locales = {};
for (const code of ["es", "ca", "en"]) {
  locales[code] = merge(await load(`${code}.js`), await load(`editor/${code}.js`), await load(`platform/${code}.js`), await load(`phase4/${code}.js`));
}
const keys = Object.fromEntries(Object.entries(locales).map(([c, d]) => [c, new Set(flatten(d))]));

let problems = 0;
for (const code of ["ca", "en"]) {
  const missing = [...keys.es].filter((k) => !keys[code].has(k));
  const extra = [...keys[code]].filter((k) => !keys.es.has(k));
  if (missing.length) {
    problems += missing.length;
    console.log(`${code} missing:`, missing);
  }
  if (extra.length) {
    problems += extra.length;
    console.log(`${code} extra:`, extra);
  }
}

const files = [];
const walk = (dir) =>
  readdirSync(dir).forEach((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(js|html)$/.test(f) && !p.includes("locales")) files.push(p);
  });
walk(root);

const used = new Set();
const dynamicPrefixes = new Set();
for (const file of files) {
  const src = readFileSync(file, "utf8");
  for (const m of src.matchAll(/\bt\(\s*"([a-zA-Z0-9_.]+)"/g)) used.add(m[1]);
  for (const m of src.matchAll(/\bt\(\s*`([a-zA-Z0-9_.]+)\.\$\{/g)) dynamicPrefixes.add(m[1]);
  for (const m of src.matchAll(/data-i18n(?:-html)?="([a-zA-Z0-9_.]+)"/g)) used.add(m[1]);
  for (const m of src.matchAll(/data-i18n-attr="([^"]+)"/g)) m[1].split("|").forEach((pair) => used.add(pair.split(":")[1].trim()));
  for (const m of src.matchAll(/data-(?:title|description)-key="([a-zA-Z0-9_.]+)"/g)) used.add(m[1]);
  for (const m of src.matchAll(/(?:roleKey|key):\s*"([a-z][a-zA-Z0-9_]*\.[a-zA-Z0-9_.]+)"/g)) used.add(m[1]);
}

const exists = (k) => keys.es.has(k) || [...keys.es].some((x) => x.startsWith(`${k}.`));
const unknown = [...used].filter((k) => !exists(k));
if (unknown.length) {
  problems += unknown.length;
  console.log("used but missing in es:", unknown);
}
const unknownPrefixes = [...dynamicPrefixes].filter((p) => ![...keys.es].some((x) => x.startsWith(`${p}.`)));
if (unknownPrefixes.length) {
  problems += unknownPrefixes.length;
  console.log("dynamic prefixes missing:", unknownPrefixes);
}

console.log(`keys: es=${keys.es.size} ca=${keys.ca.size} en=${keys.en.size}; used static=${used.size}, dynamic prefixes=${dynamicPrefixes.size}`);
console.log(problems ? `${problems} problem(s)` : "OK: locales in sync and all used keys exist");
process.exit(problems ? 1 : 0);
