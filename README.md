<p><img src="assets/icons/forge.svg" width="64" height="64" alt="Enchant Forge logo"></p>

# Enchant Forge

![WhiteDragon](assets/whitedragon-cover.jpg)

**For Minecraft: Java & Bedrock Editions · White Dragon Lab**  
[简体中文](README_zh-CN.md)

A lightweight, offline, cross-version Minecraft enchantment and status effect command generator for Java and Bedrock Editions. No account, backend, telemetry, or third-party runtime dependencies.

**Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.**

[Open online](https://vulndreamer.github.io/Enchant-Forge-for-Minecraft/) · [Download offline HTML](https://github.com/VulnDreamer/Enchant-Forge-for-Minecraft/releases/latest/download/minecraft_enchantment_forge.html) · [Release notes](https://github.com/VulnDreamer/Enchant-Forge-for-Minecraft/releases/latest)

## Quick start

1. Confirm the **exact edition and game or server version** on first use. The selection is remembered locally when storage is available. Start with ordinary vanilla levels and a backed-up or test world.
2. Choose a single item, four-piece armor/tool kit, or preset. Pick all, only applicable, or custom enchantments. Curse of Binding and Curse of Vanishing are independent.
3. Switch to **Status effects** for buffs, debuffs, per-effect overrides, hiding particles, duration, and clearing. Level II means amplifier 1, not 2.
4. Choose **Chat** (with a leading slash), **Command block**, or **MCFUNCTION** (both without a leading slash). Copy a line or download TXT or MCFUNCTION where supported. Look at the length hint before pasting a long command. Function output needs a compatible data or behavior pack; the export is not a complete pack.

Cheats or operator permissions are required. `@s` means the executing entity; it may not point to a player when used from a console or command block.

**Java 1.21.5 example:**

```mcfunction
/give @p minecraft:diamond_sword[minecraft:enchantments={"minecraft:sharpness":5}]
```

**Bedrock example:** hold the intended sword first, then run:

```mcfunction
/enchant @s sharpness 5
```

Vanilla Bedrock cannot inject arbitrary enchantment levels, item names or unbreakability via these commands. Its equipment output is a manual, held-item workflow: issue one `/give` group, hold the new item, then run that group's `/enchant` lines. Do not run multiple groups as one function. Java can write some inapplicable or incompatible enchantments without making them work. Extreme levels can cause severe lag, abnormal movement or large drops. See the [version matrix](docs/compatibility.md), including the user-reported Java 1.20.1 Forge test and what it did not establish.

## Use offline

Download or open [the standalone HTML](dist/minecraft_enchantment_forge.html) directly in a modern browser. No server or connection is needed. For an installed PWA, open the hosted HTTPS version and allow its first load to finish; use your browser's install option if available. If browser storage is blocked, the standalone file still works. If clipboard access is blocked, select and copy the plain text manually. Language and theme preferences are stored locally when permitted.

## Develop

Requires Node.js 22 or later; no npm dependencies.

```sh
npm run build
npm test
CHROMIUM_BIN=google-chrome npm run test:browser
python3 -m http.server 8000
```

Open `http://localhost:8000/`. The build regenerates the committed catalog bundle, service worker cache revision and standalone HTML. Browser tests use a fresh Chromium profile and a local server, including a Pages-style project prefix. See [verification](docs/verification.md) for what actually ran and [architecture](docs/architecture.md) for how the build works.

## Contributors

- **White Dragon Lab**: project ownership and original concept.
- **[ChatGPT](https://chatgpt.com/)**: code refactoring, compatibility research, testing, and documentation.

[Contribute](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE) · [Minecraft Usage Guidelines](https://www.minecraft.net/en-us/usage-guidelines)

## Interface screenshots

[Desktop enchantment workbench](docs/screenshots/desktop.png) · [Mobile workbench](docs/screenshots/mobile.png)

![Desktop enchantment workbench](docs/screenshots/desktop.png)
