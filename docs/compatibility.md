# Compatibility matrix

| Target | Enchanted item syntax | Status effects |
| --- | --- | --- |
| Java 1.8–1.12.2 | `/give <player> <item> <amount> <data> {ench:[{id:16s,lvl:5s}]}` | Target-first form; duration 0 clears a specific effect. `@s` and Java functions are unavailable before 1.12. |
| Java 1.13–1.17 | Inline `Enchantments` NBT with namespaced IDs and a short level. | `/effect give` and `/effect clear`; finite duration only. |
| Java 1.17.1–1.20.4 | Inline NBT still parses; cap generated values at 255 (uniform effective clamp introduced in 1.17.1). | `infinite` from 1.19.4. |
| Java 1.20.5–1.21.4 | Item components; emit canonical `minecraft:enchantments={levels:{…}}` and SNBT string containing JSON text for names. | `amplifier` is level minus one. |
| Java 1.21.5 through 26.4 | Emit flattened `minecraft:enchantments={…}`; name accepts raw SNBT text components. | Former effect IDs remain; Freezing added in 26.4. |
| Selected Bedrock 1.20.0–26.70 | `/give` then `/enchant` with vanilla ID and max; hold the item before each group. | `infinite` and named `clear` from 1.21.40; earlier specific removal via duration 0. Freezing from 26.70. |

## What the caps describe

- Legacy NBT stores signed shorts; 32,767 is the highest positive short. Individual code paths may apply a lower cap even on older releases. Official 1.17 server code returned 255 from a helper while the Sharpness damage path still used the larger value. 1.17.1 applied the clamp consistently for that example.
- Modern components validate their input. 255 is a data/interpretation cap, not a promise that an enchantment's behavior scales that far. Inapplicable enchantments may be stored without triggering; anvil transfer is governed by vanilla rules.
- Unwrapped item registries use `minecraft:sweeping` before 1.20.5; 1.20.5+ uses `minecraft:sweeping_edge` and Bedrock has no Sweeping Edge. Legacy ID 22 begins with Java 1.11.1. The historical protection variants stack only in Java 1.14–1.14.2; the tool applies that exception.
- Examples of effect-specific limits: underwater or zero-gravity effects depend on environment and target; high amplifier does not make every effect stronger. The UI does not interpret modded, plugin or custom data-pack rules.
- The Java picker uses release entries only from the Mojang launcher manifest. The Bedrock picker is a curated set of reference releases, not every patch. Inventory slot choice, actual execution permissions, and Bedrock combat/effect behavior are not automatically validated.
- Catalog milestones: Java copper gear 1.21.9 / Bedrock 1.21.111; spears, Lunge and Breath of the Nautilus Java 1.21.11 / Bedrock 1.21.130. Other entries include the declared introductory versions in the catalogs.

## References

- [Mojang Java release manifest](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json)
- [Java 1.17.1 and MC-131290](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-17-1)
- [Java 1.19.4](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-19-4)
- [Java 1.20.5 item components and renames](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-20-5)
- [Java 1.21.5 flattened components and text syntax](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-21-5)
- [Copper Age, Java 1.21.9](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-21-9)
- [Mounts of Mayhem, Java 1.21.11](https://www.minecraft.net/en-us/article/minecraft-java-edition-1-21-11)
- [Java 26.4](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-4)
- [Bedrock release changelogs](https://feedback.minecraft.net/hc/en-us/sections/360001186971-Release-Changelogs)
- [Bedrock 1.21.40](https://feedback.minecraft.net/hc/en-us/articles/31222183227149-Minecraft-Bedrock-Edition-1-21-40-Bundles-of-Bravery) and [Bedrock 26.70](https://feedback.minecraft.net/hc/en-us/articles/50315932701837-Minecraft-Bedrock-Edition-26-70-Changelog)
- Microsoft Learn: [Bedrock enchant](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/enchant), [Bedrock effect](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/effect)
- Supplemental history: [enchantments](https://minecraft.wiki/w/Enchanting), [effect](https://minecraft.wiki/w/Commands/effect)
