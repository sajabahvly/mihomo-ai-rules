import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rulesDir = path.resolve(__dirname, "../rules");
const singboxDir = path.join(rulesDir, "sing-box");
fs.mkdirSync(singboxDir, { recursive: true });

const sourceFiles = ["claude.yaml", "openai.yaml", "gemini.yaml", "dev-ai-tools.yaml"];
const validTypes = new Set(["DOMAIN", "DOMAIN-SUFFIX", "DOMAIN-KEYWORD", "IP-CIDR", "IP-CIDR6"]);

const seen = new Map();
const combined = [];
const perFileRules = {};
let errors = 0;

for (const file of sourceFiles) {
  const fullPath = path.join(rulesDir, file);
  const content = fs.readFileSync(fullPath, "utf8");
  const lines = content.split(/\r?\n/);

  if (!lines.some((l) => l.trim() === "payload:")) {
    console.error(`[ERROR] ${file}: missing 'payload:' header`);
    errors++;
    continue;
  }

  const parsed = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw || raw.startsWith("#") || raw === "payload:") continue;
    if (!raw.startsWith("- ")) {
      console.error(`[ERROR] ${file}:${i + 1}: unexpected line '${raw}'`);
      errors++;
      continue;
    }
    const rule = raw.slice(2).trim();
    const parts = rule.split(",");
    if (parts.length < 2 || !validTypes.has(parts[0]) || !parts[1].trim()) {
      console.error(`[ERROR] ${file}:${i + 1}: invalid rule format '${rule}'`);
      errors++;
      continue;
    }
    const type = parts[0];
    const value = parts[1].trim().toLowerCase();
    const normalized = `${type},${value}${parts.length > 2 ? "," + parts.slice(2).join(",") : ""}`;
    if (seen.has(normalized)) {
      console.error(`[ERROR] ${file}:${i + 1}: duplicate rule '${normalized}' (first seen in ${seen.get(normalized)})`);
      errors++;
      continue;
    }
    seen.set(normalized, `${file}:${i + 1}`);
    combined.push({ type, value, normalized });
    parsed.push({ type, value, normalized });
  }
  perFileRules[file] = parsed;
  console.log(`[OK] ${file}: ${parsed.length} valid rules`);
}

if (errors > 0) {
  console.error(`Validation failed with ${errors} error(s).`);
  process.exit(1);
}

// 1. Write combined Mihomo YAML rule-set
const outYamlPath = path.join(rulesDir, "ai-all.yaml");
const header = [
  "# Auto-generated combined AI classical rule-set for Mihomo (Clash Meta)",
  "# Do not edit manually; run `node scripts/build-and-validate.mjs` instead.",
  "payload:",
];
fs.writeFileSync(outYamlPath, [...header, ...combined.map((r) => `  - ${r.normalized}`), ""].join("\n"), "utf8");
console.log(`[BUILT] rules/ai-all.yaml (${combined.length} total unique rules)`);

// 2. Write sing-box headless source rule-set JSON files (version 2, compatible with sing-box 1.10+)
function toSingBoxRuleSet(entries) {
  const ruleObj = {};
  const domains = entries.filter((e) => e.type === "DOMAIN").map((e) => e.value);
  const suffixes = entries.filter((e) => e.type === "DOMAIN-SUFFIX").map((e) => e.value);
  const keywords = entries.filter((e) => e.type === "DOMAIN-KEYWORD").map((e) => e.value);
  const cidrs = entries.filter((e) => e.type === "IP-CIDR" || e.type === "IP-CIDR6").map((e) => e.value);

  if (domains.length) ruleObj.domain = domains;
  if (suffixes.length) ruleObj.domain_suffix = suffixes;
  if (keywords.length) ruleObj.domain_keyword = keywords;
  if (cidrs.length) ruleObj.ip_cidr = cidrs;

  return {
    version: 2,
    rules: [ruleObj],
  };
}

for (const file of sourceFiles) {
  const jsonName = file.replace(/\.yaml$/, ".json");
  const jsonPath = path.join(singboxDir, jsonName);
  const payload = toSingBoxRuleSet(perFileRules[file]);
  fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
}

const allJsonPath = path.join(singboxDir, "ai-all.json");
fs.writeFileSync(allJsonPath, JSON.stringify(toSingBoxRuleSet(combined), null, 2) + "\n", "utf8");
console.log(`[BUILT] rules/sing-box/*.json (5 files, ${combined.length} total unique rules)`);
