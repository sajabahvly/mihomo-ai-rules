# Changelog

## v1.1.0 (2026-12-25)

- Added commonly missed AI & coding domains across rule-sets: `claude.site` (Claude Artifacts), `chat.com` (OpenAI), `jules.google.com` / `labs.google` / `aisandbox-pa.googleapis.com` (Google AI), plus Windsurf (`windsurf.com`, `windsurf.ai`, `codeium.com`), `v0.dev` / `v0.app`, `bolt.new`, `lovable.dev`, `augmentcode.com`, and `manus.im` (total 63 unique rules).
- Added `templates/clash-verge-split-override.js` for users who want separate `AI-Claude`, `AI-OpenAI`, `AI-Gemini`, and `AI-DevTools` proxy groups in Clash Verge Rev.
- Rebuilt combined `rules/ai-all.yaml` and `rules/sing-box/*.json` via `scripts/build-and-validate.mjs`.

## v1.0.0 (2026-12-22)

- Initial release with modular Mihomo (`classical` YAML) and sing-box (`source` JSON v2) AI routing rule-sets covering Claude / Claude Code, OpenAI / ChatGPT / Codex, Google Gemini / AI Studio / NotebookLM, Cursor, Perplexity, Grok, Copilot, and OpenRouter.
- Added Clash Verge Rev global extension override script (`templates/clash-verge-override.js`) that auto-creates an `AI-Services` select group while excluding HK/CN/info nodes.
- Added `scripts/build-and-validate.mjs` to validate syntax, detect duplicates, and deterministically rebuild combined YAML and sing-box JSON files.
