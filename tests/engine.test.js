"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");
const files = ["data", "version-manager", "command-generator", "i18n"];
const context = vm.createContext({});
vm.runInContext(
  files
    .map((n) => fs.readFileSync("assets/js/" + n + ".js", "utf8"))
    .join("\n") +
    "\nglobalThis.exported={Forge,FORGE_DATA,t,english,getLanguage,setLanguage};",
  context,
);
const {
  Forge: F,
  FORGE_DATA: D,
  t,
  getLanguage,
  setLanguage,
} = context.exported;
const sword = { id: "diamond_sword", kind: "sword" };
const book = { id: "enchanted_book", kind: "enchanted_book" };
const sharp = { ...F.ENCH.find((e) => e.id === "sharpness"), level: 32767 };
const speed = F.BUFF.find((e) => e.id === "speed");
const effect = (v, action = "give", level = 2, d = "infinite", ed = "java") =>
  F.effectCommand(ed, v, "@p", action, speed, level, d, true);
test("numeric NBT, stored book and legacy name formatting", () => {
  assert.equal(
    F.javaCommand(sword, [sharp], "1.12.2", "@p"),
    "/give @p minecraft:diamond_sword 1 0 {ench:[{id:16s,lvl:32767s}]}",
  );
  assert.match(
    F.javaCommand(book, [sharp], "1.8.9", "@p", 1, false, "Name", true),
    /StoredEnchantments:\[\{id:16s,lvl:32767s\}\],display:\{Name:"§9Name"\}/,
  );
});
test("1.13 switches to string IDs; sweeping changes with item components", () => {
  const sweeping = {
    ...F.ENCH.find((e) => e.id === "sweeping_edge"),
    level: 3,
  };
  assert.match(
    F.javaCommand(sword, [sweeping], "1.13", "@p"),
    /Enchantments:\[\{id:"minecraft:sweeping",lvl:3s\}\]/,
  );
  assert.match(
    F.javaCommand(sword, [sweeping], "1.20.5", "@p"),
    /minecraft:enchantments=\{levels:\{"minecraft:sweeping_edge":3\}\}/,
  );
});
test("1.17.1 effective cap and modern data-component restrictions", () => {
  assert.equal(F.cap("java", "1.17"), 32767);
  assert.equal(F.cap("java", "1.17.1"), 255);
  assert.match(F.javaCommand(sword, [sharp], "1.20.4", "@p"), /lvl:255s/);
  assert.match(
    F.javaCommand(sword, [sharp], "1.21.4", "@p"),
    /enchantments=\{levels:/,
  );
  assert.match(
    F.javaCommand(sword, [sharp], "1.21.5", "@p"),
    /enchantments=\{"minecraft:sharpness":255\}/,
  );
  assert.match(
    F.javaCommand(book, [sharp], "26.4", "@p", 1, true),
    /stored_enchantments=\{"minecraft:sharpness":255\}/,
  );
  assert.doesNotMatch(
    F.javaCommand(book, [sharp], "26.4", "@p", 1, true),
    /unbreakable/,
  );
});
test("equipment and enchantment introductions", () => {
  assert.equal(F.available("1.21.9", "java", "1.21.8"), false);
  assert.equal(F.available("1.21.9", "bedrock", "1.21.111"), true);
  assert.equal(F.available("1.21.11", "bedrock", "1.21.111"), false);
  assert.equal(F.available("1.21.11", "bedrock", "1.21.130"), true);
  const s = F.ENCH.find((e) => e.id === "sweeping_edge");
  assert.equal(F.availableEnchant(s, "java", "1.11"), false);
  assert.equal(F.availableEnchant(s, "java", "1.11.1"), true);
  assert.equal(F.availableEnchant(s, "bedrock", "26.70"), false);
  assert.ok(!D.versions.java.some((v) => /rc|pre|snapshot/.test(v)));
});
test("applicability and actual pairwise exclusions", () => {
  assert.equal(F.applicable(sharp, "pickaxe", "java", "26.4"), false);
  assert.equal(F.applicable(sharp, "spear", "java", "26.4"), true);
  assert.equal(
    F.ignoresConflicts("loyalty", "channeling", "java", "26.4"),
    false,
  );
  assert.equal(
    F.ignoresConflicts("riptide", "channeling", "java", "26.4"),
    true,
  );
  assert.equal(
    F.ignoresConflicts("protection", "fire_protection", "java", "1.14.2"),
    false,
  );
  assert.equal(
    F.ignoresConflicts("protection", "fire_protection", "java", "1.14.3"),
    true,
  );
  assert.deepEqual(
    Array.from(F.safeBed([sharp, { id: "smite" }], "sword").out, (e) => e.id),
    ["sharpness"],
  );
});
test("effect potency, duration and clearing across releases", () => {
  assert.equal(effect("1.12.2"), "/effect @p speed 1000000 1 true");
  assert.equal(
    effect("1.19.3"),
    "/effect give @p minecraft:speed 1000000 1 true",
  );
  assert.equal(
    effect("1.19.4"),
    "/effect give @p minecraft:speed infinite 1 true",
  );
  assert.equal(
    effect("26.4", "give", 256, 60),
    "/effect give @p minecraft:speed 60 255 true",
  );
  assert.equal(effect("1.12.2", "clear"), "/effect @p speed 0");
  assert.equal(effect("26.4", "clear"), "/effect clear @p minecraft:speed");
  assert.equal(effect("26.4", "clearall"), "/effect clear @p");
  assert.equal(
    effect("1.21.0", "clear", 1, 1, "bedrock"),
    "/effect @p speed 0",
  );
  assert.equal(
    effect("1.21.40", "clear", 1, 1, "bedrock"),
    "/effect @p clear speed",
  );
  assert.equal(
    effect("26.70", "clearall", 1, 1, "bedrock"),
    "/effect @p clear",
  );
  assert.equal(
    effect("26.70", "give", 2, "infinite", "bedrock"),
    "/effect @p speed infinite 1 true",
  );
  const instant = F.BUFF.find((e) => e.id === "instant_health");
  assert.equal(
    F.effectCommand(
      "java",
      "1.21.5",
      "@p",
      "give",
      instant,
      2,
      "infinite",
      false,
    ),
    "/effect give @p minecraft:instant_health 1 1 false",
  );
});
test("strict targets and normalized/clamped free-form input", () => {
  for (const illegal of [
    "@p\n/say test",
    "@p[tag=x]",
    "x y",
    "@p\0",
    "a".repeat(17),
  ])
    assert.equal(F.targetOK(illegal, "java", "26.4"), false);
  assert.equal(F.targetOK("@s", "java", "1.11.2"), false);
  assert.equal(F.targetOK("@a", "bedrock", "26.70"), false);
  assert.equal(F.targetOK("@a", "bedrock", "26.70", true), true);
  assert.throws(
    () => F.javaCommand(sword, [sharp], "26.4", "@p\n/kill"),
    /Invalid/,
  );
  const cmd = F.javaCommand(
    sword,
    [],
    "1.21.5",
    "@p",
    64,
    true,
    'line 1\nline 2 "Q" \\ X',
  );
  assert.ok(!/[\r\n]/.test(cmd));
  assert.ok(cmd.includes(JSON.stringify('line 1 line 2 "Q" \\ X')));
});
test("slash-free function lines / TXT command list", () => {
  assert.equal(
    F.exportLines(
      ["/give @p minecraft:diamond_sword", "/effect clear @p"],
      true,
    ),
    "give @p minecraft:diamond_sword\neffect clear @p\n",
  );
  assert.equal(
    F.exportLines(["/give @p minecraft:diamond_sword"]),
    "/give @p minecraft:diamond_sword",
  );
});
test("English default, Chinese switch and stable catalog IDs", () => {
  assert.equal(getLanguage(), "en-US");
  assert.equal(t("速度"), "Speed");
  setLanguage("zh-CN");
  assert.equal(t("速度"), "速度");
  assert.equal(speed.id, "speed");
  setLanguage("unrecognized");
  assert.equal(t("速度"), "Speed");
  assert.deepEqual(
    Object.keys(D.locales["en-US"]),
    Object.keys(D.locales["zh-CN"]),
  );
  for (const catalog of [F.ENCH, F.BUFF, F.TYPES])
    for (const entry of catalog)
      assert.ok(Object.hasOwn(D.locales["en-US"], entry.name), entry.id);
});
test("reproducible offline output, no external scripts or styles", () => {
  const artifact = "dist/minecraft_enchantment_forge.html";
  const paths = [artifact, "sw.js", "assets/js/data.js"];
  const before = paths.map((p) => fs.readFileSync(p, "utf8"));
  execFileSync(process.execPath, ["scripts/build-offline.js"]);
  assert.deepEqual(
    paths.map((p) => fs.readFileSync(p, "utf8")),
    before,
  );
  assert.doesNotMatch(
    before[0],
    /<script[^>]*src=|<link[^>]*rel="(?:stylesheet|manifest)"|serviceWorker\.register/i,
  );
  assert.match(before[0], /const FORGE_DATA = /);
});

test("Java 1.20.1: all 37 non-curse enchantments with level 255 and Unbreakable", () => {
  const v = "1.20.1";
  const helmet = { id: "netherite_helmet", kind: "helmet" };
  const expectedIds =
    "protection fire_protection blast_protection projectile_protection feather_falling respiration aqua_affinity thorns depth_strider frost_walker soul_speed swift_sneak sharpness smite bane_of_arthropods knockback fire_aspect looting sweeping efficiency silk_touch fortune luck_of_the_sea lure power punch flame infinity multishot piercing quick_charge loyalty impaling riptide channeling unbreaking mending".split(" ");
  const entries = F.ENCH.filter((e) => e.cat !== "curse" && F.availableEnchant(e, "java", v))
    .map((e) => ({ ...e, level: 255 }));
  const list = expectedIds.map((id) => '{id:"minecraft:' + id + '",lvl:255s}').join(",");
  const expected = '/give @p minecraft:netherite_helmet{Enchantments:[' + list + '],Unbreakable:1b}';
  const command = F.javaCommand(helmet, entries, v, "@p", 1, true);
  assert.equal(entries.length, 37);
  assert.equal(command, expected);
  assert.equal(command.length, 1432);
  assert.equal(F.javaCommand(helmet, entries, v, "@p", 2, true), expected + " 2");
  assert.doesNotMatch(command, /[^\x20-\x7e]/u);
  assert.equal(F.formatLines([command], "chat"), expected);
  assert.equal(F.formatLines([command], "block"), expected.slice(1));
  assert.equal(F.formatLines([command, command], "function"), [expected.slice(1), expected.slice(1)].join("\n"));
  assert.equal(F.exportLines([command], true), expected.slice(1) + "\n");
});

test("give count omission across Java grammar versions and Bedrock numeric suffix", () => {
  for (const version of ["1.13", "1.20.1", "1.20.5", "1.21.4", "1.21.5", "26.4"]) {
    const base = "/give @p minecraft:diamond_sword";
    assert.equal(F.javaCommand(sword, [], version, "@p", 1), base);
    assert.equal(F.javaCommand(sword, [], version, "@p", 2), base + " 2");
    const tagged = F.javaCommand(sword, [sharp], version, "@p", 1);
    assert.match(tagged, /[}\]]$/u);
    assert.equal(F.javaCommand(sword, [sharp], version, "@p", 2), tagged + " 2");
  }
  assert.equal(F.javaCommand(sword, [], "1.12.2", "@p", 1), "/give @p minecraft:diamond_sword");
  assert.equal(F.javaCommand(sword, [], "1.12.2", "@p", 3), "/give @p minecraft:diamond_sword 3 0");
  assert.equal(F.countSuffix(1), "");
  assert.equal(F.countSuffix(2), " 2");
});

