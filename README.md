# mihomo-ai-rules：Clash Verge Rev / Mihomo / sing-box AI 分流规则与全局覆写脚本

面向 **Mihomo（Clash Meta）、Clash Verge Rev、FlClash、Stash 与 sing-box（含 SFI / SFA / Karing）** 的 AI 服务精准分流规则集与全局扩展覆写脚本。

覆盖 **Claude / Claude Code（含 `claude.site` Artifacts）、OpenAI / ChatGPT / Codex / `chat.com`、Google Gemini / AI Studio / Jules / Labs / NotebookLM、Cursor、Windsurf、v0、Bolt、Lovable、Augment、Manus、Perplexity、Grok、GitHub Copilot、OpenRouter** 等常用域名，解决“订阅自带规则滞后导致 AI 走错香港/直连节点、开全局模式又拖慢国内网站”的痛点。

---

## 目录结构

```text
├── rules/
│   ├── claude.yaml               # Mihomo 规则：Anthropic / Claude / Claude Code
│   ├── openai.yaml               # Mihomo 规则：OpenAI / ChatGPT / Codex / Sora
│   ├── gemini.yaml               # Mihomo 规则：Google Gemini / AI Studio / NotebookLM
│   ├── dev-ai-tools.yaml         # Mihomo 规则：Cursor / Windsurf / v0 / Bolt / Lovable / Manus / Perplexity 等
│   ├── ai-all.yaml               # 自动合并去重后的 Mihomo 多合一规则集（63 条）
│   └── sing-box/
│       ├── claude.json           # sing-box 规则集（source JSON v2）
│       ├── openai.json
│       ├── gemini.json
│       ├── dev-ai-tools.json
│       └── ai-all.json           # 自动合并去重后的 sing-box 多合一规则集
├── templates/
│   ├── clash-verge-override.js        # Clash Verge Rev 全局扩展覆写脚本（单一 AI-Services 组）
│   ├── clash-verge-split-override.js  # Clash Verge Rev 按厂商独立分流脚本（Claude / OpenAI / Gemini 各自选节点）
│   ├── mihomo-snippet.yaml            # Mihomo / FlClash / Stash 通用 rule-providers 片段
│   └── sing-box-snippet.json          # sing-box 1.10+ 远程 rule_set 引入片段
└── scripts/
    └── build-and-validate.mjs    # 校验语法、查重并一键同步生成 ai-all.yaml 与 sing-box/*.json
```

---

## 使用方式（按客户端选择）

### 方式一：Clash Verge Rev 全局扩展覆写脚本（最推荐，不改原订阅）

适合不想每次更新订阅都手动改配置的用户，4 步搞定：

1. 打开 `templates/clash-verge-override.js` 复制全部代码（如果你想给 Claude、OpenAI、Gemini 各自指定不同出口节点，改用 `templates/clash-verge-split-override.js`）；
2. 打开 **Clash Verge Rev → 左侧「订阅（Profiles）」→ 右上角或全局配置里的「全局扩展脚本（Global Extend Script）」**，右键编辑并粘贴保存；
3. 切回你的订阅配置刷新生效；
4. 在 **代理（Proxies）** 页面顶部会出现新的 **`AI-Services`** 策略组（已自动筛掉香港、中国大陆及到期/剩余流量提示行），从中**手动固定 1 个干净的美/日/新节点**即可。

> **重要建议**：AI 策略组请始终保持 `select`（固定单节点），不要用 `load-balance` 或高频 `url-test` 自动跳节点，否则很容易触发 Claude / ChatGPT 掉登录态或风控验证。

---

### 方式二：Mihomo / FlClash / Stash 引入 `rule-providers`

参考 `templates/mihomo-snippet.yaml`，按需单独引入某一家厂商规则，或直接引入合并版 `ai-all.yaml`（设置 `interval: 86400` 每日自动拉取更新）：

```yaml
rule-providers:
  ai-all:
    type: http
    behavior: classical
    format: yaml
    url: "https://raw.githubusercontent.com/sajabahvly/mihomo-ai-rules/main/rules/ai-all.yaml"
    path: ./ruleset/mihomo-ai-all.yaml
    interval: 86400

rules:
  - RULE-SET,ai-all,AI-Services
```

---

### 方式三：sing-box（1.10+ / SFI / SFA / Karing）引入 `rule_set`

参考 `templates/sing-box-snippet.json`，直接使用 `format: "source"` 拉取 `rules/sing-box/ai-all.json`（也可只按需拉取 `claude.json` / `openai.json` / `gemini.json`）；如需 `.srs` 二进制格式，可用官方命令本地编译：

```bash
sing-box rule-set compile rules/sing-box/ai-all.json -o ai-all.srs
```

---

## 常见报错速查

| 现象 | 常见原因 | 处理建议 |
| :--- | :--- | :--- |
| 导入覆写脚本后找不到 `AI-Services` 组 | 未启用全局扩展脚本，或原订阅节点名不含常见地区关键词 | 检查脚本语法提示并按自己订阅的节点命名调整 `INCLUDE_REGEX` |
| `rule-providers` 拉取超时或更新失败 | 本机访问 `raw.githubusercontent.com` 受阻 | 先确保代理已连接再刷新规则集，或将规则文件本地保存后用 `type: file` 引用 |
| 浏览器正常，但终端里的 Claude Code / Codex 不走规则 | 未开启客户端 TUN 模式，且 Shell 未配置 `HTTPS_PROXY` | 开启 TUN 模式或为终端设置代理变量，可配合 [ai-egress-check](https://github.com/sajabahvly/ai-egress-check) 自检 |
| 老版 Clash 导入报 `rule-providers` 或协议不支持 | 客户端停止维护、内核版本过旧 | 升级至新版 Clash Verge Rev / FlClash / Mihomo 内核客户端 |

---

## 本地校验与规则构建

新增或修改 `rules/*.yaml` 中任意一条规则后，运行以下命令一次性校验语法、检测跨文件重复，并同步生成 `rules/ai-all.yaml` 与 `rules/sing-box/*.json`：

```bash
node scripts/build-and-validate.mjs
```

---

## 客户端与排障延伸文档

- **老版客户端报错或不知道下哪个维护版**：查看 [全平台 Clash / Mihomo 维护版客户端下载清单](https://ainetnotes.com/posts/clash-clients-download/)
- **开启 TUN、导入覆写脚本后仍断流或规则不生效**：查看 [Clash / Mihomo 订阅导入、TUN 模式与常见断流排障指南](https://ainetnotes.com/posts/clash-troubleshooting/)
- **分流后 Claude / Claude Code 仍遇到地区或风控提示**：查看 [Claude 与 Claude Code 代理分流及防风控实践笔记](https://ainetnotes.com/posts/claude-anti-ban/)

---

## License

[MIT](./LICENSE)
