"use strict";
const $ = (id) => document.getElementById(id);
const { java: JVERS, bedrock: BVERS } = FORGE_DATA.versions;
const {
  ENCH,
  BUFF,
  TYPES,
  MATS,
  armor,
  tools,
  ge,
  available,
  syntax,
  chatInputLimit,
  cap,
  applicable,
  clamp,
  safeBed,
  javaCommand,
  targetOK,
  effectCommand,
  clearDropsCommand,
  ignoresConflicts,
  availableEnchant,
  exportLines,
  countSuffix,
  formatLines,
  isDamage,
  infinite,
} = Forge;
const savedEdition = () =>
  getPreference("confirmed-edition", "java") === "bedrock" ? "bedrock" : "java";
const preferredVersion = (ed) => {
  const versions = ed === "java" ? JVERS : BVERS;
  const saved = getPreference("confirmed-version-" + ed, "");
  return versions.includes(saved) ? saved : versions[0];
};
const confirmed = new Set();
for (const ed of ["java", "bedrock"]) {
  const valid = ed === "java" ? JVERS : BVERS;
  for (const v of getPreference("confirmed-versions-" + ed, "").split(","))
    if (valid.includes(v)) confirmed.add(ed + ":" + v);
}
function confirmVersion(ed, v) {
  if (!(ed === "java" ? JVERS : BVERS).includes(v)) return;
  confirmed.add(ed + ":" + v);
  savePreference("confirmed-edition", ed);
  savePreference("confirmed-version-" + ed, v);
  savePreference("confirmed-versions-" + ed,
    [...confirmed].filter((key) => key.startsWith(ed + ":"))
      .map((key) => key.split(":")[1]).join(","));
}
const confirmPrompt = "请核对游戏内的实际版本并确认，之后才会生成指令。";
function renderConfirmation(ed, v, buttonId, statusId) {
  const ok = confirmed.has(ed + ":" + v);
  $(buttonId).hidden = ok;
  $(statusId).textContent = ok
    ? t("已确认：{edition} {version}", { edition: t(ed === "java" ? "Java 版" : "基岩版"), version: v })
    : t(confirmPrompt);
  return ok;
}
function selectOutputMode(id, supportsFunction) {
  const el = $(id);
  el.options[2].disabled = !supportsFunction;
  if (!supportsFunction && el.value === "function") el.value = "block";
  return el.value;
}
function outputMetrics(id, lines, mode, ed, version, target) {
  const max = lines.reduce((n, line) => Math.max(n, line.length), 0);
  const messages = lines.length
    ? [t(lines.length === 1 ? "指令长度：{length} 字符。" : "最长一行：{length} 字符（{count} 条指令）。",
      { length: max, count: lines.length })]
    : [];
  const limit = chatInputLimit(ed, version);
  const over = mode === "chat" && max > (limit ?? 256);
  if (over) messages.push(limit
    ? t(ge(version, "1.12")
      ? "超过 Java {version} 原版聊天框的 {limit} 字符限制（含 /）；请使用命令方块或函数。"
      : "超过 Java {version} 原版聊天框的 {limit} 字符限制（含 /）；请使用命令方块。", { version, limit })
    : t("超过 256 字符；聊天框限制因版本、客户端和模组而异。建议用命令方块或函数，不要裁切。"));
  if (mode === "block" && lines.length > 1)
    messages.push(t("命令方块每个只运行一行。多行指令请分开放置或使用函数。"));
  const needsExecutor = lines.length > 0 && target === "@s" && mode !== "chat";
  if (needsExecutor) messages.push(t(mode === "block"
    ? "命令方块本身没有执行实体，@s 不会自动指向玩家。请改用 @p 或明确的玩家名。"
    : "函数中的 @s 取决于执行者。请以玩家身份运行，或改用 @p 或明确的玩家名。"));
  $(id).classList.toggle("warntext", over || needsExecutor);
  $(id).textContent = messages.join(" ");
}
const state = {
  ed: savedEdition(),
  mode: "all",
  selected: new Set(),
  overrides: new Map(),
  outputs: [],
  outputText: "",
};
function opts(el, arr, prefer) {
  const previous = prefer ?? el.value;
  el.replaceChildren(...arr.map(([v, n]) => new Option(n, v)));
  if (arr.some((x) => x[0] === previous)) el.value = previous;
  else if (arr.length) el.selectedIndex = 0;
}
function setSeg(id, val) {
  for (const b of $(id).querySelectorAll("button")) {
    b.classList.toggle("active", b.dataset.value === val);
    b.setAttribute("aria-pressed", String(b.dataset.value === val));
  }
}
function versions(prefer) {
  opts(
    $("version"),
    (state.ed === "java" ? JVERS : BVERS).map((v, i) => [
      v,
      v + (i === 0 ? " · " + t("最新内置版本") : ""),
    ]),
    prefer,
  );
}
function itemOptions(prefer) {
  const v = $("version").value;
  opts(
    $("kind"),
    TYPES.filter(
      (t) =>
        available(t.since, state.ed, v) &&
        (state.ed === "java" || !["enchanted_book"].includes(t.id)),
    ).map((item) => [item.id, t(item.name)]),
    prefer,
  );
  matOptions();
}
function matOptions(prefer) {
  const type = TYPES.find((item) => item.id === $("kind").value);
  const v = $("version").value;
  const allowed =
    type.group === "armor"
      ? [
          "netherite",
          "diamond",
          "iron",
          "copper",
          "golden",
          "leather",
          "chainmail",
        ]
      : ["netherite", "diamond", "iron", "copper", "golden", "stone", "wooden"];
  const list =
    type.group === "fixed"
      ? [["", t("固定材质")]]
      : MATS.filter(
          (m) => allowed.includes(m[0]) && available(m[2], state.ed, v),
        ).map(([id, name]) => [id, t(name)]);
  opts($("material"), list, prefer);
  $("material").disabled = type.group === "fixed";
}
function items() {
  let kind = $("kind").value,
    mat = $("material").value;
  const ks =
    kind === "armor_set" ? armor : kind === "tool_set" ? tools : [kind];
  return ks.map((k) => ({
    kind: k,
    id: mat ? mat + "_" + k : k,
    name: [
      MATS.find((m) => m[0] === mat)?.[1],
      TYPES.find((t) => t.id === k).name,
    ]
      .filter(Boolean)
      .map((n) => t(n))
      .join(getLanguage() === "zh-CN" ? "" : " "),
    rawName: [
      MATS.find((m) => m[0] === mat)?.[1],
      TYPES.find((t) => t.id === k).name,
    ]
      .filter(Boolean)
      .map((n) => english(n))
      .join(" "),
  }));
}
function catalog() {
  const v = $("version").value;
  return ENCH.filter((e) => availableEnchant(e, state.ed, v));
}
function curseAllowed(e) {
  return (
    e.cat !== "curse" ||
    $(e.id === "binding_curse" ? "binding" : "vanishing").checked
  );
}
function candidates(k) {
  const v = $("version").value;
  return catalog().filter(
    (e) =>
      curseAllowed(e) &&
      (!(state.ed === "bedrock" || state.mode === "applicable") ||
        applicable(e, k, state.ed, v)) &&
      (state.mode !== "custom" || state.selected.has(e.id)),
  );
}
function getLevel(e) {
  const max = cap(state.ed, $("version").value) ?? e.max;
  const policy = $("level").value;
  if (state.mode === "custom" && state.overrides.has(e.id))
    return clamp(state.overrides.get(e.id), 1, max);
  return policy === "normal" || state.ed === "bedrock"
    ? e.max
    : policy === "cap"
      ? max
      : clamp(policy === "custom" ? $("customLevel").value : policy, 1, max);
}
function generate() {
  const v = $("version").value,
    ed = state.ed;
  const target = $("target").value.trim() || (ed === "java" ? "@p" : "@s");
  const amount = clamp($("amount").value, 1, 64);
  if (!targetOK(target, ed, v))
    return { error: t("目标格式不支持，请检查游戏版本与目标。"), out: [] };
  const out = items().map((item) => {
    let es = candidates(item.kind);
    const notes = [];
    if (ed === "bedrock" || (!$("conflicts").checked && state.mode !== "all")) {
      const selected = safeBed(es, item.kind, ed, v);
      es = selected.out;
      if (selected.skipped.length)
        notes.push(
          t("已排除互斥附魔：{names}", {
            names: selected.skipped
              .map((e) => catalogName("enchantment", e))
              .join(", "),
          }),
        );
    }
    es = es.map((e) => ({ ...e, level: getLevel(e) }));
    if (ed === "bedrock") {
      if (es.length)
        notes.push(
          t(
            "先执行 /give，把新装备拿在主手，再逐条执行 /enchant。每次只处理一件装备。",
          ),
        );
      return {
        item,
        es,
        notes,
        commands: [
          "/give " + target + " minecraft:" + item.id + countSuffix(amount),
          ...es.map((e) => "/enchant " + target + " " + e.bed + " " + e.level),
        ],
      };
    }
    const name = $("name").value.trim().replaceAll("{item}", item.rawName);
    const cmd = javaCommand(
      item,
      es,
      v,
      target,
      amount,
      $("unbreakable").checked,
      name,
      $("colored").checked,
      $("nameColor").value,
    );
    if (es.some((e) => !applicable(e, item.kind, ed, v)))
      notes.push(t("含跨装备附魔；可以写入，但不保证在此装备上触发。"));
    if (es.some((e) => e.level > e.max))
      notes.push(
        t("超原版等级可能导致严重卡顿、异常移动或大量掉落。请先备份世界。"),
      );
    if (item.kind === "enchanted_book")
      notes.push(t("附魔书可储存超限等级，但铁砧转移仍受原版规则限制。"));
    return { item, es, notes, commands: [cmd] };
  });
  return { out };
}
function selectedUnion() {
  return new Set(items().flatMap((i) => candidates(i.kind).map((e) => e.id)));
}
function renderClearDrops() {
  const buff = !$("buffView").hidden;
  const ed = buff ? bs.ed : state.ed;
  const v = $(buff ? "buffVersion" : "version").value;
  $("clearDropsCommand").textContent = clearDropsCommand(ed, v);
}
function sync() {
  let v = $("version").value,
    ed = state.ed,
    c = cap(ed, v),
    f = syntax(ed, v);
  setSeg("edition", ed);
  setSeg("mode", state.mode);
  $("capStat").textContent = c ?? "I–V";
  $("syntaxHint").textContent = {
    numeric: t("旧版 /give：数字 ID + ench NBT"),
    nbt: t("经典 /give：Enchantments NBT"),
    wrapped: t("组件语法：enchantments={levels:{…}}"),
    flat: t("新组件语法：enchantments={…}"),
    bedrock: t("分步 /give + /enchant · 正常附魔限制"),
  }[f];
  $("modeHint").textContent =
    ed === "bedrock"
      ? t("基岩版仅生成适用且互不冲突的附魔；自定义可手动挑选。")
      : {
          all: t("强制写入该版本全部原版附魔，跨装备与互斥附魔也可写入。"),
          applicable: t("仅选择该装备适用的附魔；可选择是否允许互斥组合。"),
          custom: t("点击下方附魔复选框，并可逐项覆盖等级。"),
        }[state.mode];
  $("level").disabled = ed === "bedrock";
  $("customLevel").classList.toggle(
    "hidden",
    $("level").value !== "custom" || ed === "bedrock",
  );
  $("customLevel").max = c ?? 5;
  $("levelHint").textContent =
    ed === "bedrock"
      ? t("基岩版原版指令不支持超限附魔；自动采用正常最高等级。")
      : $("level").value === "32767" && c === 255
        ? t("该版本实际最多 255，已自动降为 255。")
        : $("level").value === "custom" && Number($("customLevel").value) > c
          ? t("超出上限，输出将自动截断至 {cap}。", { cap: c })
          : t("当前版本可生成 1–{cap} 级，实际效果可能另有上限。", { cap: c });
  for (const id of ["unbreakable", "name", "colored"])
    $(id).disabled =
      ed === "bedrock" ||
      (id === "unbreakable" && items().every((i) => !isDamage(i.kind)));
  $("colored").disabled = ed === "bedrock";
  $("nameColor").disabled =
    ed === "bedrock" || !ge(v, "1.16") || !$("colored").checked;
  $("conflicts").disabled = ed === "bedrock" || state.mode === "all";
  $("saveFunction").disabled = ed === "bedrock" || !ge(v, "1.12");
  $("notice").classList.toggle("warn", ed === "bedrock" || c === 32767);
  $("notice").replaceChildren();
  const b = document.createElement("b");
  b.textContent =
    ed === "bedrock"
      ? t("基岩版原版限制 · ")
      : c === 32767
        ? t("旧版超限模式 · ")
        : "Java " + v + " · ";
  $("notice").append(
    b,
    ed === "bedrock"
      ? t(
          "不输出伪造的 255 / 32767 级命令，也不生成无限耐久或命令改名。请逐件手持装备执行。",
        )
      : c === 32767
        ? t("支持最高 32767 级 NBT。部分高等级效果可能异常，请先备份世界。")
        : t("当前实际附魔上限 255。跨装备、互斥附魔可写入；不保证全部生效。"),
  );
  renderEnch();
  renderOutput();
  renderClearDrops();
}
function renderEnch() {
  const ed = state.ed,
    v = $("version").value,
    its = items(),
    u = selectedUnion(),
    cat = catalog();
  const q = $("search").value.trim().toLowerCase(),
    filter = $("filter").value;
  const list = cat.filter(
    (e) =>
      (filter === "all" || e.cat === filter) &&
      (!q ||
        e.name.includes(q) ||
        english(e.name).toLowerCase().includes(q) ||
        e.id.includes(q)),
  );
  $("enchCount").textContent = u.size + " / " + cat.length;
  $("modeTag").textContent =
    state.mode === "custom" ? t("可逐项编辑") : t("点击任意附魔切换自定义");
  const focused = document.activeElement?.closest("#enchGrid")?.id;
  $("enchGrid").replaceChildren();
  for (const e of list) {
    const permitted =
      curseAllowed(e) &&
      (ed === "java" || its.some((i) => applicable(e, i.kind, ed, v)));
    const on = u.has(e.id),
      row = document.createElement("div");
    row.className =
      "ench" + (on ? " on" : "") + (!permitted ? " disabled" : "");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.id = "enchant-" + e.id;
    check.checked = on;
    check.disabled = !permitted;
    check.setAttribute("aria-label", catalogName("enchantment", e));
    check.addEventListener("change", () => {
      if (state.mode !== "custom") {
        state.selected = new Set(u);
        state.mode = "custom";
      }
      if (check.checked) state.selected.add(e.id);
      else state.selected.delete(e.id);
      sync();
    });
    const text = document.createElement("div");
    text.className = "ename";
    const strong = document.createElement("strong");
    strong.textContent = catalogName("enchantment", e);
    const small = document.createElement("small");
    small.textContent = e.id;
    small.title = e.id;
    text.append(strong, small);
    row.append(check, text);
    if (on && state.mode === "custom" && ed === "java") {
      const inp = document.createElement("input");
      inp.id = "level-" + e.id;
      inp.type = "number";
      inp.min = "1";
      inp.max = cap(ed, v);
      inp.value = getLevel(e);
      inp.title = t("{name}等级", { name: catalogName("enchantment", e) });
      inp.setAttribute("aria-label", inp.title);
      inp.addEventListener("change", () => {
        state.overrides.set(e.id, clamp(inp.value, 1, cap(ed, v)));
        sync();
      });
      row.append(inp);
    } else {
      const lv = document.createElement("span");
      lv.className = "lv";
      lv.textContent = on ? "Lv." + getLevel(e) : "—";
      row.append(lv);
    }
    $("enchGrid").append(row);
  }
  if (!list.length) {
    const e = document.createElement("div");
    e.className = "empty";
    e.textContent = t("没有符合条件的附魔");
    $("enchGrid").append(e);
  }
  if (focused) $(focused)?.focus({ preventScroll: true });
  $("enchHint").textContent =
    t("显示 {count} 项。", { count: list.length }) +
    (!$("binding").checked && !$("vanishing").checked
      ? t("诅咒默认关闭，可在左侧开启。")
      : t("已启用诅咒，请注意死亡消失和绑定效果。")) +
    (state.mode === "custom" && ed === "java"
      ? t(" 单项等级覆盖统一策略；改变等级策略时清除覆盖。")
      : "");
}
function renderOutput() {
  const v = $("version").value, ed = state.ed;
  const ok = renderConfirmation(ed, v, "confirmVersion", "versionStatus");
  const canFunction = ed === "java" && ge(v, "1.12");
  const mode = selectOutputMode("outputMode", canFunction);
  const result = ok ? generate() : { out: [] };
  state.outputs = result.out;
  const lines = state.outputs.flatMap((o) => o.commands);
  state.outputText = formatLines(lines, mode);
  outputMetrics("outputMetrics", lines.map((c) => formatLines([c], mode)), mode, ed, v, $("target").value.trim() || (ed === "java" ? "@p" : "@s"));
  $("output").replaceChildren();
  let out = result.out;
  const unique = new Set(out.flatMap((o) => o.es.map((e) => e.id)));
  $("countStat").textContent = unique.size;
  $("itemStat").textContent = out.length;
  $("copyAll").disabled = !out.length;
  $("saveTxt").disabled = !out.length;
  $("saveFunction").disabled =
    !out.length || !canFunction;
  if (result.error) {
    const d = document.createElement("div");
    d.className = "empty warntext";
    d.textContent = result.error;
    $("output").append(d);
  }
  for (const o of out) {
    const box = document.createElement("article");
    box.className = "out";
    const head = document.createElement("div");
    head.className = "outtop";
    const meta = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = o.item.name;
    const sub = document.createElement("small");
    sub.textContent =
      "minecraft:" +
      o.item.id +
      " · " +
      o.es.length +
      " " +
      t("种附魔") +
      " · " +
      o.commands.length +
      " " +
      t("条指令");
    meta.append(strong, sub);
    const btn = document.createElement("button");
    btn.className = "btn small";
    btn.textContent = t("复制");
    const text = formatLines(o.commands, mode);
    btn.onclick = () => copy(text);
    head.append(meta, btn);
    const pre = document.createElement("pre");
    pre.textContent = text;
    box.append(head, pre);
    if (o.notes.length) {
      const note = document.createElement("div");
      note.className = "outnote";
      note.textContent = o.notes.join(" ");
      box.append(note);
    }
    $("output").append(box);
  }
  $("outputHint").textContent =
    state.ed === "bedrock"
      ? t(
          "请不要把多个装备的命令一次执行：每组 /give 后必须手动切换到对应装备，且多目标选择器可能不适用。",
        )
      : t(
          "开启作弊或确保拥有指令权限。聊天框每次只粘贴一行；函数须放入与版本匹配的数据包内。",
        );
}
let timer;
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").classList.remove("show"), 2200);
}
async function copy(s) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(s);
      toast(t("已复制指令"));
      return;
    }
  } catch {}
  const field = document.createElement("textarea");
  const focused = document.activeElement;
  field.value = s;
  field.className = "clipboard-field";
  document.body.append(field);
  field.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {}
  field.remove();
  focused?.focus({ preventScroll: true });
  toast(ok ? t("已复制指令") : t("复制失败，请手动选择输出文本"));
}
function save(s, filename) {
  const a = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob([s], { type: "text/plain;charset=utf-8" }),
  );
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t("已导出 {file}", { file: filename }));
}
function changeMode(m) {
  if (m === "custom" && state.mode !== "custom")
    state.selected = selectedUnion();
  state.mode = m;
  if (m !== "custom") state.overrides.clear();
  sync();
}
$("edition").onclick = (e) => {
  const m = e.target.closest("button")?.dataset.value;
  if (!m || m === state.ed) return;
  state.ed = m;
  state.mode = m === "bedrock" ? "applicable" : "all";
  state.selected.clear();
  state.overrides.clear();
  $("target").value = m === "bedrock" ? "@s" : "@p";
  versions(preferredVersion(m));
  itemOptions();
  sync();
};
$("mode").onclick = (e) => {
  const m = e.target.closest("button")?.dataset.value;
  if (m) changeMode(m);
};
$("version").onchange = () => {
  itemOptions();
  sync();
};
$("kind").onchange = () => {
  matOptions();
  sync();
};
$("material").onchange = sync;
for (const id of ["target", "amount", "name", "nameColor", "customLevel"])
  $(id).addEventListener("input", sync);
