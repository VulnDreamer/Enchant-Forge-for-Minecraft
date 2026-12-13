"use strict";
const locales = FORGE_DATA.locales;
function getPreference(key, fallback) {
  try {
    return localStorage.getItem("forge-" + key) || fallback;
  } catch {
    return fallback;
  }
}
function savePreference(key, value) {
  try {
    localStorage.setItem("forge-" + key, value);
  } catch {}
}
let forgeLanguage =
  getPreference("language", "en-US") === "zh-CN" ? "zh-CN" : "en-US";
const getLanguage = () => forgeLanguage;
const english = (key) =>
  Object.hasOwn(locales["en-US"], key) ? locales["en-US"][key] : key;
function t(key, vars = {}) {
  const value = forgeLanguage === "zh-CN" ? key : english(key.trim());
  const text =
    forgeLanguage === "zh-CN" ? value : key.replace(key.trim(), () => value);
  return text.replace(/\{(\w+)\}/g, (m, k) =>
    Object.hasOwn(vars, k) ? String(vars[k]) : m,
  );
}
function catalogName(domain, entry) {
  if (forgeLanguage !== "zh-CN" && domain === "enchantment") {
    if (entry.id === "power") return "Power";
    if (entry.id === "respiration") return "Respiration";
  }
  return t(entry.name);
}
const originals = new WeakMap();
function translateStatic() {
  document.documentElement.lang = forgeLanguage;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    if (node.parentElement?.closest("script,style,pre,code,[data-no-i18n]"))
      continue;
    const raw = originals.get(node) ?? node.nodeValue;
    const key = raw.trim().replace(/\s+/g, " ");
    if (!Object.hasOwn(locales["en-US"], key)) continue;
    originals.set(node, raw);
    node.nodeValue = raw.replace(raw.trim(), () => t(key));
  }
  for (const el of document.querySelectorAll("[placeholder],[aria-label]")) {
    if (el.closest("[data-no-i18n]")) continue;
    const attrs = originals.get(el) ?? {};
    for (const k of ["placeholder", "aria-label"]) {
      const value = attrs[k] ?? el.getAttribute(k);
      if (!value || !Object.hasOwn(locales["en-US"], value)) continue;
      attrs[k] = value;
      el.setAttribute(k, t(value));
    }
    originals.set(el, attrs);
  }
}
function setLanguage(value) {
  forgeLanguage = value === "zh-CN" ? "zh-CN" : "en-US";
  savePreference("language", forgeLanguage);
  if (typeof document !== "undefined") translateStatic();
}
