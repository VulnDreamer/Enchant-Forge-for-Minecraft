"use strict";
const Forge = (() => {
  function compare(a, b) {
    const left = a.split(".").map(Number),
      right = b.split(".").map(Number);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      const delta = (left[i] || 0) - (right[i] || 0);
      if (delta) return Math.sign(delta);
    }
    return 0;
  }
  const ge = (a, b) => compare(a, b) >= 0;
  const syntax = (ed, v) =>
    ed === "bedrock"
      ? "bedrock"
      : !ge(v, "1.13")
        ? "numeric"
        : !ge(v, "1.20.5")
          ? "nbt"
          : !ge(v, "1.21.5")
            ? "wrapped"
            : "flat";
  const chatInputLimit = (ed, v) =>
    ed === "java" ? (ge(v, "1.11") ? 256 : 100) : null;
  const cap = (ed, v) =>
    ed === "bedrock" ? null : ge(v, "1.17.1") ? 255 : 32767;
  const infinite = (ed, v) => ge(v, ed === "java" ? "1.19.4" : "1.21.40");
  const [types, MATS] = FORGE_DATA.items;
  const TYPES = types.map(([id, name, since, group]) => ({
    id,
    name,
    since,
    group,
  }));
  const ENCH = FORGE_DATA.enchantments.map(
    ([id, name, max, cat, kinds, since, num, bed]) => ({
      id,
      name,
      max,
      cat,
      kinds: kinds.split(" "),
      since,
      num,
      bed: bed ?? id,
    }),
  );
  const BUFF = FORGE_DATA.effects.map(
    ([
      id,
      name,
      cat,
      practical,
      j = "1.8",
      b = "1.20.0",
      alias,
      instant = false,
    ]) => ({ id, name, cat, practical, j, b, alias: alias || id, instant }),
  );
  const GOD = new Set(FORGE_DATA.presets.effects.god);
  const armor = ["helmet", "chestplate", "leggings", "boots"];
  const tools = ["pickaxe", "axe", "shovel", "hoe"];
  const isArmor = (k) => armor.includes(k) || k === "turtle_helmet";
  const isDamage = (k) => !["stick", "enchanted_book"].includes(k);
  const wearable = (k) => isArmor(k) || k === "elytra";
  const bSince = {
    "1.21.11": "1.21.130",
    "1.21.9": "1.21.111",
    1.21: "1.21.0",
  };
  const available = (since, ed, v) =>
    ed === "java" ? ge(v, since) : ge(v, bSince[since] || "1.20.0");
  const availableEnchant = (e, ed, v) =>
    available(e.since, ed, v) &&
    (ed === "bedrock"
      ? e.bed !== "-"
      : syntax(ed, v) !== "numeric" || Number.isInteger(e.num));
  function applicable(e, k, ed, v) {
    if (k === "enchanted_book") return ed === "java";
    if (k === "stick") return false;
    if (e.id === "vanishing_curse" && k === "carved_pumpkin") return true;
    if (
      k === "hoe" &&
      ["efficiency", "silk_touch", "fortune"].includes(e.id) &&
      ed === "java" &&
      !ge(v, "1.16")
    )
      return false;
    return (
      e.kinds.includes(k) ||
      (e.kinds.includes("armor") && isArmor(k)) ||
      (e.kinds.includes("damageable") && isDamage(k)) ||
      (e.kinds.includes("wearable") && wearable(k))
    );
  }
  function ignoresConflicts(a, b, ed, v) {
    const damage = [
      "sharpness",
      "smite",
      "bane_of_arthropods",
      "impaling",
      "density",
      "breach",
    ];
    if (damage.includes(a) && damage.includes(b)) return true;
    const armorConflict = [
      "protection",
      "fire_protection",
      "blast_protection",
      "projectile_protection",
    ];
    if (armorConflict.includes(a) && armorConflict.includes(b)) {
      // Java 1.14 through 1.14.2 permitted stacking the four protection enchantments.
      return !(ed === "java" && ge(v, "1.14") && !ge(v, "1.14.3"));
    }
    if (
      ["riptide", "loyalty", "channeling"].includes(a) &&
      ["riptide", "loyalty", "channeling"].includes(b)
    )
      return a === "riptide" || b === "riptide";
    if (
      ed === "java" &&
      !ge(v, "1.11.1") &&
      [a, b].includes("infinity") &&
      [a, b].includes("mending")
    )
      return false;
    return [
      ["depth_strider", "frost_walker"],
      ["fortune", "silk_touch"],
      ["infinity", "mending"],
      ["multishot", "piercing"],
    ].some((pair) => pair.includes(a) && pair.includes(b));
  }
  function safeBed(entries, k, ed = "bedrock", v = "26.70") {
    const ordered = [...entries];
    if (k === "mace")
      ordered.sort((a, b) => +(b.id === "density") - +(a.id === "density"));
    const out = [],
      skipped = [];
    for (const e of ordered)
      (out.some((x) => ignoresConflicts(e.id, x.id, ed, v))
        ? skipped
        : out
      ).push(e);
    return { out, skipped };
  }
  return {
    compare,
    ge,
    syntax,
    chatInputLimit,
    cap,
    infinite,
    ENCH,
    BUFF,
    TYPES,
    MATS,
    GOD,
    armor,
    tools,
    isDamage,
    available,
    availableEnchant,
    applicable,
    ignoresConflicts,
    safeBed,
  };
})();
