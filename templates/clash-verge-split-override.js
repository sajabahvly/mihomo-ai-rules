/**
 * Clash Verge Rev / Mihomo 全局扩展覆写脚本（按 AI 厂商独立分流版）
 * 功能：不改动原订阅配置，为 Claude、OpenAI、Gemini 与 AI 开发工具分别创建独立策略组，
 * 便于把风控最严的 Claude 固定到高纯净度美/日节点，同时让 ChatGPT / Gemini 走其他地区节点。
 *
 * 使用方法：
 *   打开 Clash Verge Rev → 配置（Profiles）→ 全局扩展脚本（Global Extend Script）粘贴保存即可。
 */

const REPO_OWNER = "sajabahvly";
const REPO_NAME = "mihomo-ai-rules";
const BRANCH = "main";

// 优先纳入美/日/新/台/英/德/韩等常用 AI 支持地区，自动排除香港、中国大陆及流量/到期提示行
const INCLUDE_REGEX = /(美国|日本|新加坡|台湾|英国|德国|韩国|US|JP|SG|TW|UK|DE|KR)/i;
const EXCLUDE_REGEX = /(香港|中国|澳门|剩余|到期|套餐|官网|流量|倍率|HK|CN|MO|Hong\s*Kong)/i;

const VENDORS = [
  { provider: "ai-claude", group: "AI-Claude", file: "claude.yaml" },
  { provider: "ai-openai", group: "AI-OpenAI", file: "openai.yaml" },
  { provider: "ai-gemini", group: "AI-Gemini", file: "gemini.yaml" },
  { provider: "ai-dev-tools", group: "AI-DevTools", file: "dev-ai-tools.yaml" },
];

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

  config["proxy-groups"] = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  config["rule-providers"] =
    config["rule-providers"] && typeof config["rule-providers"] === "object" ? config["rule-providers"] : {};
  config.rules = Array.isArray(config.rules) ? config.rules : [];

  const baseUrl = `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${BRANCH}/rules`;

  // 按顺序注册分厂商策略组与规则集（逆序 unshift 保持最终顺序清晰）
  for (let i = VENDORS.length - 1; i >= 0; i--) {
    const v = VENDORS[i];
    const existingIdx = config["proxy-groups"].findIndex((g) => g && g.name === v.group);
    const groupObj = {
      name: v.group,
      type: "select",
      proxies: [...groupProxies],
    };
    if (existingIdx >= 0) {
      config["proxy-groups"][existingIdx] = groupObj;
    } else {
      config["proxy-groups"].unshift(groupObj);
    }

    config["rule-providers"][v.provider] = {
      type: "http",
      behavior: "classical",
      format: "yaml",
      url: `${baseUrl}/${v.file}`,
      path: `./ruleset/mihomo-${v.provider}.yaml`,
      interval: 86400,
    };

    const ruleLine = `RULE-SET,${v.provider},${v.group}`;
    if (!config.rules.includes(ruleLine)) {
      config.rules.unshift(ruleLine);
    }
  }

  return config;
}
