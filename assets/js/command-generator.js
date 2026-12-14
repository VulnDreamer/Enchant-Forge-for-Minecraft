"use strict";
Object.assign(
  Forge,
  (() => {
    const { ge, cap, syntax, infinite, isDamage } = Forge;
    const idOK = (v) => typeof v === "string" && /^[a-z][a-z0-9_]*$/.test(v);
    const clamp = (value, min, max) =>
      Number.isFinite(Number(value))
        ? Math.max(min, Math.min(max, Math.trunc(Number(value))))
        : min;
    const snbt = (value) =>
      '"' + String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
    function targetOK(target, ed, v, effect = false) {
      if (
        typeof target !== "string" ||
        /[\s\u0000-\u001f\u007f-\u009f]/u.test(target)
      )
        return false;
      if (target === "@s" && ed === "java" && !ge(v, "1.12")) return false;
      if (ed === "bedrock" && !effect && ["@a", "@r"].includes(target))
        return false;
      return (
        (effect ? /^@[apser]$/ : /^@[apsr]$/).test(target) ||
        /^[A-Za-z0-9_]{1,16}$/.test(target)
      );
    }
    const cleanName = (value) =>
      [
        ...String(value ?? "").replace(
          /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/gu,
          " ",
        ),
      ]
        .slice(0, 256)
        .join("");
    function javaCommand(
      item,
      entries,
      v,
      target,
      amount = 1,
      unbreakable = false,
      name = "",
      colored = false,
      colorHex = "#002FA7",
    ) {
      if (!idOK(item.id) || !targetOK(target, "java", v))
        throw new Error("Invalid item or target");
      const f = syntax("java", v),
        book = item.kind === "enchanted_book",
        parts = [];
      name = cleanName(name);
      const rich = { text: name, italic: false };
      if (colored)
        rich.color = ge(v, "1.16")
          ? /^#[0-9a-f]{6}$/i.test(colorHex)
            ? colorHex
            : "#002FA7"
          : "blue";
      const level = (e) => clamp(e.level, 1, cap("java", v));
      const valid = entries.filter(
        (e) => idOK(e.id) && (f !== "numeric" || Number.isSafeInteger(e.num)),
      );
      if (f === "flat" || f === "wrapped") {
        const map =
          "{" +
          valid
            .map((e) => snbt("minecraft:" + e.id) + ":" + level(e))
            .join(",") +
          "}";
        if (valid.length)
          parts.push(
            "minecraft:" +
              (book ? "stored_enchantments" : "enchantments") +
              "=" +
              (f === "flat" ? map : "{levels:" + map + "}"),
          );
        if (unbreakable && isDamage(item.kind))
          parts.push("minecraft:unbreakable={}");
        if (name)
          parts.push(
            "minecraft:custom_name=" +
              (f === "flat"
                ? "{text:" +
                  snbt(name) +
                  ",italic:false" +
                  (colored ? ",color:" + snbt(rich.color) : "") +
                  "}"
                : snbt(JSON.stringify(rich))),
          );
      } else {
        const list =
          "[" +
          valid
            .map(
              (e) =>
                "{id:" +
                (f === "numeric"
                  ? e.num + "s"
                  : snbt(
                      "minecraft:" +
                        (e.id === "sweeping_edge" ? "sweeping" : e.id),
                    )) +
                ",lvl:" +
                level(e) +
                "s}",
            )
            .join(",") +
          "]";
        if (valid.length)
          parts.push(
            (book
              ? "StoredEnchantments"
              : f === "numeric"
                ? "ench"
                : "Enchantments") +
              ":" +
              list,
          );
        if (unbreakable && isDamage(item.kind)) parts.push("Unbreakable:1b");
        if (name)
          parts.push(
            "display:{Name:" +
              snbt(
                f === "numeric"
                  ? (colored ? "§9" : "") + name
                  : JSON.stringify(rich),
              ) +
              "}",
          );
      }
      const base = "/give " + target + " minecraft:" + item.id;
      const n = clamp(amount, 1, 64);
      if (f === "numeric" && (parts.length || n !== 1))
        return (
          base +
          " " +
          n +
          " 0" +
          (parts.length ? " {" + parts.join(",") + "}" : "")
        );
      return (
        base +
        (parts.length
          ? f === "nbt"
            ? "{" + parts.join(",") + "}"
            : "[" + parts.join(",") + "]"
          : "") +
        countSuffix(n)
      );
    }
    function effectCommand(
      ed,
      v,
      target,
      action,
      e,
      level = 1,
      duration = 1,
      hide = false,
    ) {
      if (!targetOK(target, ed, v, true)) throw new Error("Invalid target");
      const bed = ed === "bedrock",
        old = !bed && !ge(v, "1.13");
      if (action === "clearall")
        return bed || old
          ? "/effect " + target + " clear"
          : "/effect clear " + target;
      const id = e && (bed ? e.alias : e.id);
      if (!idOK(id)) throw new Error("Invalid effect");
      const key = (bed || old ? "" : "minecraft:") + id;
      if (action === "clear") {
        if (old || (bed && !infinite(ed, v)))
          return "/effect " + target + " " + key + " 0";
        return bed
          ? "/effect " + target + " clear " + key
          : "/effect clear " + target + " " + key;
      }
      const d = e.instant
        ? 1
        : duration === "infinite"
          ? infinite(ed, v)
            ? "infinite"
            : 1000000
          : clamp(duration, 1, 1000000);
      return (
        (bed || old ? "/effect " : "/effect give ") +
        target +
        " " +
        key +
        " " +
        d +
        " " +
        (clamp(level, 1, 256) - 1) +
        " " +
        Boolean(hide)
      );
    }
    // Clear dropped item entities. Java entity IDs were CamelCase before
    // 1.11 (Item) and lowercase from 1.11 on (item; IDs became
    // case-insensitive then). Bedrock uses lowercase item in every
    // supported version. /kill gained a target argument in Java 1.8,
    // the oldest supported Java version, so no supported version is
    // left without a valid form.
    function clearDropsCommand(ed, v) {
      const type = ed === "java" && !ge(v, "1.11") ? "Item" : "item";
      return "/kill @e[type=" + type + "]";
    }
    function countSuffix(n) {
      return n === 1 ? "" : " " + n;
    }
    const formatLines = (commands, mode = "chat") =>
      commands.map((c) => (mode === "chat" ? c : c.replace(/^\//u, ""))).join("\n");
    const exportLines = (commands, fn = false) =>
      formatLines(commands, fn ? "function" : "chat") +
      (fn && commands.length ? "\n" : "");
    return {
      targetOK,
      clamp,
      javaCommand,
      effectCommand,
      clearDropsCommand,
      cleanName,
      countSuffix,
      formatLines,
      exportLines,
    };
  })(),
);
