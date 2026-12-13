import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import {
  mkdtemp,
  readFile,
  writeFile,
  readdir,
  mkdir,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join, extname, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "");
const prefix = "/Minecraft-Enchant-Forge/";
const tmp = await mkdtemp(join(tmpdir(), "forge-browser-"));
const downloads = join(tmp, "downloads");
await mkdir(downloads);
const mime = {
  ".html": "text/html",
  ".css": "text/css",
  ".json": "application/json",
  ".js": "application/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
const server = await new Promise((done) => {
  const app = createServer(async (req, res) => {
    try {
      const pathname = new URL(req.url, "http://localhost").pathname;
      if (!pathname.startsWith(prefix)) throw Error("outside project");
      const file = resolve(
        root,
        decodeURIComponent(pathname.slice(prefix.length)) || "index.html",
      );
      if (!file.startsWith(root + sep)) throw Error("outside project");
      res
        .writeHead(200, {
          "Content-Type": mime[extname(file)] || "application/octet-stream",
          "Cache-Control": "no-cache",
        })
        .end(await readFile(file));
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });
  app.listen(0, "127.0.0.1", () => done(app));
});
const url = `http://127.0.0.1:${server.address().port}${prefix}`;
const options = [
  "--headless=new",
  "--disable-dev-shm-usage",
  "--disable-background-networking",
  "--no-first-run",
  "--no-default-browser-check",
  "--remote-debugging-port=0",
  `--user-data-dir=${join(tmp, "profile")}`,
  "about:blank",
];
if (process.env.CHROMIUM_NO_SANDBOX === "1") options.unshift("--no-sandbox");
const browser = spawn(process.env.CHROMIUM_BIN || "chromium", options, {
  stdio: ["ignore", "ignore", "pipe"],
});
let stderr = "";
browser.stderr.on("data", (d) => (stderr += d));
browser.on("error", (e) => (stderr += String(e)));
async function poll(fn, label) {
  const end = Date.now() + 16000;
  do {
    try {
      const value = await fn();
      if (value) return value;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  } while (Date.now() < end);
  throw Error("Timed out: " + label);
}
let socket;
try {
  const port = (
    await poll(
      () => stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/),
      "Chrome startup",
    )
  )[1];
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(
    tabs.find((t) => t.type === "page").webSocketDebuggerUrl,
  );
  await new Promise((ok, no) => {
    socket.addEventListener("open", ok, { once: true });
    socket.addEventListener("error", no, { once: true });
  });
  const queue = new Map(),
    errors = [];
  let id = 0;
  socket.addEventListener("message", ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === "Runtime.exceptionThrown")
      errors.push(
        m.params.exceptionDetails.exception?.description ||
          m.params.exceptionDetails.text,
      );
    if (queue.has(m.id)) {
      const { ok, no, timer } = queue.get(m.id);
      clearTimeout(timer);
      queue.delete(m.id);
      if (m.error) no(Error(m.error.message));
      else ok(m.result);
    }
  });
  const cdp = (method, params = {}) =>
    new Promise((ok, no) => {
      const seq = ++id;
      queue.set(seq, {
        ok,
        no,
        timer: setTimeout(() => {
          queue.delete(seq);
          no(Error("CDP timed out: " + method));
        }, 12000),
      });
      socket.send(JSON.stringify({ id: seq, method, params }));
    });
  async function js(expression) {
    const r = await cdp("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
      userGesture: true,
    });
    if (r.exceptionDetails)
      throw Error(
        r.exceptionDetails.exception?.description || r.exceptionDetails.text,
      );
    return r.result.value;
  }
  const el = (id) => "document.getElementById(" + JSON.stringify(id) + ")";
  const click = (id) => js(el(id) + ".click()");
  const select = (id, value) =>
    js(
      `(()=>{const e=${el(id)};e.value=${JSON.stringify(value)};if(!e.value)throw Error('Unknown option');e.dispatchEvent(new Event('change',{bubbles:true}));})()`,
    );
  const set = (id, value) =>
    js(
      `(()=>{const e=${el(id)};e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`,
    );
  const preview = () =>
    js(
      "Array.from(document.querySelectorAll('#output pre'),e=>e.textContent).join('\\n')",
    );
  const effect = () =>
    js("Array.from(document.querySelectorAll('#buffOutput code'),e=>e.textContent).join('\\n')");
  const download = async (extension, id, wanted) => {
    await Promise.all((await readdir(downloads)).map(f=>rm(join(downloads, f))));
    await click(id);
    const name = await poll(async () => (await readdir(downloads)).find(f=>f.endsWith(extension)), id);
    const actual = await readFile(join(downloads, name), "utf8");
    assert.equal(extension === ".mcfunction" ? actual.replace(/\r?\n$/, "") : actual, wanted, id);
  };
  const copy = async (id, wanted) => {
    // Instrument the OS clipboard boundary to compare exact UI payload.
    await js("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText(s){globalThis.clipboardProbe=s;return Promise.resolve()}}});globalThis.clipboardProbe=null");
    await click(id);
    assert.equal(await js("globalThis.clipboardProbe"), wanted, id);
  };
  const clickSelector = (s) =>
    js(`document.querySelector(${JSON.stringify(s)}).click()`);
  const dimensions = (width, height, mobile = false) =>
    cdp("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
    });
  const ready =
    "document.readyState==='complete'&&document.getElementById('version')?.options.length>0";
  const layout = async () =>
    assert.equal(
      await js("document.documentElement.scrollWidth<=innerWidth+1"),
      true,
      "horizontal overflow",
    );
  async function nav(path) {
    assert.ok(!(await cdp("Page.navigate", { url: path })).errorText);
    await poll(
      () => js(`location.href===${JSON.stringify(path)}&&(${ready})`),
      "navigation " + path,
    );
  }
  async function reload(extra) {
    const old = await js("performance.timeOrigin");
    await cdp("Page.reload");
    await poll(
      () => js(`performance.timeOrigin!==${old}&&(${ready})&&(${extra})`),
      "fresh reload " + extra,
    );
  }
  async function shot(name) {
    if (!process.env.FORGE_SCREENSHOTS) return;
    const img = await cdp("Page.captureScreenshot", { format: "png" });
    await mkdir(join(root, "docs", "screenshots"), { recursive: true });
    await writeFile(
      join(root, "docs", "screenshots", name + ".png"),
      Buffer.from(img.data, "base64"),
    );
  }
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Network.enable");
  await cdp("Browser.setDownloadBehavior", {
    behavior: "allow",
    downloadPath: downloads,
  });
  await dimensions(1440, 1050);
  await nav(url);
  await layout();
  assert.equal(await js("document.documentElement.lang"), "en-US");
  assert.equal(
    await js("document.querySelector('h1').textContent"),
    "Enchant Forge",
  );
  assert.equal(await preview(), "", "fresh page requires version confirmation");
  for (const id of ["copyAll", "saveTxt", "saveFunction"]) assert.equal(await js(el(id)+".disabled"), true);
  await click("confirmVersion");
  const initial = await preview();
  assert.match(initial, /^\/give /);
  for (const [version, regex] of [
    ["1.12.2", /\{ench:\[/],
    ["1.20.4", /Enchantments:\[/],
    ["1.20.5", /enchantments=\{levels:/],
    ["1.21.5", /enchantments=\{"minecraft:/],
  ]) {
    await select("version", version);
    assert.equal(await preview(), "", "changed Java version must not render commands until confirmed");
    await click("confirmVersion");
    assert.match(await preview(), regex, version);
  }
  await click("clearAll");
  await set("name", "x".repeat(100));
  for (const [version, warn] of [["1.10.2", true], ["1.11", false]]) {
    await select("version", version);
    await click("confirmVersion");
    const shortLegacy = await preview();
    assert.ok(shortLegacy.length > 100 && shortLegacy.length < 256);
    const messages = await js(el("outputMetrics") + ".textContent");
    assert.equal(messages.includes("limit of 100"), warn);
    assert.doesNotMatch(messages, /or function/);
  }
  await set("name", "");
  await select("version", "1.21.5");
  await select("gearPreset", "survival");
  const kit = await preview();
  assert.equal(kit.split("\n").length, 4);
  assert.doesNotMatch(kit, /binding_curse|vanishing_curse/);
  await click("binding");
  assert.match(await preview(), /binding_curse/);
  assert.doesNotMatch(await preview(), /vanishing_curse/);
  await set("name", '"\\<b>literal</b>');
  assert.match(await preview(), /<b>literal<\/b>/);
  assert.equal(
    await js("document.querySelectorAll('#output pre b').length"),
    0,
  );
  await set("target", "@p\n/say denied");
  assert.equal(await preview(), "");
  await set("target", "@p");
  await set("name", "");
  await select("version", "1.20.1");
  assert.equal(await preview(), "");
  await click("confirmVersion");
  await select("kind", "sword");
  await clickSelector('#mode [data-value="all"]');
  await select("outputMode", "chat");
  const chat = await preview();
  assert.match(chat, /^\/give /);
  assert.ok(chat.split("\n").some(line=>line.length>256));
  const metrics = await js(el("outputMetrics")+".textContent");
  assert.match(metrics, /char/i);
  assert.match(metrics, /256/);
  assert.ok(metrics.includes(String(Math.max(...chat.split("\n").map(x => x.length)))));
  await copy("copyAll", chat);
  await download(".txt", "saveTxt", chat);
  const slashless = chat.split("\n").map(line=>line.replace(/^\//,"")).join("\n");
  await select("outputMode", "block");
  assert.equal(await preview(), slashless);
  assert.equal(await js(el("outputMetrics")+".classList.contains('warntext')"), false);
  await copy("copyAll", slashless);
  await download(".txt", "saveTxt", slashless);
  await select("outputMode", "function");
  assert.equal(await preview(), slashless);
  await copy("copyAll", slashless);
  await download(".txt", "saveTxt", slashless);
  await download(".mcfunction", "saveFunction", slashless);
  await select("outputMode", "chat");
  await download(".mcfunction", "saveFunction", slashless);
  const before = await preview();
  await click("language");
  assert.equal(await js("document.documentElement.lang"), "zh-CN");
  assert.equal(
    await js("document.querySelector('h1').textContent"),
    "附魔指令工坊",
  );
  assert.equal(await preview(), before);
  await click("theme");
  assert.equal(await js("document.body.classList.contains('light')"), true);
  await reload(
    "document.documentElement.lang==='zh-CN'&&document.body.classList.contains('light')",
  );
  assert.equal(await js(el("version")+".value"), "1.20.1");
  const persisted = await preview();
  assert.match(persisted, /Enchantments:\[/);
  await click("language");
  await click("theme");
  await shot("desktop");
  await click("tabBuff");
  await select("buffVersion", "1.20.1");
  assert.match(await effect(), /\/effect give/, "same version confirmation is shared across panels");
  await select("buffVersion", "1.19.4");
  assert.equal(await effect(), "", "another effects version must be confirmed");
  await click("buffConfirmVersion");
  assert.match(await effect(), /\/effect give/);
  await clickSelector('#buffEdition [data-value="bedrock"]');
  assert.equal(await effect(), "", "new edition requires confirmation");
  await click("buffConfirmVersion");
  await clickSelector('#buffAction [data-value="clearall"]');
  assert.match(await effect(), /\/effect \S+ clear/);
  await clickSelector('#buffAction [data-value="give"]');
  await select("buffVersion", "1.21.0");
  assert.equal(await effect(), "");
  await click("buffConfirmVersion");
  assert.match(await effect(), /1000000/);
  assert.doesNotMatch(await effect(), /\binfinite\b/);
  await select("buffVersion", "1.21.40");
  await click("buffConfirmVersion");
  assert.match(await effect(), /\binfinite\b/);
  assert.match(await js(el("buffOutputMetrics")+".textContent"), /char/i);
  await select("buffOutputMode", "chat");
  const buffChat = await effect();
  assert.match(buffChat, /^\/effect /);
  assert.ok((await js(el("buffOutputMetrics")+".textContent")).includes(String(Math.max(...buffChat.split("\n").map(x => x.length)))));
  const buffBare = buffChat.split("\n").map(line=>line.replace(/^\//,"")).join("\n");
  await copy("buffCopy", buffChat);
  await download(".txt", "buffTxt", buffChat);
  for (const mode of ["block", "function"]) {
    await select("buffOutputMode", mode);
    assert.equal(await effect(), buffBare);
    assert.match(await js(el("buffOutputMetrics") + ".textContent"), /@s/);
    await set("buffTarget", "@p");
    assert.doesNotMatch(await js(el("buffOutputMetrics") + ".textContent"), /@s/);
    await set("buffTarget", "@s");
    await copy("buffCopy", buffBare);
    await download(".txt", "buffTxt", buffBare);
  }
  await select("buffOutputMode", "chat");
  await download(".mcfunction", "buffFn", buffBare);
  await dimensions(390, 844, true);
  await layout();
  await shot("mobile");
  await poll(
    () => js("!!navigator.serviceWorker?.controller"),
    "service worker",
  );
  await cdp("Network.emulateNetworkConditions", {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  });
  await reload("!!navigator.serviceWorker.controller");
  assert.equal(await js(el("version")+".value"), "1.21.40");
  assert.match(await preview(), /^\/give @s /);
  await click("tabBuff");
  assert.equal(await js(el("buffVersion")+".value"), "1.21.40");
  assert.match(await effect(), /\binfinite\b/);
  await click("tabEnchant");
  await clickSelector('#edition [data-value="java"]');
  assert.equal(await js(el("version")+".value"), "1.19.4");
  await select("version", "1.20.1");
  assert.equal(await preview(), persisted);
  await nav(
    pathToFileURL(join(root, "dist", "minecraft_enchantment_forge.html")).href,
  );
  await layout();
  assert.equal(await preview(), "");
  await click("confirmVersion");
  assert.equal(await preview(), initial);
  await click("tabBuff");
  assert.match(await effect(), /\/effect give /);
  await clickSelector('#buffAction [data-value="clearall"]');
  assert.match(await effect(), /\/effect clear /);
  assert.deepEqual(errors, []);
  console.log(
    "Chrome passed: subpath, four Java formats, armor, presets, independent curses, literal input, target rejection, format/clipboard/TXT/MCFUNCTION parity, chat metrics, version confirmation persistence, bilingual and theme persistence, Bedrock status effects, desktop/mobile layout, real offline PWA reload and file:// parity.",
  );
} catch (e) {
  console.error(stderr.slice(-1600));
  throw e;
} finally {
  socket?.close();
  browser.kill();
  await new Promise((r) => {
    if (browser.exitCode !== null) r();
    else {
      browser.once("exit", r);
      setTimeout(r, 2500).unref();
    }
  });
  server.close();
  await rm(tmp, { recursive: true, force: true, maxRetries: 2 }).catch(
    () => {},
  );
}
