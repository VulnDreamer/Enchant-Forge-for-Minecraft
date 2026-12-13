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
let copied = "", downloaded, filename;
const win = make(undefined, (w) => {
  w.Blob = Blob;
  w.URL.createObjectURL = (blob) => { downloaded = blob; return "blob:https://example.test/download"; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () { filename = this.download; };
  Object.defineProperty(w.navigator, "clipboard", { value: {
    writeText(s) { copied = s; return Promise.resolve(); },
  }});
  Object.defineProperty(w, "isSecureContext", { value: true });
});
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
assert.equal(command(), "");
for (const id of ["copyAll", "saveTxt", "saveFunction"]) assert.equal(q(id).disabled, true);
q("confirmVersion").click();
assert.equal(q("confirmVersion").hidden, true);
assert.match(command(), /\/give @p minecraft:netherite_sword/);
change("version", "1.12.2");
assert.equal(command(), "");
q("confirmVersion").click();
assert.match(command(), /\{ench:\[/);
assert.match(command(), /32767/);
han();
change("version", "1.20.4");
assert.equal(command(), "");
q("confirmVersion").click();
assert.match(command(), /Enchantments:\[/);
change("version", "1.20.5");
assert.equal(command(), "");
q("confirmVersion").click();
assert.match(command(), /enchantments=\{levels:/);
change("version", "1.21.5");
assert.equal(command(), "");
q("confirmVersion").click();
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
change("version", "1.20.1");
assert.equal(command(), "");
q("confirmVersion").click();
change("kind", "sword");
button("mode", "all");
change("outputMode", "chat");
const chat = command();
assert.match(chat, /^\/give /);
assert.ok(chat.split("\n").some((line) => line.length > 256));
assert.match(q("outputMetrics").textContent, /char/i);
assert.match(q("outputMetrics").textContent, /256/);
assert.ok(q("outputMetrics").textContent.includes(String(Math.max(...chat.split("\n").map(x => x.length)))));
assert.equal(q("outputMetrics").classList.contains("warntext"), true);
const slashless = chat.split("\n").map((line) => line.replace(/^\//, "")).join("\n");
async function parity(changeId, get, copyId, txtId, fnId, raw, bare) {
  for (const [mode, expected] of [["chat",raw],["block",bare],["function",bare]]) {
    change(changeId, mode);
    assert.equal(get(), expected);
    copied = "";
    q(copyId).click();
    assert.equal(copied, expected);
    q(txtId).click();
    assert.match(filename, /\.txt$/);
    assert.equal(await downloaded.text(), expected);
    q(fnId).click();
    assert.match(filename, /\.mcfunction$/);
    assert.equal((await downloaded.text()).replace(/\r?\n$/, ""), bare);
  }
  change(changeId, "chat");
}
async function finish() {
await parity("outputMode", command, "copyAll", "saveTxt", "saveFunction", chat, slashless);
change("outputMode", "block");
assert.equal(q("outputMetrics").classList.contains("warntext"), false);
change("outputMode", "chat");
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
assert.equal(command(), "");
q("confirmVersion").click();
assert.match(command(), /^\/give /);
assert.doesNotMatch(command(), /\{ench|255|32767/);
han();
q("tabBuff").click();
button("buffEdition", "java");
change("buffVersion", "1.20.1");
assert.match(buff(), /\/effect give/, "same version confirmation is shared across panels");
change("buffVersion", "1.19.4");
assert.equal(buff(), "");
q("buffConfirmVersion").click();
assert.match(buff(), /\/effect give/);
button("buffEdition", "bedrock");
assert.match(buff(), /^\/effect /, "previously confirmed Bedrock version remains usable");
change("buffVersion", "1.21.0");
assert.equal(buff(), "");
q("buffConfirmVersion").click();
assert.match(buff(), /1000000/);
assert.doesNotMatch(buff(), /\binfinite\b/);
han();
change("buffVersion", "1.21.40");
assert.equal(buff(), "");
q("buffConfirmVersion").click();
assert.match(buff(), /\binfinite\b/);
han();
assert.match(q("buffOutputMetrics").textContent, /char/i);
const buffChat = buff();
assert.ok(q("buffOutputMetrics").textContent.includes(String(Math.max(...buffChat.split("\n").map(x => x.length)))));
const buffBare = buffChat.split("\n").map((line) => line.replace(/^\//, "")).join("\n");
await parity("buffOutputMode", buff, "buffCopy", "buffTxt", "buffFn", buffChat, buffBare);
button("buffAction", "clearall");
assert.equal(buff(), "/effect @s clear");
han();
assert.deepEqual(errs, []);
const storage = Object.fromEntries(Object.keys(win.localStorage).map(k => [k, win.localStorage.getItem(k)]));
const reload = make(undefined, (w) => {
  for (const [k,v] of Object.entries(storage)) w.localStorage.setItem(k,v);
});
assert.equal(reload.document.querySelector("#edition [aria-pressed=true]").dataset.value, "bedrock");
assert.match(reload.document.querySelector("#output pre").textContent, /^\/give /);
reload.document.getElementById("tabBuff").click();
assert.equal(reload.document.getElementById("buffVersion").value, "1.21.40");
assert.match(reload.document.querySelector("#buffOutput code").textContent, /^\/effect /);
reload.close();
const file = make("file:///tmp/minecraft_enchantment_forge.html");
assert.equal(file.document.querySelectorAll("#output pre").length, 0);
file.document.getElementById("confirmVersion").click();
assert.match(file.document.getElementById("output").textContent, /\/give @p/);
file.close();
win.close();
console.log(
  "DOM integration: bilingual coverage, four syntax boundaries, armor batch, independent curses, literal name, target validation, prefs, confirmation persistence, clipboard/export parity, chat metrics, Bedrock limits/updates, standalone file DOM.",
);
}
finish().catch(e => { console.error(e); win.close(); process.exitCode = 1; });
