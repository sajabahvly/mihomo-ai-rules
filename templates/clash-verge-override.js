/**
 * Clash Verge Rev / Mihomo 全局扩展覆写脚本（AI 精准分流）
 * 功能：不改动原订阅配置，自动新增「AI-Services」手动选择策略组（默认排除香港/中国大陆节点），
 * 并将远程 AI 规则集置顶，避免 Claude / ChatGPT / Gemini 走错节点或频繁切 IP。
 *
 * 使用方法：
 *   1. 将下方 REPO_OWNER 修改为你的实际 GitHub 用户名；
 *   2. 打开 Clash Verge Rev → 配置（Profiles）→ 全局扩展脚本（Global Extend Script）粘贴保存即可。
 */

const REPO_OWNER = "sajabahvly";
const REPO_NAME = "mihomo-ai-rules";
const BRANCH = "main";

const AI_GROUP_NAME = "AI-Services";
// 优先纳入美/日/新/台/英/德/韩等常用 AI 支持地区，自动排除香港、中国大陆及流量/到期提示行
const INCLUDE_REGEX = /(美国|日本|新加坡|台湾|英国|德国|韩国|US|JP|SG|TW|UK|DE|KR)/i;
const EXCLUDE_REGEX = /(香港|中国|澳门|剩余|到期|套餐|官网|流量|倍率|HK|CN|MO|Hong\s*Kong)/i;

function main(config) {
  if (!config || typeof config !== "object") return config;

  const proxies = Array.isArray(config.proxies) ? config.proxies : [];
  const candidateNames = proxies
    .map((p) => (p && typeof p.name === "string" ? p.name : ""))
    .filter((name) => name && INCLUDE_REGEX.test(name) && !EXCLUDE_REGEX.test(name));

  const fallbackNames = proxies
    .map((p) => (p && typeof p.name === "string" ? p.name : ""))
    .filter((name) => name && !EXCLUDE_REGEX.test(name));

  const groupProxies = candidateNames.length > 0 ? candidateNames : fallbackNames;
  if (groupProxies.length === 0) {
    groupProxies.push("DIRECT");
  }

  // 1. Add or replace AI-Services select group (never use load-balance for AI sessions)
  config["proxy-groups"] = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  const existingIdx = config["proxy-groups"].findIndex((g) => g && g.name === AI_GROUP_NAME);
  const aiGroup = {
    name: AI_GROUP_NAME,
    type: "select",
    proxies: groupProxies,
  };
  if (existingIdx >= 0) {
    config["proxy-groups"][existingIdx] = aiGroup;
  } else {
    config["proxy-groups"].unshift(aiGroup);
  }

  // 2. Register rule-provider
  const baseUrl = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${BRANCH}/rules`;
  config["rule-providers"] = config["rule-providers"] && typeof config["rule-providers"] === "object"
    ? config["rule-providers"]
    : {};

  config["rule-providers"]["ai-all"] = {
    type: "http",
    behavior: "classical",
    format: "yaml",
    url: `${baseUrl}/ai-all.yaml`,
    path: "./ruleset/mihomo-ai-all.yaml",
    interval: 86400,
  };

  // 3. Prepend AI routing rule so it takes precedence over generic subscription rules
  config.rules = Array.isArray(config.rules) ? config.rules : [];
  const aiRule = `RULE-SET,ai-all,${AI_GROUP_NAME}`;
  if (!config.rules.includes(aiRule)) {
    config.rules.unshift(aiRule);
  }

  return config;
}