for (const id of [
  "binding",
  "vanishing",
  "conflicts",
  "unbreakable",
  "colored",
])
  $(id).onchange = sync;
$("level").onchange = () => {
  state.overrides.clear();
  sync();
};
$("search").oninput = renderEnch;
$("filter").onchange = renderEnch;
$("selectAll").onclick = () => {
  state.mode = "custom";
  state.overrides.clear();
  state.selected = new Set(
    catalog()
      .filter(
        (e) =>
          curseAllowed(e) &&
          (state.ed === "java" ||
            items().some((i) =>
              applicable(e, i.kind, state.ed, $("version").value),
            )),
      )
      .map((e) => e.id),
  );
  sync();
};
$("clearAll").onclick = () => {
  state.mode = "custom";
  state.selected.clear();
  state.overrides.clear();
  sync();
};
$("confirmVersion").onclick = () => {
  confirmVersion(state.ed, $("version").value);
  sync();
  bRenderOutput();
  $("version").focus();
};
$("outputMode").onchange = renderOutput;
$("copyAll").onclick = () => copy(state.outputText);
$("copyClearDrops").onclick = () =>
  copy($("clearDropsCommand").textContent);
$("saveTxt").onclick = () =>
  save(state.outputText, "enchant-forge-" + $("version").value + ".txt");
