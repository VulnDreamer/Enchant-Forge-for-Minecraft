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

## Output format and length

| Destination | Leading slash | Notes |
| --- | --- | --- |
| In-game chat | Yes | Chat can impose a length limit. A long command may need a command block or a function instead. |
| Command block | No | This is the tool’s output convention, not a claim that every command-block UI rejects a slash. |
| MCFUNCTION | No | Requires a compatible data or behavior pack and permissions. Function exports do not create a complete pack. |

Where the count is optional, a single item does not need an explicit `1`. Java 1.8–1.12.2 NBT commands retain the positional count and data fields before their NBT payload. A length indication is advisory: interface limits, mods, and the game or server version can affect where a command fits.

## User-reported game trial: Java 1.20.1 Forge

Environment: Java Edition 1.20.1, Forge, Java 17, **龙之冒险：新征程 v2.4a**, integrated host. These are the user’s observations, not results from the project’s automated tests:

- The user confirmed a single netherite helmet could store **37 non-curse enchantments at level 255** with `Unbreakable`.
- A short command succeeded with an explicit item count of `1`.
- After a long command did not work as entered, the user reported success with a form that omitted **both** the leading slash and trailing count of `1`.

The long-command comparison changed two factors together. It does not isolate the cause, establish a length limit for this pack, or show that Forge generally rejects either the slash or an explicit count. It also does not establish that every enchantment works at its stored level. To investigate, compare identical commands in the same input surface, changing one factor at a time and recording the exact error and character count.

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
- Microsoft Learn: [Bedrock give](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/give?view=minecraft-bedrock-stable), [Bedrock enchant](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/enchant), [Bedrock effect](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/effect)
- Supplemental history: [enchantments](https://minecraft.wiki/w/Enchanting), [effect](https://minecraft.wiki/w/Commands/effect)

#### Independent Java 1.20.1 reproduction

- In the original standalone v1.1, the default-name helmet case produced 1,434 ASCII characters including the slash and count. Chromium (local HTTP and `file://`) returned identical command bytes from the display, card copy, Copy All and TXT; MCFUNCTION removed the slash and added a final LF. No hidden characters were observed in this fixture.
- Using the official vanilla 1.20.1 full command parser, both the complete original line with explicit count 1 and the complete line without that count parsed. The first 256 characters alone failed inside the NBT compound. The generated vanilla command report marks the item argument as executable without the optional count.
- The checksum-verified official 1.20.1 client sets the chat input maximum to 256 UTF-16 code units (including the slash) and the command block editor to 32,500. Independently inspected vanilla 1.20.5, 1.21.5 and 26.4 clients also set chat input to 256. This is a client input limit, not a universal protocol limit, and mods may change it. See the [official version manifest](https://piston-meta.mojang.com/mc/game/version_manifest_v2.json) for the client, mappings and server metadata.
- This establishes a reproducible vanilla failure mode, not the cause of the specific Forge failure. For the 1,432-character v1.2.1 chat form, choose **Command block** to get the entire slash-free command, or use a version-matched function. Do not split a single NBT command across lines.

## Cross-version audit (v1.2.2)

| Check | Actual coverage |
| --- | --- |
| Java browser generation | All 76 selectable releases (1.8–26.4): 24 numeric-NBT, 32 namespaced-NBT, 7 wrapped-component and 13 flat-component releases. Checked item/count syntax, level cap, Unbreakable, output modes, length warnings, version confirmation, function availability and status-effect syntax/duration. |
| Java full server parser | 56 full-command cases across checksum-verified official Java 1.13, 1.13.2, 1.16.5, 1.19.3, 1.20.4, 1.20.5 and 1.21.5. Checked omission and explicit counts, full Unicode-named enchanted helmets, stored enchantments, effect application and clearing. This is not a gameplay test. |
| Legacy Java NBT parser | 6 cases across official 1.8.9 and 1.12.2: numerical-ID helmets, encoded names, and stored enchantments. This is the actual NBT argument parser, not full execution. |
| Java client chat length | Official 1.8.9, 1.10.2 and snapshot 16w36a set 100; 16w38a, 1.11, 1.12.2, 1.20.1, 1.20.5, 1.21.5 and 26.4 set 256. Counts include the leading slash and reflect vanilla chat inputs. Use a command block for long commands in releases without functions. |
| Bedrock browser generation | All 13 selectable releases (1.20.0–26.70): 1,199 equipment/material/release combinations, 10,101 base gear lines, 539 selected-enchantment checks and 957 status-effect lines. Compared official item and enchant enums, and relied on official 26.70 release notes for Freezing where the effect enum list has not caught up. No native Bedrock gameplay or parser pass claimed. |

**Execution context:** Changing output mode does not change whom a command targets. A bare command block has no executing entity, so `@s` does not select the player who activated it. Choose a player name or `@p` when appropriate. A function using `@s` needs to be run as the intended entity. See [Microsoft's command context examples](https://learn.microsoft.com/en-us/minecraft/creator/documents/commandsnewexecute). Do not blindly substitute the nearest player when another target is intended.
