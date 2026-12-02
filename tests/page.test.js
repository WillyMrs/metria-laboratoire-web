// Vérifie que la page et ses fichiers sont cohérents (sans navigateur).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("le script de la page se compile", () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scripts.length >= 1);
  for (const s of scripts) new Function(s[1]);
});

test("les fichiers référencés existent (page, manifeste, service worker)", () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#:$]+)"/g)].map(m => m[1]);
  refs.push(...[...html.matchAll(/loadScript\("([^"]+)"\)/g)].map(m => m[1]));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  refs.push(...manifest.icons.map(i => i.src));
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  refs.push(...JSON.parse(sw.match(/const FILES = (\[[^\]]*\])/)[1]).filter(f => f !== "./"));
  for (const r of refs) assert.ok(fs.existsSync(path.join(root, r)), "fichier manquant : " + r);
});

test("chaque identifiant utilisé par le script existe dans la page", () => {
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join("\n");
  const ids = new Set([...script.matchAll(/(?:\$|tcGet)\("([A-Za-z][\w-]*)"\)/g)].map(m => m[1]));
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), "identifiant absent de la page : " + id);
});