$("saveFunction").onclick = () => {
  if (!$("saveFunction").disabled)
    save(exportLines(state.outputs.flatMap((o) => o.commands), true), "enchant_forge.mcfunction");
};
function reset() {
  state.mode = state.ed === "bedrock" ? "applicable" : "all";
  state.selected.clear();
  state.overrides.clear();
  versions(preferredVersion(state.ed));
  itemOptions("sword");
  matOptions("netherite");
  $("amount").value = 1;
  $("target").value = state.ed === "bedrock" ? "@s" : "@p";
  $("level").value = "cap";
  $("customLevel").value = 100;
  $("binding").checked =
    $("vanishing").checked =
    $("conflicts").checked =
      false;
  $("unbreakable").checked = true;
  $("colored").checked = true;
  $("name").value = "";
  $("nameColor").value = "#002fa7";
  $("search").value = "";
  $("filter").value = "all";
  sync();
}
$("reset").onclick = reset;
const bs = {
  ed: "java",
  action: "give",
  selected: new Set(FORGE_DATA.presets.effects.god),
  overrides: new Map(),
  commands: [],
  outputText: "",
  opened: false,
};
const bcat = () =>
  BUFF.filter((e) => {
    let v = bs.ed === "java" ? e.j : e.b;
    return v !== "-" && ge($("buffVersion").value, v);
  });
