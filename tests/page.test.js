// Vérifie que la page et ses fichiers sont cohérents (sans navigateur).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

// Scripts de l'application : fichiers js/*.js, chargés dans l'ordre de index.html (portée globale commune).
const appFiles = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m => m[1]);
const appScript = () => appFiles.map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n");

test("le script de la page se compile", () => {
  assert.ok(appFiles.length >= 1, "aucun fichier js/ chargé par la page");
  assert.ok(!/<script>/.test(html), "script en ligne inattendu dans index.html");
  new Function(appScript());
  for (const f of appFiles) assert.ok(fs.existsSync(path.join(root, f)), "fichier manquant : " + f);
});

test("les fichiers js/ sont listés dans le service worker, dans le même ordre", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const cached = JSON.parse(sw.match(/const FILES = (\[[^\]]*\])/)[1]).filter(f => f.startsWith("js/"));
  assert.deepEqual(cached, appFiles);
});

test("les fichiers référencés existent (page, manifeste, service worker)", () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#:$]+)"/g)].map(m => m[1]);
  refs.push(...[...appScript().matchAll(/loadScript\("([^"]+)"\)/g)].map(m => m[1]));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  refs.push(...manifest.icons.map(i => i.src));
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  refs.push(...JSON.parse(sw.match(/const FILES = (\[[^\]]*\])/)[1]).filter(f => f !== "./"));
  for (const r of refs) assert.ok(fs.existsSync(path.join(root, r)), "fichier manquant : " + r);
});

test("chaque identifiant utilisé par le script existe dans la page", () => {
  const script = appScript();
  const ids = new Set([...script.matchAll(/(?:\$|tcGet)\("([A-Za-z][\w-]*)"\)/g)].map(m => m[1]));
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), "identifiant absent de la page : " + id);
});

test("la page ne passe pas sous la barre d'état de l'iPhone (pas de viewport-fit=cover)", () => {
  const viewport = html.match(/<meta name="viewport" content="([^"]*)"/)[1];
  assert.ok(!/viewport-fit\s*=\s*cover/.test(viewport), "viewport-fit=cover fait passer le bandeau sous la barre d'état, où iOS le floute");
});

test("les ressources de css/design.css existent et sont mises en cache hors ligne", () => {
  const css = fs.readFileSync(path.join(root, "css/design.css"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const cached = JSON.parse(sw.match(/const FILES = (\[[^\]]*\])/)[1]);
  const urls = [...css.matchAll(/url\("(\.\.\/[^"]+)"\)/g)].map(m => m[1].replace("../", ""));
  assert.ok(urls.length >= 1);
  for (const u of urls) { assert.ok(fs.existsSync(path.join(root, u)), "fichier manquant : " + u); assert.ok(cached.includes(u), "absent du service worker : " + u); }
});

test("le service worker contourne le cache du navigateur (nouvelle version visible tout de suite)", () => {
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.match(sw, /fetch\(req, \{ cache: "no-cache" \}\)/);
  assert.match(sw, /cache: "reload"/);
});

test("le manifeste est complet pour l’installation (id, portée, icônes)", () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  assert.equal(m.id, "./");
  assert.equal(m.start_url, "./");
  assert.equal(m.scope, "./");
  assert.equal(m.display, "standalone");
  assert.ok(m.icons.some(i => i.purpose === "maskable" && i.sizes === "512x512"), "icône maskable 512 manquante");
  assert.ok(m.icons.some(i => i.sizes === "512x512" && !i.purpose), "icône 512 manquante");
});
