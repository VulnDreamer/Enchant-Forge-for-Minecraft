# Changelog

## v1.2.4 — 2026-12-14

- Added a version-aware "clear all dropped items" command at the top of the page, with a copy button. The author was playing and too many dropped items were lagging the computer, so this update adds a one-click cleanup command: Java 1.8–1.10.2 uses `/kill @e[type=Item]`, Java 1.11+ and Bedrock use `/kill @e[type=item]`, following the currently selected edition and version.
- 页面最顶部新增按版本生成的「清除所有掉落物」指令，带复制按钮。作者游玩时掉落物太多导致电脑卡顿，特此更新加入一键清除指令：Java 1.8–1.10.2 为 `/kill @e[type=Item]`，Java 1.11+ 与基岩版为 `/kill @e[type=item]`，跟随当前选择的版本实时更新。

## v1.2.3 — 2026-12-13

- Service worker now activates updates immediately (`skipWaiting` + `clients.claim`), and the cache revision hash covers `manifest.json` and the PNG icons.
- Pinned all GitHub Actions to full commit SHAs; `upload-pages-artifact` updated to v4.
- Moved inline styles into CSS so the CSP no longer needs `style-src 'unsafe-inline'`.
- Custom-name truncation is now code-point safe at the 256-character boundary, with a regression test.
- Removed the optional jsdom DOM smoke test (unpinned external dependency; Chromium harness covers it).

## v1.2.2

- Use the vanilla Java version-specific chat limit (100 before 1.11, 256 since 1.11) without truncating output. Bedrock retains advisory wording.
- Warn that an unqualified command block cannot target a player with `@s`; functions depend on the executor. The selected target is not silently rewritten.
- Record the official command-format boundaries and cross-version audit scope.

## v1.2.1

### Changed
- Confirm the Minecraft edition and version on first use, then remember the selection locally when browser storage is available.
- Format output for chat, command blocks, or MCFUNCTION, and show command length. Chat includes a leading slash; command-block and function output do not.
- Omit a count of 1 where the command grammar permits it. Retain positional count/data placeholders where legacy syntax requires them.

### Compatibility notes
- Document a user-reported Java 1.20.1 Forge/Java 17 integrated-host test with **龙之冒险：新征程 v2.4a**. The report covers 37 non-curse enchantments at level 255, `Unbreakable`, and the difference between short and long command trials. It does not establish why the long command behaved differently, or a general restriction on a slash or an explicit count of 1.

## v1.2.0

### Added
- English-first UI, Simplified Chinese, locally saved theme/language, original icons, presets and independent curse toggles.
- Modular data, generators, version checks, offline build and PWA; automated regression and Chromium suites.
- Separate UI and command data, compatibility references, bilingual documentation and release workflows.

### Corrected from v1.1
- Java releases now come from the official stable manifest instead of extrapolating patch numbers.
- Java component and NBT transitions are separate; filtering prevents unavailable legacy numeric IDs, chooses the correct Sweeping identifier and explains the difference between stored, applied and effective levels.
- Equipment metadata is validated before command output. SNBT and JSON quoting are separated, and control characters cannot add an exported command line.
- Applicable/Custom modes resolve conflicts by default (Java can opt in to experimental combinations); Loyalty and Channeling do not conflict with one another.
- Bedrock output makes the held-item constraint explicit instead of presenting a Java-style bulk equip pipeline.
- Duration fallback, level/amplifier translation, independent editor state, copy errors, and consistent function export are covered by tests.
