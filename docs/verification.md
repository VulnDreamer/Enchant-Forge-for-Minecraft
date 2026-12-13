# Verification status

This is the staged v1.2.0 release candidate. No public publication or game-world test is implied by local checks.

| Level | Status |
| --- | --- |
| Node unit tests | **10 passed.** Four command formats, version limits, edition and introduction filters, conflicts, effects, escaping, export, catalogs, and reproducible offline build. |
| DOM integration | **Passed** using an isolated jsdom 27 development install. The built standalone HTML ran both editors, all four Java syntax paths, armor batch, curses, invalid targets, literal name output, and English/Chinese/theme switching. This is DOM emulation; it does not validate layout, actual downloads, clipboard APIs or service workers. |
| Chromium | **Pending.** The automation harness exists. Local Chromium was blocked at process startup by the environment's socket restriction; the cloud browser could not access the local HTTP port. A deployment runner still needs to run the test and collect desktop/mobile screenshots. |
| Minecraft Java engine | Representative cases passed in the original engine parsers/helpers without a loaded world. See [engine verification](engine-verification.md). |
| Game world/client | **Not run.** No actual world commands, Bedrock gameplay or observed effects are claimed. |
| GitHub Actions, Pages, Release | **Not run.** Publishing access unavailable for the staged commit. |

Independent engine validation: 20 item-parser cases across Java 1.20.5 and 1.21.5; 15 full-command parser cases in Java 26.4; additional official engine reports and a legacy clamping probe in 1.17 and 1.17.1. Bedrock evidence is documentary only.

To repeat the optional DOM smoke test, provide a local path to a development install of jsdom 27:

```sh
FORGE_JSDOM=/path/to/node_modules/jsdom node tests/dom-smoke.cjs
```

To run Chromium and produce actual screenshots (Chromium path varies by OS):

```sh
CHROMIUM_BIN=google-chrome FORGE_SCREENSHOTS=1 npm run test:browser
```

Follow-up priorities: verify representative commands in a real test world; add Bedrock held-item and effect edge cases; expand historical catalog evidence; verify installation and update on iOS/Safari and an Android browser.
