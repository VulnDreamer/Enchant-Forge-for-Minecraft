# Architecture

- `index.html` and `assets/css/`: static accessible form, original visual identity, responsive palette and theme.
- `data/`: release lists, normalized catalog rows, presets and two locale dictionaries. IDs are not translated.
- `version-manager.js`: release comparison, compatibility, applicability and conflict filtering.
- `command-generator.js`: validates targets; serializes SNBT and JSON separately; returns plain command text.
- `app.js` and `i18n.js`: two independent editors, output feedback, local preferences and exports. User inputs are not inserted with HTML.
- `scripts/build-offline.js`: regenerates the data script, versioned PWA cache key and fully inlined HTML. Classic scripts allow an HTTP source build and same-code standalone build without a browser module/CORS dependency.
- `sw.js`: precaches only this project's same-origin resources using scope-relative URLs. Old caches in the same scope are removed upon activation. Close old tabs and reopen to load an installed update.
- CI builds and checks the committed output, unit tests, and Chromium suite. The deploy job copies only runtime assets into the Pages artifact.

## Release procedure

1. Use a clean commit on `main`; run both test suites and check the standalone artifact digest.
2. Enable GitHub Actions as the Pages source under repository settings; run and verify the CI and deploy workflows.
3. Tag the verified commit, then create the release with the standalone HTML attached. Verify links anonymously and update About plus both READMEs.
4. Record browser validation separately from engine parser and actual in-world tests.
