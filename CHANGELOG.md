# Changelog

## v1.2.0 release candidate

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