function bVersions(prefer) {
  opts(
    $("buffVersion"),
    (bs.ed === "java" ? JVERS : BVERS).map((v) => [v, v]),
    prefer,
  );
}
function bLevel(e) {
  return bs.overrides.has(e.id)
    ? clamp(bs.overrides.get(e.id), 1, 256)
    : $("buffLevel").value === "practical"
      ? e.practical
      : clamp(
          $("buffLevel").value === "custom"
            ? $("buffCustomLevel").value
            : $("buffLevel").value,
          1,
          256,
        );
}
const bInfinite = () => infinite(bs.ed, $("buffVersion").value);
function bDuration() {
  const value = $("buffDuration").value;
  return value === "custom" ? $("buffSeconds").value : value;
}
function bGenerate() {
  const v = $("buffVersion").value,
    target =
      $("buffTarget").value.trim() ||
      (bs.ed === "java" && !ge(v, "1.12") ? "@p" : "@s");
  if (!targetOK(target, bs.ed, v, true))
    return { error: t("目标格式不支持，请检查游戏版本与目标。"), commands: [] };
  const command = (e) =>
    effectCommand(
      bs.ed,
      v,
      target,
      bs.action,
      e,
      e ? bLevel(e) : 1,
      bDuration(),
      $("buffHide").checked,
    );
  return {
    commands:
      bs.action === "clearall"
        ? [command()]
        : bcat()
            .filter((e) => bs.selected.has(e.id))
            .map(command),
  };
}
const catNames = { pos: "正面 Buff", neg: "负面 Debuff", neu: "中性效果" };
function bRenderCatalog() {
  let es = bcat(),
    q = $("buffSearch").value.trim().toLowerCase(),
    filter = $("buffFilter").value,
    host = $("buffCatalog");
  host.replaceChildren();
  for (const cat of ["pos", "neg", "neu"]) {
    let list = es.filter(
      (e) =>
        e.cat === cat &&
        (filter === "all" || filter === cat) &&
        (!q ||
          e.name.includes(q) ||
          english(e.name).toLowerCase().includes(q) ||
          e.id.includes(q) ||
          e.alias.includes(q)),
    );
    if (!list.length) continue;
    let h = document.createElement("h3");
    h.className = "buff-section-title buff-" + cat;
    h.textContent = t(catNames[cat]) + " · " + list.length;
    host.append(h);
    let grid = document.createElement("div");
    grid.className = "buff-grid";
    for (const e of list) {
      let row = document.createElement("div");
      row.className = "buff-row" + (bs.selected.has(e.id) ? " chosen" : "");
      let cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = bs.selected.has(e.id);
      cb.id = "b-" + e.id;
      cb.setAttribute("aria-label", catalogName("effect", e));
      cb.onchange = () => {
        cb.checked ? bs.selected.add(e.id) : bs.selected.delete(e.id);
        row.classList.toggle("chosen", cb.checked);
        bRenderOutput();
      };
      let lab = document.createElement("label");
      lab.htmlFor = cb.id;
      let strong = document.createElement("strong");
      strong.textContent = catalogName("effect", e);
      let sm = document.createElement("small");
      sm.textContent =
        (bs.ed === "bedrock" ? e.alias : e.id) +
        (e.instant ? " · " + t("瞬时") : "");
      lab.append(strong, sm);
      let n = document.createElement("input");
      n.type = "number";
      n.min = 1;
      n.max = 256;
      n.value = bLevel(e);
      n.setAttribute(
        "aria-label",
        t("{name}等级", { name: catalogName("effect", e) }),
      );
      n.onchange = () => {
        let x = clamp(n.value, 1, 256);
        n.value = x;
        bs.overrides.set(e.id, x);
        bRenderOutput();
      };
      row.append(cb, lab, n);
      grid.append(row);
    }
    host.append(grid);
  }
  if (!host.children.length) {
    let empty = document.createElement("p");
    empty.className = "hint";
    empty.textContent = t("没有匹配的状态效果。");
    host.append(empty);
  }
}
function bRenderOutput() {
  renderClearDrops();
  const v = $("buffVersion").value;
  const ok = renderConfirmation(bs.ed, v, "buffConfirmVersion", "buffVersionStatus");
  const canFunction = bs.ed === "bedrock" || ge(v, "1.12");
  const mode = selectOutputMode("buffOutputMode", canFunction);
  let r = ok ? bGenerate() : { commands: [] },
    es = bcat(),
    chosen = es.filter((e) => bs.selected.has(e.id)),
    host = $("buffOutput");
  bs.commands = r.commands;
  const formatted = bs.commands.map((c) => formatLines([c], mode));
  bs.outputText = formatted.join("\n");
  outputMetrics("buffOutputMetrics", formatted, mode, bs.ed, v, $("buffTarget").value.trim() || (bs.ed === "java" && !ge(v, "1.12") ? "@p" : "@s"));
  host.replaceChildren();
  $("buffCount").textContent = chosen.length + " / " + es.length;
  $("buffOutCount").textContent = t("{count} 条", {
    count: bs.commands.length,
  });
  if (!$("buffView").hidden) {
    $("countStat").textContent = chosen.length;
    $("itemStat").textContent = bs.commands.length;
  }
  $("buffCopy").disabled = $("buffTxt").disabled = !bs.commands.length;
  $("buffFn").disabled =
    !bs.commands.length || !canFunction;
  for (const cmd of formatted) {
    let row = document.createElement("div");
    row.className = "buff-command";
    let c = document.createElement("code");
    c.textContent = cmd;
    let b = document.createElement("button");
    b.className = "btn small";
    b.textContent = t("复制");
    b.onclick = () => copy(cmd);
    row.append(c, b);
    host.append(row);
  }
  if (!bs.commands.length) {
    let p = document.createElement("p");
    p.className = "hint";
    p.textContent = t(ok ? "选择状态效果后生成指令。" : confirmPrompt);
    host.append(p);
  }
  let warnings = [];
  if (r.error) warnings.push(r.error);
  if (
    bs.action === "give" &&
    $("buffDuration").value === "infinite" &&
    !bInfinite()
  )
    warnings.push(t("该版本不支持 infinite，自动改为 100 万秒。"));
  if (
    bs.action === "give" &&
    chosen.some((e) => bLevel(e) > 127) &&
    bs.ed === "java" &&
    !ge($("buffVersion").value, "1.20.5")
  )
    warnings.push(t("旧版 Java 的 128–255 amplifier 可能溢出或异常，请测试。"));
  if (bs.action === "give" && chosen.some((e) => e.cat === "neg"))
    warnings.push(t("已选择负面效果；高等级伤害可能导致角色立即死亡。"));
  if (bs.action === "give" && chosen.some((e) => bLevel(e) > 20))
    warnings.push(t("极高等级不保证更强效果，部分属性会封顶或难以控制。"));
  if (bs.action === "give" && chosen.some((e) => e.instant))
    warnings.push(t("瞬间治疗 / 伤害固定使用 1 秒，不承诺持续效果。"));
  $("buffNotice").textContent =
    warnings.join(" ") ||
    t("状态效果等级与装备附魔独立。请开启作弊或确保拥有指令权限。");
}
function bSync() {
  setSeg("buffEdition", bs.ed);
  setSeg("buffAction", bs.action);
  $("buffSyntax").textContent =
    bs.ed === "bedrock"
      ? t("基岩版 /effect 目标 效果")
      : ge($("buffVersion").value, "1.13")
        ? t("Java /effect give 目标 效果")
        : t("旧版 Java /effect 目标 效果");
  $("buffDurationHint").textContent = bInfinite()
    ? t("支持 infinite 真正无限时长。")
    : t("不支持 infinite；选择无限时自动使用 100 万秒。");
  $("buffCustomLevel").hidden = $("buffLevel").value !== "custom";
  $("buffSeconds").hidden = $("buffDuration").value !== "custom";
  bRenderCatalog();
  bRenderOutput();
}
function bPreset(p) {
  const preset = FORGE_DATA.presets.effects[p];
  if (p === "clear") {
    bs.action = "clearall";
    bSync();
    return;
  }
  bs.action = "give";
  $("buffLevel").value = "practical";
  $("buffDuration").value =
    p === "prank" ? "30" : preset && p !== "god" ? "600" : "infinite";
  bs.selected = new Set(
    bcat()
      .filter(
        (e) =>
          p === "all" ||
          preset?.includes(e.id) ||
          (p === "positive" && e.cat === "pos") ||
          (p === "negative" && e.cat === "neg") ||
          (p === "neutral" && e.cat === "neu"),
      )
      .map((e) => e.id),
  );
  bs.overrides.clear();
  if (p === "god") {
    $("buffLevel").value = "practical";
    $("buffDuration").value = "infinite";
    bs.action = "give";
  }
  bSync();
}
function bReset(ed = "java", ver) {
  bs.ed = ed;
  bs.action = "give";
  bs.overrides.clear();
  bVersions(ver || preferredVersion(ed));
  $("buffTarget").value =
    ed === "java" && !ge($("buffVersion").value, "1.12") ? "@p" : "@s";
  $("buffLevel").value = "practical";
  $("buffDuration").value = "infinite";
  $("buffHide").checked = true;
  $("buffCustomLevel").value = 10;
  $("buffSeconds").value = 120;
  $("buffSearch").value = "";
  $("buffFilter").value = "all";
  bPreset("god");
}
$("buffReset").onclick = () => bReset(bs.ed, $("buffVersion").value);
$("buffEdition").onclick = (e) => {
  let ed = e.target.closest("button")?.dataset.value;
  if (ed && ed !== bs.ed) {
    bs.ed = ed;
    bVersions(preferredVersion(ed));
    $("buffTarget").value = "@s";
    bSync();
  }
};
$("buffVersion").onchange = () => {
  if (
    bs.ed === "java" &&
    !ge($("buffVersion").value, "1.12") &&
    $("buffTarget").value === "@s"
  )
    $("buffTarget").value = "@p";
  bSync();
};
$("buffAction").onclick = (e) => {
  let a = e.target.closest("button")?.dataset.value;
  if (a) {
    bs.action = a;
    bSync();
  }
};
for (const el of document.querySelectorAll("[data-preset]"))
  el.onclick = () => bPreset(el.dataset.preset);
