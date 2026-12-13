const { JSDOM, VirtualConsole } = require(process.env.FORGE_JSDOM || "jsdom");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const html = fs.readFileSync("dist/minecraft_enchantment_forge.html", "utf8");
let errs = [];
function make(
  url = "https://example.test/Minecraft-Enchant-Forge/",
  beforeParse,
) {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (e) => errs.push(e));
  return new JSDOM(html, {
    url,
    virtualConsole,
    beforeParse,
    runScripts: "dangerously",
  }).window;
}
const win = make();
let d = win.document;
const q = (id) => d.getElementById(id);
const change = (id, v) => {
  q(id).value = v;
  q(id).dispatchEvent(new win.Event("change", { bubbles: true }));
};
const type = (id, v) => {
  q(id).value = v;
  q(id).dispatchEvent(new win.Event("input", { bubbles: true }));
};
const command = () =>
  [...d.querySelectorAll("#output pre")].map((e) => e.textContent).join("\n");
const buff = () =>
  [...d.querySelectorAll("#buffOutput code")]
    .map((e) => e.textContent)
    .join("\n");
const button = (id, v) =>
  d.querySelector("#" + id + ' [data-value="' + v + '"]').click();
function han() {
  const walker = d.createTreeWalker(d.body, win.NodeFilter.SHOW_TEXT);
  const hits = [];
  for (let node; (node = walker.nextNode());) {
    if (
      !node.parentElement.closest("code,pre,script,style,[data-no-i18n]") &&
      /\p{Script=Han}/u.test(node.nodeValue)
    )
      hits.push(node.nodeValue.trim());
  }
  for (const e of d.querySelectorAll("[aria-label],[placeholder],[title]"))
    if (!e.closest("[data-no-i18n]"))
      for (const a of ["aria-label", "placeholder", "title"])
        if (/\p{Script=Han}/u.test(e.getAttribute(a) || ""))
          hits.push(e.getAttribute(a));
  assert.deepEqual(hits, []);
}
assert.deepEqual(errs, []);
assert.equal(d.documentElement.lang, "en-US");
han();
assert.match(command(), /\/give @p minecraft:netherite_sword/);
change("version", "1.12.2");
assert.match(command(), /\{ench:\[/);
assert.match(command(), /32767/);
han();
change("version", "1.20.4");
assert.match(command(), /Enchantments:\[/);
change("version", "1.20.5");
assert.match(command(), /enchantments=\{levels:/);
change("version", "1.21.5");
assert.match(command(), /enchantments=\{"minecraft:/);
change("gearPreset", "survival");
assert.equal(command().split("\n").length, 4);
q("binding").click();
assert.match(command(), /binding_curse/);
assert.doesNotMatch(command(), /vanishing_curse/);
type("name", '"\\<b>literal</b>');
assert.match(command(), /<b>literal<\/b>/);
assert.equal(d.querySelectorAll("#output pre b").length, 0);
type("target", "@p\n/say forbidden");
assert.equal(command(), "");
han();
type("target", "@p");
type("name", "");
const prev = command();
q("language").click();
assert.equal(d.documentElement.lang, "zh-CN");
assert.equal(command(), prev);
assert.equal(d.querySelector("h1").textContent, "附魔指令工坊");
q("theme").click();
assert.equal(win.localStorage.getItem("forge-theme"), "light");
assert.equal(win.localStorage.getItem("forge-language"), "zh-CN");
q("language").click();
han();
assert.equal(d.documentElement.lang, "en-US");
button("edition", "bedrock");
assert.doesNotMatch(command(), /\{ench|255|32767/);
han();
q("tabBuff").click();
button("buffEdition", "bedrock");
change("buffVersion", "1.21.0");
assert.match(buff(), /1000000/);
assert.doesNotMatch(buff(), /\binfinite\b/);
han();
change("buffVersion", "1.21.40");
assert.match(buff(), /\binfinite\b/);
han();
button("buffAction", "clearall");
assert.equal(buff(), "/effect @s clear");
han();
assert.deepEqual(errs, []);
const file = make("file:///tmp/minecraft_enchantment_forge.html");
assert.match(file.document.getElementById("output").textContent, /\/give @p/);
file.close();
win.close();
console.log(
  "DOM integration: bilingual coverage, four syntax boundaries, armor batch, independent curses, literal name, target validation, prefs, Bedrock limits/updates, standalone file DOM.",
);
