# Contributing / 贡献指南

Changes should preserve offline use and zero runtime dependencies. Open a dedicated branch. State the exact edition/release, expected behavior, actual behavior and how you checked it. Reports may be in English or Simplified Chinese.

- Add sources and regression cases for compatibility changes.
- Update both locales without translating game IDs. Check focus, contrast, mobile and keyboard use.
- Run `npm run build`, `npm test` and the browser tests. Keep generated output reproducible.
- Do not commit credentials, local settings, world data, or third-party game artwork.

提交前写明游戏版本、差异和验证层级。命令字符串通过，不等于游戏内验证。