test("vanilla Java chat-input thresholds are versioned; Bedrock is advisory", () => {
  for (const v of ["1.8", "1.8.9", "1.9.4", "1.10.2"]) assert.equal(F.chatInputLimit("java", v), 100);
  for (const v of ["1.11", "1.12.2", "1.20.1", "1.20.5", "1.21.5", "26.4"]) assert.equal(F.chatInputLimit("java", v), 256);
  assert.equal(F.chatInputLimit("bedrock", "26.70"), null);
});

test("custom name truncation is code-point safe at the 256 boundary", () => {
  const name = "a".repeat(255) + "\u{1F600}" + "tail";
  const command = F.javaCommand(sword, [], "1.21.5", "@p", 1, false, name);
  assert.ok(command.includes("a".repeat(255) + "\u{1F600}"));
  assert.doesNotMatch(command, /tail/);
  assert.doesNotMatch(command, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u);
});

test("clear-drops command follows the entity ID case boundary", () => {
  // Java entity IDs were CamelCase before 1.11, lowercase from 1.11 on.
  for (const v of ["1.8", "1.8.9", "1.9.4", "1.10.2"])
    assert.equal(F.clearDropsCommand("java", v), "/kill @e[type=Item]");
  for (const v of ["1.11", "1.12.2", "1.13", "1.20.1", "1.21.5", "26.4"])
    assert.equal(F.clearDropsCommand("java", v), "/kill @e[type=item]");
  for (const v of ["1.20.0", "1.21.40", "26.70"])
    assert.equal(F.clearDropsCommand("bedrock", v), "/kill @e[type=item]");
});
