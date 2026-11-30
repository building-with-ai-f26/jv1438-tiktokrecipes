// Grocery list eval: sends the 10 test cases to /api/grocery and scores each answer against the 4 rules.
//
//   node evals/run-grocery-eval.mjs before                 # run against http://localhost:3000, save + score
//   node evals/run-grocery-eval.mjs after https://...      # run against another server
//   node evals/run-grocery-eval.mjs before --score-only    # re-score saved answers without calling the AI
//
// Answers go to evals/results/<label>.json and the scorecard to evals/results/<label>.md.
import { readFileSync, writeFileSync } from "node:fs";

const [label = "run", ...rest] = process.argv.slice(2);
const scoreOnly = rest.includes("--score-only");
const base = rest.find((a) => a.startsWith("http")) || "http://localhost:3000";
const dir = new URL("./", import.meta.url);
const { rules, cases } = JSON.parse(readFileSync(new URL("grocery-cases.json", dir)));

const SECTIONS = ["Produce", "Protein", "Dairy & Eggs", "Bakery", "Pantry", "Spices & Sauces", "Frozen", "Other"];
// Stores sell jars, bags, cans, wedges and bunches, not cups or spoonfuls.
const NOT_STORE_UNITS = /\b(cups?|tsp|tbsp|teaspoons?|tablespoons?|pinch|dash|handful|to taste|some)\b/i;
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const singular = (s) => norm(s).split(" ").map((w) => w.replace(/(es|s)$/, "")).join(" ");

async function ask(input) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(base + "/api/grocery", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
        signal: AbortSignal.timeout(300_000),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "HTTP " + res.status);
      return data;
    } catch (err) {
      if (attempt === 2) return { error: err.message };
    }
  }
}

// One check -> { ok, note }
function runCheck(check, items) {
  if (check.include) {
    const ok = items.some((i) => new RegExp(check.include, "i").test(i.item));
    return { ok, note: ok ? "" : `missing /${check.include}/` + (check.why ? ` (${check.why})` : "") };
  }
  if (check.exclude) {
    const hit = items.find((i) => new RegExp(check.exclude, "i").test(i.item));
    return { ok: !hit, note: hit ? `should not list "${hit.item}"` + (check.why ? ` (${check.why})` : "") : "" };
  }
  if (check.qty) {
    const it = items.find((i) => new RegExp(check.item, "i").test(i.item));
    const ok = !!it && new RegExp(check.qty, "i").test(it.quantity || "");
    return { ok, note: ok ? "" : it ? `"${it.item}" amount "${it.quantity}" doesn't match /${check.qty}/` : `missing /${check.item}/` };
  }
  return { ok: false, note: "bad check" };
}

// Rule 3 applies to every answer.
function storeReady(items, sections) {
  const notes = [];
  for (const i of items) {
    if (!String(i.quantity || "").trim()) notes.push(`"${i.item}" has no amount`);
    else if (NOT_STORE_UNITS.test(i.quantity)) notes.push(`"${i.item}" amount "${i.quantity}" isn't a store unit`);
    if (i.quantity && norm(i.item) && norm(i.quantity).includes(norm(i.item))) notes.push(`"${i.quantity}" repeats the name "${i.item}"`);
  }
  const seen = new Map();
  for (const i of items) { const k = singular(i.item); if (seen.has(k)) notes.push(`"${i.item}" listed twice`); seen.set(k, true); }
  for (const s of sections) if (!SECTIONS.includes(s.name)) notes.push(`unknown section "${s.name}"`);
  return { ok: notes.length === 0, notes };
}

function score(c, answer) {
  const used = [...new Set([...c.checks.map((k) => k.rule), "R3"])].sort();
  if (answer.error) return { rules: Object.fromEntries(used.map((r) => [r, { ok: false, notes: ["ERROR: " + answer.error] }])) };
  const sections = answer.sections || [];
  const items = sections.flatMap((s) => s.items || []);
  const result = {};
  for (const r of used) {
    if (r === "R3") { result.R3 = storeReady(items, sections); continue; }
    const outcomes = c.checks.filter((k) => k.rule === r).map((k) => runCheck(k, items));
    result[r] = { ok: outcomes.every((o) => o.ok), notes: outcomes.filter((o) => !o.ok).map((o) => o.note) };
  }
  return { rules: result };
}

let answers;
const file = new URL(`results/${label}.json`, dir);
if (scoreOnly) {
  answers = JSON.parse(readFileSync(file)).answers;
} else {
  console.log(`Running ${cases.length} cases against ${base} (the free model can take a few minutes)...`);
  // 5 at a time keeps us well under the app's 20-per-minute rate limit.
  answers = {};
  for (let i = 0; i < cases.length; i += 5) {
    const batch = cases.slice(i, i + 5);
    const out = await Promise.all(batch.map((c) => ask(c.input)));
    batch.forEach((c, j) => { answers[c.id] = out[j]; console.log(`  ${c.id} ${out[j].error ? "ERROR " + out[j].error : "done (" + (out[j].model || "?") + ")"}`); });
  }
  writeFileSync(file, JSON.stringify({ label, base, ranAt: new Date().toISOString(), answers }, null, 2));
}

let passed = 0, total = 0;
const lines = [`# Grocery eval: ${label}`, "", "| Case | Kind | Model | " + Object.keys(rules).join(" | ") + " | Score |", "|---|---|---|" + Object.keys(rules).map(() => "---|").join("") + "---|"];
const failures = [];
for (const c of cases) {
  const s = score(c, answers[c.id] || { error: "no answer" });
  const cells = Object.keys(rules).map((r) => (s.rules[r] ? (s.rules[r].ok ? "✅" : "❌") : "–"));
  const p = Object.values(s.rules).filter((x) => x.ok).length, t = Object.values(s.rules).length;
  passed += p; total += t;
  lines.push(`| ${c.id} ${c.name} | ${c.kind} | ${answers[c.id]?.model || "–"} | ${cells.join(" | ")} | ${p}/${t} |`);
  for (const [r, x] of Object.entries(s.rules)) if (!x.ok) failures.push(`- **${c.id} ${r}:** ${x.notes.join("; ")}`);
}
lines.push("", `**Total: ${passed}/${total} rule checks passed (${Math.round((100 * passed) / total)}%)**`, "", "Rules:", ...Object.entries(rules).map(([k, v]) => `- **${k}** ${v}`), "", "## Failures", ...(failures.length ? failures : ["None"]));
writeFileSync(new URL(`results/${label}.md`, dir), lines.join("\n") + "\n");
console.log("\n" + lines.join("\n"));
