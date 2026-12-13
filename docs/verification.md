# Verification status

## Current status (v1.2.2 plus unreleased audit fixes)

- **Node unit tests: 14 passed** (`npm test`), including a code-point-safe custom-name truncation regression test. The reproducible-build test regenerates the standalone HTML, service worker and data bundle and asserts they match the committed artifacts.
- **Chromium:** covered by the CI browser harness (`npm run test:browser`); see the v1.2.2 cross-version audit section below for the 89-entry generation sweep.
- The optional jsdom DOM smoke test was removed: it depended on an unpinned external jsdom install and duplicated coverage the Chromium harness already provides.

## Historical report: v1.2.0

The table below summarizes v1.2.0, tagged at `e9b8b0bca2a49b4942ff6e21564b7d6ac29b881c`. Browser and parser checks do not establish in-game behavior.

| Level | Status |
| --- | --- |
| Node unit tests | **10 passed.** Four command formats, version limits, edition and introduction filters, conflicts, effects, escaping, export, catalogs, and reproducible offline build. |
| DOM integration | **Passed** using an isolated jsdom 27 development install. The built standalone HTML ran both editors, all four Java syntax paths, armor batch, curses, invalid targets, literal name output, and English/Chinese/theme switching. This is DOM emulation; it does not validate layout, actual downloads, clipboard APIs or service workers. |
| Chromium | **Passed** in [release CI](https://github.com/VulnDreamer/Enchant-Forge-for-Minecraft/actions/runs/49096656455), including real browser interactions, both color modes, viewport checks, downloads, standalone `file://` and service-worker offline behavior. See the [desktop and mobile screenshots](screenshots/). |
| Minecraft Java engine | Representative cases passed in the original engine parsers/helpers without a loaded world. See [engine verification](engine-verification.md). |
| Game world/client | **Not run.** No actual world commands, Bedrock gameplay or observed effects are claimed. |
| GitHub Actions, Pages, Release | **Passed.** [Pages deployment](https://github.com/VulnDreamer/Enchant-Forge-for-Minecraft/actions/runs/49096605370), [online workbench](https://vulndreamer.github.io/Enchant-Forge-for-Minecraft/), and [Release](https://github.com/VulnDreamer/Enchant-Forge-for-Minecraft/releases/tag/v1.2.0) verified. The downloaded standalone HTML SHA-256 matches the build: `959f950b22805cdff21074140688b50b778edcfa77abe4c8dbed7d2e410481b1`. |

Independent engine validation: 20 item-parser cases across Java 1.20.5 and 1.21.5; 15 full-command parser cases in Java 26.4; additional official engine reports and a legacy clamping probe in 1.17 and 1.17.1. Bedrock evidence is documentary only.

To run Chromium and produce actual screenshots (Chromium path varies by OS):

```sh
CHROMIUM_BIN=google-chrome FORGE_SCREENSHOTS=1 npm run test:browser
```

Follow-up priorities: verify representative commands in a real test world; add Bedrock held-item and effect edge cases; expand historical catalog evidence; verify installation and update on iOS/Safari and an Android browser.

## v1.2.1 patch

- **Node:** 12 tests, including an exact-output 1,432-character Java 1.20.1 regression (37 non-curse enchants, all at 255, plus Unbreakable), count handling in representative Java syntaxes, and output format checks.
- **Vanilla 1.20.1 parser:** Full original v1.1 command accepted with and without count 1; a 256-character truncation rejected. This does not identify the cause of the reported Forge behavior. See [reproduction and field report](compatibility.md).
- **Original v1.1 browser audit:** Tested on HTTP and file URLs, including copy and TXT byte equality, and the function-file transformation. The tested sample contained no hidden characters.
- **Forge:** The compatibility document records the user's observations in their own integrated game world. No fresh run of the patched release in that Forge modpack is claimed.
- **Patched browser harness:** Chromium passed version gating and persistence, all three output modes, TXT and function downloads, offline service worker, and standalone file loading. Its clipboard adapter test compares the actual text supplied at the clipboard API boundary. The DOM smoke suite (since removed; see current status above) also passed at the time.

## v1.2.2 cross-version audit

- All **89 menu entries** completed a real Chromium generation sweep (76 Java and 13 Bedrock). See the detailed [compatibility matrix](compatibility.md#cross-version-audit-v122).
- Java engine checks used the official parsers: 56 full commands across seven Java releases plus six legacy NBT-only samples on 1.8.9 and 1.12.2. No Java world or Bedrock client was loaded for these checks.
- Independent version-aware regression: 13 Node tests and Chromium CI harness locally passed, including the 100/256 boundary and the command-block/function executor notice. Native Java and Bedrock browser clipboard equality was checked separately from Minecraft.