$("buffLevel").onchange = () => {
  bs.overrides.clear();
  bSync();
};
$("buffCustomLevel").oninput = () => {
  bs.overrides.clear();
  bSync();
};
$("buffDuration").onchange = bSync;
for (const id of ["buffTarget", "buffSeconds", "buffHide"])
  $(id).oninput = bRenderOutput;
$("buffSearch").oninput = bRenderCatalog;
$("buffFilter").onchange = bRenderCatalog;
$("buffConfirmVersion").onclick = () => {
  confirmVersion(bs.ed, $("buffVersion").value);
  bRenderOutput();
  renderOutput();
  $("buffVersion").focus();
};
$("buffOutputMode").onchange = bRenderOutput;
$("buffCopy").onclick = () => copy(bs.outputText);
$("buffTxt").onclick = () =>
  save(bs.outputText, "buff-forge-" + $("buffVersion").value + ".txt");
$("buffFn").onclick = () => {
  if (!$("buffFn").disabled)
    save(exportLines(bs.commands, true), "buff_forge.mcfunction");
};
function forgeTab(buff) {
  $("enchantView").hidden = buff;
  $("buffView").hidden = !buff;
  for (const [id, active] of [
    ["tabEnchant", !buff],
    ["tabBuff", buff],
  ]) {
    $(id).classList.toggle("active", active);
    $(id).setAttribute("aria-pressed", String(active));
  }
  if (buff && !bs.opened) {
    bs.opened = true;
    bReset(state.ed, $("version").value);
  }
  const labels = document.querySelectorAll(".hero-stat .stat span");
  [
    t("指令等级上限"),
    buff ? t("选中状态效果") : t("输出附魔 / 并集"),
    buff ? t("生成指令数") : t("生成装备数"),
  ].forEach((x, i) => (labels[i].textContent = x));
  if (buff) {
    $("capStat").textContent = "256";
    bRenderOutput();
  } else sync();
}
$("tabEnchant").onclick = () => forgeTab(false);
$("tabBuff").onclick = () => forgeTab(true);

