# Vanilla engine verification (December 13, 2026)

This verifies representative command syntax and legacy sharpness calculations, not application behavior, actual world execution, or every release. Browser and unit tests should be recorded separately. No Minecraft account, loaded world, or acceptance of the server EULA was involved.

Java archives came from the official Mojang launcher manifest; each archive SHA-1 was verified against its version record. A checksum-verified portable Microsoft OpenJDK 25 ran the Java 26.4 engine. System OpenJDK 21 ran historical probes. Do not redistribute Mojang archives or generated data dumps.

| Evidence | Versions | Result |
|---|---|---|
| Official engine command and registry reports | 1.19.3, 1.20.4, 1.20.5, 1.21.5, 26.4 | Java 1.19.3 lacks the infinite duration branch. 1.20.4 and newer tested versions have it. 26.4 registers Freezing and Breath of the Nautilus. |
| Actual item argument parser, 10 cases per version | 1.20.5, 1.21.5 | Both accept level 255 and reject 32767. 1.20.5 accepts nested or flat enchantment maps, while 1.21.5 rejects the nested levels wrapper. Named component must be a JSON-in-SNBT string in 1.20.5; use a raw SNBT text object in 1.21.5 to retain styling. Escaped apostrophe, quotes, backslash and Chinese parsed in their respective formats. |
| Actual plain-NBT enchantment queries, six levels each | 1.17, 1.17.1 | Both item-level lookups report 255 for raw Sharpness 32767. 1.17's damage helper returns a 16,384 bonus for that NBT; 1.17.1 returns 128, equal to level 255. This illustrates why the stored short, level query and gameplay helper can disagree. |
| Actual full command parser, 15 cases | 26.4 | Nine accepted: named/unbreakable/level-255 copper pickaxe; Lunge copper spear; out-of-applicability Sweeping Edge tag on spear; Freezing; Breath of the Nautilus; clear single; clear all; max seconds/amplifier; Hero of the Village. Six intentionally rejected: precomponents item NBT, nested enchantment wrapper, level 32767, 1,000,001 seconds, amplifier 256, and Bedrock's village_hero ID. Parsing unsupported Sweeping Edge on a spear does not make that item's attack sweep. |
| Bedrock documentation and release notes | 1.21.40; 1.21.130; 26.70 | Documentation only. 1.21.40 has infinite duration and explicit clear by effect; vanilla /enchant operates on equipped selected item and applies ordinary limits. No world or official Bedrock server ran here. |

Selected primary sources:
- [Mojang launcher version manifest](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json)
- [Java 1.17.1 and MC-131290](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-17-1)
- [Java 1.19.4 duration change](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-19-4)
- [Java 1.20.5 components, level codec, Sweeping Edge rename](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-20-5)
- [Java 1.21.5 flattened maps and raw SNBT styled text](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-21-5)
- [Java 1.21.9 Copper Age](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-21-9)
- [Java 1.21.11 spear, Lunge, Breath of the Nautilus](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-21-11)
- [Java 26.4 Freezing](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4)
- [Bedrock /effect](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/effect?view=minecraft-bedrock-stable)
- [Bedrock /enchant](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/enchant?view=minecraft-bedrock-stable)
- [Bedrock /give](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/commandsreference/examples/commands/give?view=minecraft-bedrock-stable)
- [Bedrock 1.21.40 effect syntax update](https://feedback.minecraft.net/hc/en-us/articles/31222183227149-Minecraft-Bedrock-Edition-1-21-40-Bundles-of-Bravery)
- [Bedrock 1.21.130 Mounts of Mayhem](https://feedback.minecraft.net/hc/en-us/articles/41446685014669-Minecraft-Bedrock-Edition-1-21-130-Mounts-of-Mayhem)
- [Bedrock 26.70 Freezing](https://feedback.minecraft.net/hc/en-us/articles/50315932701837-Minecraft-Bedrock-Edition-26-70-Changelog)
