# Changelog

## v1.0.0 (2026-12-22)

- Initial release with modular Mihomo (`classical` YAML) and sing-box (`source` JSON v2) AI routing rule-sets covering Claude / Claude Code, OpenAI / ChatGPT / Codex, Google Gemini / AI Studio / NotebookLM, Cursor, Perplexity, Grok, Copilot, and OpenRouter.
- Added Clash Verge Rev global extension override script (`templates/clash-verge-override.js`) that auto-creates an `AI-Services` select group while excluding HK/CN/info nodes.
- Added `scripts/build-and-validate.mjs` to validate syntax, detect duplicates, and deterministically rebuild combined YAML and sing-box JSON files.