const gearPresetLabels = {
  creator: "创世神装备",
  extreme: "全附魔极限装备",
  survival: "生存辅助",
  pvp: "PVP 战斗",
  mining: "高效采矿",
  diving: "水下探索",
};
function populateGearPresets() {
  opts($("gearPreset"), [
    ["", t("选择预设")],
    ...Object.entries(gearPresetLabels).map(([id, n]) => [id, t(n)]),
  ]);
}
$("gearPreset").onchange = () => {
  const config = FORGE_DATA.presets.gear[$("gearPreset").value];
  if (!config) return;
  itemOptions(config.kind);
  state.mode =
    state.ed === "bedrock" && config.mode === "all"
      ? "applicable"
      : config.mode;
  state.selected = new Set(config.selected || []);
  state.overrides.clear();
  $("level").value = config.level;
  $("conflicts").checked = config.conflicts;
  $("unbreakable").checked = config.level === "cap";
  $("binding").checked = $("vanishing").checked = false;
  sync();
};
function applyTheme(light) {
  document.body.classList.toggle("light", light);
  $("theme").setAttribute("aria-pressed", String(light));
  $("theme").textContent = t(light ? "☾ 切换主题" : "☼ 切换主题");
}
$("theme").onclick = () => {
  const light = !document.body.classList.contains("light");
  savePreference("theme", light ? "light" : "dark");
  applyTheme(light);
};
function refreshLanguage() {
  $("language").textContent =
    getLanguage() === "zh-CN" ? "English" : "简体中文";
  applyTheme(getPreference("theme", "dark") === "light");
  versions();
  const material = $("material").value;
  itemOptions();
  matOptions(material);
  bVersions();
  populateGearPresets();
  sync();
  bSync();
  forgeTab(!$("buffView").hidden);
}
$("language").onclick = () => {
  setLanguage(getLanguage() === "zh-CN" ? "en-US" : "zh-CN");
  refreshLanguage();
};
translateStatic();
reset();
bReset();
refreshLanguage();
