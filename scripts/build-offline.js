"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const write = (p, s) => {
  fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
  fs.writeFileSync(path.join(root, p), s);
};
const json = (p) => JSON.parse(read("data/" + p + ".json"));
const data = Object.fromEntries(
  ["versions", "enchantments", "effects", "items", "presets"].map((k) => [
    k,
    json(k),
  ]),
);
data.locales = Object.fromEntries(
  ["en-US", "zh-CN"].map((k) => [k, json("locales/" + k)]),
);
const literal = JSON.stringify(data, null, 2)
  .replace(/</g, "\\u003c")
  .replace(/\u2028/g, "\\u2028")
  .replace(/\u2029/g, "\\u2029");
write(
  "assets/js/data.js",
  "'use strict';\n// Generated from data/*.json by npm run build.\nconst FORGE_DATA = " +
    literal +
    ";\n",
);
const html = read("index.html");
const assetPaths = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)]
  .map((m) => m[1])
  .filter((x) => !x.endsWith(".png"));
const sw = read("sw.js");
const cacheRevision = /const\s+CURRENT\s*=\s*PREFIX\s*\+\s*["'][^"']+["']\s*;/;
if (!cacheRevision.test(sw)) throw new Error("Missing service worker revision marker");
const hashFiles = [
  ...new Set([
    ...assetPaths,
    "manifest.json",
    "assets/icons/icon-192.png",
    "assets/icons/icon-512.png",
  ]),
];
const hasher = createHash("sha256").update(html);
for (const p of hashFiles) hasher.update(fs.readFileSync(path.join(root, p)));
const hash = hasher
  .update(sw.replace(cacheRevision, "const CURRENT=PREFIX;"))
  .digest("hex")
  .slice(0, 16);
write(
  "sw.js",
  sw.replace(
    cacheRevision,
    `const CURRENT = PREFIX + "${hash}";`,
  ),
);
const icon =
  "data:image/svg+xml;base64," +
  Buffer.from(read("assets/icons/forge.svg")).toString("base64");
const offline = html
  .replace(
    /<meta\s+http-equiv="Content-Security-Policy"[^>]*>/i,
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'\">",
  )
  .replace(/<link rel="manifest"[^>]*>\n?/, "")
  .replace("./assets/icons/forge.svg", icon)
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/([^"]+)"\s*\/?>/g,
    (_, p) => "<style>\n" + read(p) + "\n</style>",
  )
  .replace(/<script\s+defer\s+src="\.\/([^"]+)"\s*>\s*<\/script>/g, (_, p) =>
    p.endsWith("/install.js")
      ? ""
      : "<script>\n" +
        read(p).replace(/<\/script/gi, "<\\/script") +
        "\n</script>",
  )
  .replace(
    "<!-- FORGE_SCRIPTS -->",
    "<!-- Standalone offline distribution -->",
  );
write("dist/minecraft_enchantment_forge.html", offline);
