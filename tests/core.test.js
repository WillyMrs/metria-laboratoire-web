// Tests du moteur de calcul MÉTRIA Web. Lancer : node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../metria-core.js");
const { tcCatalog, tcPriceCatalog } = require("../catalogue.js");

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg || ""} attendu ${b}, obtenu ${a}`);
const wall = (length, extra = {}) => ({ length, startHeight: null, endHeight: null, rampant: false, turn: 90, ...extra });
const rect = (a, b) => [wall(a), wall(b), wall(a), wall(b)];
const room = (walls, openings = [], h = "2.5", id = 1, name = "Pièce") => ({ id, name, defaultHeight: h, walls, openings });

test("readNumber : virgule, point, vide et texte", () => {
  assert.equal(C.readNumber("2,5"), 2.5);
  assert.equal(C.readNumber(" 4.20 "), 4.2);
  assert.equal(C.readNumber(""), null);
  assert.equal(C.readNumber(null), null);
  assert.equal(C.readNumber("abc"), null);
  assert.equal(C.readNumber("0"), 0);
  assert.equal(C.readNumber(NaN), null);
});

test("pièce rectangulaire 4,20 × 3,60 × 2,50 : 39 m² bruts", () => {
  const a = C.analyseRoom(rect(4.2, 3.6), [], 2.5);
  assert.equal(a.status, "complete");
  near(a.gross, 39); near(a.net, 39);
});

test("hauteur héritée de la pièce et hauteur propre d'un mur", () => {
  const w = rect(4, 3); w[0].startHeight = 3;
  const a = C.analyseRoom(w, [], 2.5);
  near(a.gross, 4 * 3 + 3 * 2.5 + 4 * 2.5 + 3 * 2.5);
});

test("hauteur absente : jamais remplacée par zéro", () => {
  const a = C.analyseRoom(rect(4, 3), [], null);
  assert.equal(a.status, "partial");
  assert.equal(a.gross, 0);
  assert.ok(a.walls.every(w => w.gross === null));
  assert.ok(a.issues.some(t => t.includes("hauteur manquante")));
});

test("mur rampant : longueur × moyenne des hauteurs ; hauteur de fin manquante => provisoire", () => {
  const w = rect(4, 3); w[2] = wall(4, { rampant: true, endHeight: 3.5 });
  near(C.analyseRoom(w, [], 2.5).walls[2].gross, 4 * 3);
  w[2].endHeight = null;
  assert.equal(C.analyseRoom(w, [], 2.5).status, "partial");
});

test("ouvertures : déduction, incomplète, trop large", () => {
  const door = { wall: 1, type: "Porte", width: 0.83, height: 2.04, offset: null, sill: null };
  near(C.analyseRoom(rect(4.2, 3.6), [door], 2.5).deduct, 0.83 * 2.04);
  const incomplete = C.analyseRoom(rect(4.2, 3.6), [{ ...door, height: null }], 2.5);
  assert.equal(incomplete.status, "partial"); assert.equal(incomplete.deduct, 0);
  const tooWide = C.analyseRoom(rect(4.2, 3.6), [{ ...door, width: 5 }], 2.5);
  assert.equal(tooWide.status, "invalid"); assert.equal(tooWide.deduct, 0);
});

test("ouvertures qui se chevauchent : surface commune déduite une fois", () => {
  const o1 = { wall: 1, type: "Fenêtre", width: 1, height: 1, offset: 1, sill: 1 };
  const o2 = { wall: 1, type: "Fenêtre", width: 1, height: 1, offset: 1.5, sill: 1 };
  const a = C.analyseRoom(rect(4, 3), [o1, o2], 2.5);
  near(a.deduct, 1.5);
  assert.ok(a.notes.some(t => t.includes("chevauchent")));
});

test("dimensions types : déduites mais signalées à vérifier", () => {
  const a = C.analyseRoom(rect(4, 3), [{ wall: 1, type: "Porte", width: 0.83, height: 2.04, preset: true }], 2.5);
  assert.equal(a.status, "complete");
  assert.ok(a.notes.some(t => t.includes("à vérifier")));
});

test("valeurs peu plausibles : signalées sans bloquer le calcul", () => {
  const cm = C.analyseRoom([wall(420), wall(360), wall(420), wall(360)], [], 2.5);
  assert.equal(cm.status, "complete");
  assert.ok(cm.notes.some(t => t.includes("Mur 1") && t.includes("cm")));
  const h = C.analyseRoom(rect(4, 3), [], 25);
  assert.ok(h.notes.some(t => t.includes("Hauteur sous plafond de 25 m")));
  const own = rect(4, 3); own[1].startHeight = 0.9;
  assert.ok(C.analyseRoom(own, [], 2.5).notes.some(t => t.startsWith("Mur 2 : hauteur inhabituelle")));
  const ok = C.analyseRoom(rect(4.2, 3.6), [{ wall: 1, type: "Porte", width: 0.83, height: 2.04 }], 2.5);
  assert.equal(ok.notes.length, 0);
});

test("sol et plafond : rectangle, forme en L, contour ouvert, plafond en pente", () => {
  near(C.floorAndCeiling(rect(4.2, 3.6)).floor, 15.12);
  near(C.floorAndCeiling(rect(4.2, 3.6)).ceiling, 15.12);
  // L : 6 × 4 moins 3 × 2 = 18 m²
  const L = [wall(6), wall(2), wall(3, { turn: -90 }), wall(2), wall(3), wall(4)];
  L.forEach(w => { if (w.turn !== -90) w.turn = 90; });
  near(C.floorAndCeiling(L).floor, 18);
  const open = C.floorAndCeiling([wall(4), wall(3), wall(4), wall(2)]);
  assert.equal(open.floor, null); assert.match(open.reason, /non fermé/);
  const sloped = rect(4, 3); sloped[1] = wall(3, { rampant: true, endHeight: 3 });
  const s = C.floorAndCeiling(sloped);
  near(s.floor, 12); assert.equal(s.ceiling, null);
});

test("linéaires et annexes : périmètre, plinthes, embrasures, portes et huisseries", () => {
  const door = { wall: 1, type: "Porte", width: 0.83, height: 2.04, paintFaces: 2 };
  const win = { wall: 2, type: "Fenêtre", width: 1.2, height: 1.15, sill: 0.9, reveal: 0.2 };
  const a = C.linearsAndAnnexes(rect(4.2, 3.6), [door, win]);
  near(a.perimeter, 15.6); near(a.skirting, 15.6 - 0.83);
  near(a.reveals, 0.2 * (2 * 1.15 + 1.2));
  near(a.doorLeaves, 0.83 * 2.04 * 2); near(a.doorFrames, 2 * 2.04 + 0.83);
  assert.equal(a.partial, false);
  const missing = C.linearsAndAnnexes(rect(4.2, 3.6), [{ wall: 1, type: "Porte", width: 0.83, height: null }]);
  assert.equal(missing.partial, true);
  assert.equal(C.linearsAndAnnexes([wall(4), wall(null)], []).perimeter, null);
  const r = room(rect(4.2, 3.6), [door, win]);
  near(C.partArea(r, "reveals").area, 0.2 * 3.5); near(C.partArea(r, "doors").area, 0.83 * 2.04 * 2);
  assert.equal(C.partArea(room(rect(4, 3), []), "doors").area, null);
});

test("plafond : trémie déduite du plafond, jamais du sol", () => {
  const fc = C.floorAndCeiling(rect(5, 4), "1,5");
  near(fc.floor, 20); near(fc.ceiling, 18.5);
  assert.equal(C.floorAndCeiling(rect(5, 4), "25").ceiling, null);
  assert.equal(C.floorAndCeiling(rect(5, 4), "").ceiling, 20);
  const bad = C.floorAndCeiling(rect(5, 4), "abc");
  assert.equal(bad.ceiling, null); assert.match(bad.ceilingReason, /illisible/); near(bad.floor, 20);
  const r = { ...room(rect(5, 4)), ceilingOpenings: "2" };
  near(C.partArea(r, "ceiling").area, 18);
});

test("âge des prix relevés", () => {
  const now = new Date(Date.UTC(2027, 5, 1));
  assert.equal(C.priceAgeDays("2026-12-02", now), 181);
  assert.equal(C.priceAgeDays("2026-11-18 (15 kg : 2026-12-02)", now), 195);
  assert.equal(C.priceAgeDays("", now), null);
});

test("surface d'un calcul : pièce, murs + plafond, logement, pièce incomplète nommée", () => {
  const r1 = room(rect(4, 3), [], "2.5", 1, "Séjour"), r2 = room(rect(3, 3), [], "2.5", 2, "Chambre");
  near(C.resolveArea(1, "walls", [r1, r2]).area, 35);
  near(C.resolveArea(1, "wallsCeiling", [r1, r2]).area, 47);
  near(C.resolveArea("home", "ceiling", [r1, r2]).area, 21);
  const bad = room(rect(3, 3), [], "", 3, "Bureau");
  const res = C.resolveArea("home", "walls", [r1, bad]);
  assert.equal(res.area, null); assert.match(res.missing, /Bureau/);
  assert.equal(C.resolveArea("manual", "walls", [], "").area, null);
});

test("consommation : rendement par m², par couche", () => {
  const g = { basis: "coverage", application: "coat", yield: "10", unit: "L", coats: "2", packs: "1 L ; 2,5 L ; 10 L" };
  const r = C.computeConsumption(g, { area: 40, label: "test" }, null);
  assert.equal(r.state, "ok"); near(r.required, 8);
  assert.equal(r.reliable, false);
  const plan = C.optimizePackages(r.required, r.packages);
  near(plan.purchased, 8); near(plan.surplus, 0);
});

test("consommation : par m² et par mm d'épaisseur (enduit)", () => {
  const g = { basis: "thickness", application: "thickness", yield: "1,7", unit: "kg", thickness: "2", packs: "25 kg" };
  near(C.computeConsumption(g, { area: 10 }, null).required, 34);
});

test("consommation : données manquantes ou incohérentes", () => {
  const base = { basis: "coverage", application: "coat", yield: "10", unit: "L", coats: "2", packs: "" };
  assert.equal(C.computeConsumption({ ...base, coats: "" }, { area: 40 }, null).state, "incomplete");
  assert.equal(C.computeConsumption({ ...base, coats: "1,5" }, { area: 40 }, null).state, "invalid");
  assert.equal(C.computeConsumption(base, { area: null, missing: "x" }, null).state, "incomplete");
  assert.equal(C.computeConsumption({ ...base, packs: "5 kg" }, { area: 40 }, null).state, "invalid");
  assert.equal(C.computeConsumption({ ...base, basis: "thickness" }, { area: 40 }, null).state, "invalid");
  assert.equal(C.computeConsumption({ ...base, yield: "" }, { area: 40 }, null).state, "waiting");
});

test("consommation fiable : confirmée, sourcée et datée", () => {
  const g = { basis: "coverage", application: "coat", yield: "8", unit: "L", coats: "2", packs: "5 L", verified: true, source: "fiche", sourceDate: "2026-12-02" };
  assert.equal(C.computeConsumption(g, { area: 40 }, null).reliable, true);
  assert.equal(C.computeConsumption({ ...g, sourceDate: "" }, { area: 40 }, null).reliable, false);
});

test("choix des formats : coût minimal quand tous les prix sont connus, option au reliquat minimal", () => {
  const packs = C.parsePackages("1 L ; 5 L ; 15 L", "1 L | | 28,14 ; 5 L | | 78,81 ; 15 L | | 188,55", true);
  const plan = C.optimizePackages(12.5, packs);
  near(plan.ttc, 188.55); assert.equal(plan.rule, "cost");
  near(plan.alternative.ttc, 242.04); near(plan.alternative.surplus, 0.5);
});

test("choix des formats : prix incomplets => reliquat minimal", () => {
  const packs = C.parsePackages("1 L ; 5 L ; 15 L", "15 L | | 188,55", true);
  const plan = C.optimizePackages(12.5, packs);
  assert.equal(plan.rule, "surplus"); near(plan.surplus, 0.5);
});

test("choix des formats : prix non vérifiés ignorés", () => {
  const packs = C.parsePackages("1 L", "1 L | | 10", false);
  assert.equal(packs[0].ttc, null);
});

test("liste d'achat : un même produit sur deux calculs est acheté en une fois", () => {
  const g = id => ({ id, product: "P", packs: "5 L ; 15 L", prices: "5 L | | 50 ; 15 L | | 120" });
  const res = req => ({ state: "ok", required: req, unit: "L", reliable: true, packages: C.parsePackages("5 L ; 15 L", "5 L | | 50 ; 15 L | | 120", true), pricesOk: true, hasPrices: true });
  const list = C.shoppingList([{ group: g(1), result: res(8), productName: "P" }, { group: g(2), result: res(6), productName: "P" }, { group: g(3), result: { state: "incomplete", message: "x" } }]);
  assert.equal(list.lines.length, 1);
  near(list.lines[0].required, 14);
  near(list.lines[0].plan.ttc, 120);
  assert.equal(list.skipped.length, 1);
  assert.equal(list.total.complete, false);
});

test("bibliothèque : cohérence des données", () => {
  const ids = new Set();
  for (const p of tcCatalog) {
    assert.ok(!ids.has(p.id), "identifiant en double " + p.id); ids.add(p.id);
    assert.ok(["L", "kg"].includes(p.unit), p.id + " unité");
    assert.ok(p.packages.length, p.id + " formats");
    for (const f of p.packages) assert.match(f, new RegExp("^[0-9]+(,[0-9]+)? " + p.unit + "$"), p.id + " format " + f);
    assert.ok(/^https:\/\//.test(p.source), p.id + " source");
    if (p.verified) {
      assert.match(p.checkedAt || "", /^\d{4}-\d{2}-\d{2}$/, p.id + " date de vérification");
      if (p.basis !== "unknown") assert.ok(p.yield > 0, p.id + " rendement");
    }
    assert.equal((p.basis === "thickness"), (p.application === "thickness"), p.id + " base / application");
  }
  for (const [id, data] of Object.entries(tcPriceCatalog)) {
    const p = tcCatalog.find(x => x.id === id);
    assert.ok(p, "tarif sans produit " + id);
    for (const f of Object.keys(data.prices)) assert.ok(p.packages.includes(f), id + " tarif hors formats " + f);
    assert.ok(data.sources.length && data.sources.every(s => /^https:\/\//.test(s.url)), id + " sources des tarifs");
  }
});

test("scanToState : pièce rectangulaire, murs, rotations et ouvertures", () => {
  const r = C.scanToState({ app: "metria-scan", schema: 1, title: "T", rooms: [{ name: "A", height: 2.5, corners: [[0, 0], [5, 0], [5, 4], [0, 4]], openings: [{ wall: 1, type: "Porte", width: 0.83, height: 2.04, offset: 1 }] }] });
  const rm = r.state.rooms[0];
  assert.deepEqual(rm.walls.map(w => [w.length, w.turn]), [[5, 90], [4, 90], [5, 90], [4, 90]]);
  assert.equal(rm.freeShape, false); assert.equal(r.state.reportTitle, "T");
  const a = C.analyseRoom(rm.walls, rm.openings, 2.5);
  near(a.net, 45 - 0.83 * 2.04, "surface nette"); assert.equal(r.warnings.length, 0);
});

test("scanToState : sens horaire inversé, ouvertures remappées, hauteur absente = non renseignée", () => {
  const r = C.scanToState({ app: "metria-scan", schema: 1, rooms: [{ name: "B", corners: [[0, 0], [0, 3], [4, 3], [4, 0]], openings: [{ wall: 1, type: "Porte", width: 0.8, height: 2, offset: 1 }] }] });
  const rm = r.state.rooms[0];
  assert.deepEqual(rm.walls.map(w => w.length), [3, 4, 3, 4]);
  assert.equal(rm.openings[0].wall, 3); near(rm.openings[0].offset, 1.2);
  assert.equal(rm.defaultHeight, ""); assert.ok(r.warnings.some(w => w.includes("hauteur")));
  assert.equal(rm.openings[0].sill, null);
});

test("scanToState : pièce en L, rotations de -90", () => {
  const r = C.scanToState({ app: "metria-scan", schema: 1, rooms: [{ name: "L", height: 2.5, corners: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 4 }, { x: 0, y: 4 }, { x: 0, y: 0 }] }] });
  const rm = r.state.rooms[0];
  assert.equal(rm.walls.length, 6); assert.equal(rm.freeShape, true);
  assert.deepEqual(rm.walls.map(w => w.turn), [90, 90, -90, 90, 90, 90]);
  const ct = C.contour(rm.walls);
  assert.equal(ct.complete, true); near(ct.perimeter, 16); assert.ok(ct.gap < 1e-6, "contour fermé");
});

test("scanToState : refus des fichiers inutilisables, avertissements pour le reste", () => {
  const ok = c => ({ app: "metria-scan", schema: 1, rooms: [c] });
  assert.throws(() => C.scanToState({ hello: 1 }), /pas un relevé scanné/);
  assert.throws(() => C.scanToState({ app: "metria-scan", schema: 2, rooms: [] }), /version/);
  assert.throws(() => C.scanToState({ app: "metria-scan", schema: 1, units: "cm", rooms: [{}] }), /unité/);
  assert.throws(() => C.scanToState(ok({ corners: [[0, 0], [1, 0]] })), /3 coins/);
  assert.throws(() => C.scanToState(ok({ corners: [[0, 0], [1, 0], [2, 0]] })), /aucune surface/);
  assert.throws(() => C.scanToState(ok({ corners: [[0, 0], [0, 0], [4, 0], [4, 3]] })), /longueur nulle/);
  assert.throws(() => C.scanToState(ok({ corners: [[0, 0], ["a", 0], [4, 3]] })), /invalide/);
  const r = C.scanToState(ok({ height: 2.5, corners: [[0, 0], [4, 0], [4, 3], [0, 3]], openings: [{ wall: 9, type: "Truc", width: 1, height: 1, offset: 0 }] }));
  assert.equal(r.state.rooms[0].openings[0].wall, null); assert.equal(r.state.rooms[0].openings[0].type, "Autre"); assert.equal(r.warnings.length, 2);
});

test("coefficient de perte : option explicite, jamais implicite", () => {
  const g = { product: "", basis: "coverage", application: "coat", yield: "10", unit: "L", coats: "2", thickness: "", packs: "", prices: "", priceSource: "", pricesVerified: false, source: "s", sourceDate: "2026-12-04", verified: true, support: "", compatible: "" };
  const res = { area: 20, label: "test", missing: null };
  const base = C.computeConsumption(g, res, null);
  near(base.required, 4); assert.equal(base.loss, null);
  assert.equal(C.computeConsumption({ ...g, loss: "" }, res, null).required, base.required);
  assert.equal(C.computeConsumption({ ...g, loss: "0" }, res, null).loss, null);
  const r = C.computeConsumption({ ...g, loss: "10" }, res, null);
  near(r.required, 4.4); near(r.baseRequired, 4); assert.equal(r.loss, 10); assert.ok(r.formula.endsWith("+ 10 % de perte"));
  near(C.computeConsumption({ ...g, loss: "7,5" }, res, null).required, 4.3);
  ["abc", "-5", "101"].forEach(l => assert.equal(C.computeConsumption({ ...g, loss: l }, res, null).state, "invalid", l));
});

test("plafond : pans inclinés et surface saisie", () => {
  const w = rect(5, 4); // sol 20 m²
  near(C.floorAndCeiling(w, "").ceiling, 20);
  // pan de 5 m de large, projection 2 m, hauteurs 1 et 3 (dénivelé 2) : 5 × √8 remplace 5 × 2
  const s = C.floorAndCeiling(w, "", { slopes: [{ width: "5", run: "2", low: "1", high: "3" }] });
  near(s.ceiling, 20 - 10 + 5 * Math.sqrt(8)); near(s.slopeExtra, 5 * Math.sqrt(8) - 10);
  // mur rampant sans pan : non calculé ; avec pan : calculé ; surface saisie : prioritaire
  const r = rect(5, 4); r[1] = { ...r[1], rampant: true, startHeight: 1, endHeight: 2.5 };
  assert.equal(C.floorAndCeiling(r, "").ceiling, null);
  near(C.floorAndCeiling(r, "", { slopes: [{ width: 5, run: 2, low: 1, high: 2.5 }] }).ceiling, 10 + 5 * Math.hypot(2, 1.5));
  assert.equal(C.floorAndCeiling(r, "", { manual: "18,5" }).ceiling, 18.5);
  // données incomplètes ou invalides : jamais 0
  ["", "0", "abc", "-3"].slice(1).forEach(m => assert.equal(C.floorAndCeiling(w, "", { manual: m }).ceiling, null, m));
  assert.equal(C.floorAndCeiling(w, "", { slopes: [{ width: "5", run: "2", low: "1", high: "" }] }).ceiling, null);
  assert.equal(C.floorAndCeiling(w, "", { slopes: [{ width: "5", run: "9", low: "1", high: "2" }] }).ceiling, null);
  const rs = C.roomSurfaces({ walls: w, openings: [], defaultHeight: "2.5", ceilingSlopes: [{ width: "5", run: "2", low: "1", high: "3" }] });
  near(rs.ceiling, 10 + 5 * Math.sqrt(8));
});

test("roomSurfaces : détail du plafond pour le PDF", () => {
  const w = rect(5, 4);
  const a = C.roomSurfaces({ walls: w, openings: [], defaultHeight: "2.5", ceilingSlopes: [{ width: "5", run: "2", low: "1", high: "3" }], ceilingOpenings: "1" });
  assert.equal(a.ceilingDetail.slopeCount, 1); near(a.ceilingDetail.slopeExtra, 5 * Math.sqrt(8) - 10); assert.equal(a.ceilingDetail.deduct, 1);
  const b = C.roomSurfaces({ walls: w, openings: [], defaultHeight: "2.5", ceilingManual: "18" });
  assert.equal(b.ceilingDetail.manual, true); near(b.ceiling, 18);
  const c = C.roomSurfaces({ walls: w, openings: [], defaultHeight: "2.5" });
  assert.equal(c.ceilingDetail.slopeCount, 0); assert.equal(c.ceilingDetail.manual, false);
});

test("murs isolés : surface des murs seule, pas de sol ni de plafond, exclus de ces totaux du logement", () => {
  const room = { id: 1, name: "Séjour", defaultHeight: "2.5", walls: [4, 3, 4, 3].map(l => ({ length: l, turn: 90 })), openings: [] };
  const iso = { id: 2, name: "Mur bordeaux", isolated: true, defaultHeight: "2.5", walls: [{ length: 3 }], openings: [{ wall: 1, type: "Porte", width: 0.8, height: 2 }] };
  const s = C.roomSurfaces(iso);
  assert.equal(s.walls.status, "complete");
  assert.ok(Math.abs(s.walls.net - (7.5 - 1.6)) < 1e-9);
  assert.equal(s.floor, null); assert.equal(s.ceiling, null); assert.equal(s.isolated, true);
  assert.ok(Math.abs(C.resolveArea("2", "walls", [room, iso]).area - 5.9) < 1e-9);
  assert.match(C.resolveArea("2", "ceiling", [room, iso]).missing, /murs isolés/);
  assert.ok(Math.abs(C.resolveArea("home", "walls", [room, iso]).area - (35 + 5.9)) < 1e-9);
  assert.ok(Math.abs(C.resolveArea("home", "ceiling", [room, iso]).area - 12) < 1e-9);
  assert.ok(Math.abs(C.resolveArea("home", "wallsCeiling", [room, iso]).area - (35 + 12 + 5.9)) < 1e-9);
});

test("un groupe de murs isolés vide n'empêche pas le calcul du logement", () => {
  const room = { id: 1, name: "Séjour", defaultHeight: "2.5", walls: [4, 3, 4, 3].map(l => ({ length: l, turn: 90 })), openings: [] };
  const empty = { id: 2, name: "Murs isolés 1", isolated: true, defaultHeight: "", walls: [{ length: null }], openings: [] };
  assert.ok(Math.abs(C.resolveArea("home", "walls", [room, empty]).area - 35) < 1e-9);
  assert.equal(C.resolveArea("2", "walls", [room, empty]).area, null);
});

test("mesure sur photo : redressement de perspective exact", () => {
  // Plan du mur (m) → image (px) par une homographie quelconque (photo prise de biais).
  const Hpi = C.homography([[0, 0], [4, 0], [4, 2.5], [0, 2.5]], [[300, 200], [3500, 420], [3450, 2700], [350, 2900]]);
  const img = pts => pts.map(p => C.applyHomography(Hpi, p));
  const ref = img([[1, 0.5], [1.21, 0.5], [1.21, 0.797], [1, 0.797]]); // A4 portrait collée sur le mur
  const wallQ = img([[0, 0], [4, 0], [4, 2.5], [0, 2.5]]);
  const door = img([[2.5, 0.46], [3.33, 0.46], [3.33, 2.5], [2.5, 2.5]]); // porte 0,83 × 2,04, au sol
  const m = C.photoMeasure({ ref, refW: 0.21, refH: 0.297, wall: wallQ, openings: [door] });
  near(m.width, 4, "largeur"); near(m.height, 2.5, "hauteur");
  near(m.openings[0].width, 0.83, "largeur porte"); near(m.openings[0].height, 2.04, "hauteur porte");
  near(m.openings[0].offset, 2.5, "position porte"); near(m.openings[0].sill, 0, "appui porte");
  assert.equal(m.uncertainty, 0);
});

test("mesure sur photo : précision estimée, meilleure avec une grande référence ; points incohérents refusés", () => {
  const Hpi = C.homography([[0, 0], [4, 0], [4, 2.5], [0, 2.5]], [[300, 200], [3500, 420], [3450, 2700], [350, 2900]]);
  const img = pts => pts.map(p => C.applyHomography(Hpi, p));
  const wallQ = img([[0, 0], [4, 0], [4, 2.5], [0, 2.5]]);
  const small = C.photoMeasure({ ref: img([[1, 0.5], [1.21, 0.5], [1.21, 0.797], [1, 0.797]]), refW: 0.21, refH: 0.297, wall: wallQ, pointError: 12 });
  const big = C.photoMeasure({ ref: img([[2.5, 0.46], [3.33, 0.46], [3.33, 2.5], [2.5, 2.5]]), refW: 0.83, refH: 2.04, wall: wallQ, pointError: 12 });
  assert.ok(small.uncertainty > 0 && big.uncertainty > 0);
  assert.ok(big.uncertainty < small.uncertainty, `porte ${big.uncertainty} % < A4 ${small.uncertainty} %`);
  assert.equal(C.photoMeasure({ ref: [[0, 0], [10, 0], [0, 10], [10, 10]], refW: 0.21, refH: 0.297, wall: wallQ }), null, "coins croisés");
  assert.equal(C.photoMeasure({ ref: img([[1, 0.5], [1.21, 0.5], [1.21, 0.797], [1, 0.797]]), refW: null, refH: 0.297, wall: wallQ }), null, "dimension absente");
});

test("mesure sur photo : murs et ouvertures signalés comme estimation", () => {
  const a = C.analyseRoom([wall(4, { photo: 3.2 })], [{ wall: 1, type: "Porte", width: 0.83, height: 2.04, offset: 1, sill: 0, photo: 4 }], 2.5);
  assert.equal(a.status, "complete"); assert.equal(a.estimated, true);
  assert.ok(a.notes.some(n => n.startsWith("Mur 1 : mesuré sur photo (±3,2 %")));
  assert.ok(a.notes.some(n => n.startsWith("Ouverture 1 : mesurée sur photo")));
  assert.equal(C.analyseRoom([wall(4)], [], 2.5).estimated, false);
});
