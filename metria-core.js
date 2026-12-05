/* MÉTRIA Web — moteur de calcul (sans DOM).
 * Utilisé par index.html dans le navigateur et par les tests automatiques (node --test).
 * Règle générale : une donnée absente ou illisible vaut null, jamais 0.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MetriaCore = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const EPS = 1e-9;
  const OPENING_TYPES = ["Porte", "Fenêtre", "Baie", "Autre"];
  /** Bornes de plausibilité (m) : hors de ces bornes, une alerte est affichée. */
  const PLAUSIBLE = { length: [0.1, 25], height: [1.8, 6], openingWidth: 6, openingHeight: 4 };

  /** Lecture tolérante d'un nombre : virgule ou point décimal ; vide ou illisible => null. */
  function readNumber(v) {
    if (v === "" || v === null || v === undefined) return null;
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    const s = String(v).trim().replace(/\s/g, "").replace(",", ".");
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  /** Aire de l'union de rectangles (ouvertures positionnées d'un même mur). */
  function rectangleUnionArea(rectangles) {
    const xs = [...new Set(rectangles.flatMap(r => [r.x1, r.x2]))].sort((a, b) => a - b);
    let area = 0;
    for (let i = 0; i < xs.length - 1; i++) {
      const x1 = xs[i], x2 = xs[i + 1];
      if (x2 <= x1) continue;
      const spans = rectangles.filter(r => r.x1 < x2 && r.x2 > x1).map(r => [r.y1, r.y2]).sort((a, b) => a[0] - b[0]);
      let y1 = null, y2 = null, total = 0;
      for (const span of spans) {
        if (y1 === null) [y1, y2] = span;
        else if (span[0] <= y2) y2 = Math.max(y2, span[1]);
        else { total += y2 - y1; [y1, y2] = span; }
      }
      if (y1 !== null) total += y2 - y1;
      area += (x2 - x1) * total;
    }
    return area;
  }

  /** Surfaces murales d'une pièce : brute, déductions, nette, par mur et par catégorie. */
  function analyseRoom(roomWalls, roomOpenings, roomH) {
    const shown = v => String(v).replace(".", ",");
    const issues = [], notes = [];
    let missing = false, invalid = false;
    if (!roomWalls.length) { issues.push("Ajoute au moins un mur."); missing = true; }
    const res = roomWalls.map((w, i) => {
      const L = readNumber(w.length), h0 = readNumber(w.startHeight) ?? roomH, h1 = w.rampant ? readNumber(w.endHeight) : h0;
      const known = [L, h0, h1].every(v => v !== null), complete = known && L > 0 && h0 > 0 && h1 > 0;
      if (L === null) { issues.push(`Mur ${i + 1} : longueur manquante.`); missing = true; }
      else if (h0 === null) { issues.push(`Mur ${i + 1} : hauteur manquante (renseigne la hauteur sous plafond ou celle du mur).`); missing = true; }
      else if (h1 === null) { issues.push(`Mur ${i + 1} : hauteur de fin du rampant manquante.`); missing = true; }
      else if (!complete) { issues.push(`Mur ${i + 1} : longueur et hauteurs doivent être positives.`); invalid = true; }
      return { n: i + 1, L, h0, h1, complete, shape: complete ? (Math.abs(h0 - h1) < EPS ? "Rectangulaire" : "Trapézoïdal") : "Incomplet", gross: complete ? L * (h0 + h1) / 2 : null, rects: [], loose: 0, looseCount: 0, raw: 0, count: 0, deduct: null, net: null };
    });
    // Valeurs peu plausibles (faute de frappe, saisie en cm au lieu de m) : signalées, jamais corrigées d'office.
    const fm = v => String(Math.round(v * 100) / 100).replace(".", ",");
    if (roomH !== null && roomH > 0 && (roomH < PLAUSIBLE.height[0] || roomH > PLAUSIBLE.height[1])) notes.push(`Hauteur sous plafond de ${fm(roomH)} m inhabituelle : vérifie la saisie (en mètres).`);
    res.forEach((w, i) => {
      if (!w.complete) return;
      if (w.L > PLAUSIBLE.length[1]) notes.push(`Mur ${w.n} : longueur de ${fm(w.L)} m inhabituelle (saisie en cm ?).`);
      else if (w.L < PLAUSIBLE.length[0]) notes.push(`Mur ${w.n} : longueur de ${fm(w.L)} m très faible, à vérifier.`);
      const own = readNumber(roomWalls[i].startHeight) !== null || roomWalls[i].rampant;
      if (own && [w.h0, w.h1].some(h => h < PLAUSIBLE.height[0] || h > PLAUSIBLE.height[1])) notes.push(`Mur ${w.n} : hauteur inhabituelle, à vérifier (en mètres).`);
    });
    const categories = Object.fromEntries(OPENING_TYPES.map(t => [t, { count: 0, area: 0 }]));
    roomOpenings.forEach((o, i) => {
      const label = `Ouverture ${i + 1}`, width = readNumber(o.width), height = readNumber(o.height), pos = readNumber(o.offset), sill = readNumber(o.sill);
      if (width === null || height === null) { issues.push(`${label} : largeur ou hauteur manquante ; non déduite.`); missing = true; return; }
      if (width <= 0 || height <= 0 || (pos !== null && pos < 0) || (sill !== null && sill < 0)) { issues.push(`${label} : dimensions ou position invalides ; non déduite.`); invalid = true; return; }
      const wr = res[Number(o.wall) - 1];
      if (!wr) { issues.push(`${label} : mur introuvable ; non déduite.`); invalid = true; return; }
      if (!wr.complete) { issues.push(`${label} : mur ${wr.n} incomplet ; non déduite.`); missing = true; return; }
      if (width > wr.L + EPS || (pos !== null && pos + width > wr.L + EPS)) { issues.push(`${label} : dépasse la longueur du mur ${wr.n} ; non déduite.`); invalid = true; return; }
      const bottom = sill ?? 0, topAt = x => wr.h0 + (wr.h1 - wr.h0) * (x / wr.L);
      if (pos !== null) {
        if (bottom + height > Math.min(topAt(pos), topAt(pos + width)) + EPS) { issues.push(`${label} : dépasse la hauteur du mur ${wr.n} ; non déduite.`); invalid = true; return; }
      } else {
        if (bottom + height > Math.max(wr.h0, wr.h1) + EPS) { issues.push(`${label} : dépasse la hauteur du mur ${wr.n} ; non déduite.`); invalid = true; return; }
        if (bottom + height > Math.min(wr.h0, wr.h1) + EPS) notes.push(`${label} : position nécessaire pour contrôler le rampant du mur ${wr.n}.`);
      }
      if (width > PLAUSIBLE.openingWidth || height > PLAUSIBLE.openingHeight) notes.push(`${label} : dimensions de ${fm(width)} × ${fm(height)} m inhabituelles, à vérifier.`);
      if (Number(o.photo) > 0) notes.push(`${label} : mesurée sur photo (±${shown(o.photo)} % environ), à contrôler au mètre.`);
      if (o.preset) notes.push(`${label} : dimensions types ${shown(width)} × ${shown(height)} m, à vérifier sur place.`);
      const area = width * height, cat = OPENING_TYPES.includes(o.type) ? o.type : "Autre";
      wr.raw += area; wr.count++; categories[cat].count++; categories[cat].area += area;
      if (pos !== null && (sill !== null || o.type === "Porte")) wr.rects.push({ x1: pos, x2: pos + width, y1: bottom, y2: bottom + height });
      else { wr.loose += area; wr.looseCount++; }
    });
    roomWalls.forEach((w, i) => { if (Number(w.photo) > 0) notes.push(`Mur ${i + 1} : mesuré sur photo (±${shown(w.photo)} % environ), à contrôler au mètre.`); });
    let overlap = false;
    res.forEach(wr => {
      if (!wr.complete) return;
      wr.deduct = rectangleUnionArea(wr.rects) + wr.loose;
      if (wr.deduct < wr.raw - 1e-8) overlap = true;
      if (wr.looseCount && wr.count > 1) notes.push(`Mur ${wr.n} : plusieurs ouvertures ; chevauchements contrôlables seulement si leur position est saisie (Détails).`);
      if (wr.deduct > wr.gross + 1e-8) { issues.push(`Mur ${wr.n} : les ouvertures dépassent la surface du mur.`); invalid = true; wr.net = null; }
      else wr.net = wr.gross - wr.deduct;
    });
    if (overlap) notes.push("Des ouvertures se chevauchent : leur surface commune n’est déduite qu’une seule fois.");
    const done = res.filter(r => r.complete && r.net !== null), sum = k => done.reduce((s, r) => s + r[k], 0);
    const status = invalid ? "invalid" : missing ? "partial" : "complete";
    const estimated = roomWalls.some(w => Number(w.photo) > 0) || roomOpenings.some(o => Number(o.photo) > 0);
    return { walls: res, categories, issues, notes, status, estimated, gross: sum("gross"), deduct: sum("deduct"), net: sum("net") };
  }

  /** Contour au sol construit mur par mur (longueurs + rotations relatives). */
  function contour(roomWalls) {
    let x = 0, y = 0, heading = 0;
    const points = [{ x, y }];
    for (let i = 0; i < roomWalls.length; i++) {
      const l = readNumber(roomWalls[i].length), t = readNumber(roomWalls[i].turn);
      if (!(l > 0)) return { complete: false, reason: `longueur du mur ${i + 1} manquante` };
      if (t === null) return { complete: false, reason: `angle après le mur ${i + 1} manquant` };
      const r = heading * Math.PI / 180;
      x += l * Math.cos(r); y += l * Math.sin(r);
      points.push({ x, y });
      heading += t;
    }
    const perimeter = roomWalls.reduce((s, w) => s + readNumber(w.length), 0);
    return { complete: true, points, gap: Math.hypot(x, y), perimeter, turnSum: heading };
  }

  /** Surface au sol et au plafond (plafond plat uniquement). Contour non fermé => non calculable. */
  /**
   * Sol et plafond. extras (facultatif) : { manual, slopes:[{width,run,low,high}] }.
   * - manual : surface de plafond saisie (m²), remplace tout calcul ;
   * - slopes : pans inclinés ; chaque pan (largeur × projection horizontale) est remplacé par largeur × √(projection² + dénivelé²) ;
   */
  function floorAndCeiling(roomWalls, ceilingOpenings, extras = {}) {
    if (roomWalls.length < 3) return { floor: null, ceiling: null, reason: "au moins 3 murs sont nécessaires." };
    const c = contour(roomWalls);
    if (!c.complete) return { floor: null, ceiling: null, reason: c.reason + "." };
    const tolerance = Math.max(0.02, c.perimeter * 0.005);
    if (c.gap > tolerance) return { floor: null, ceiling: null, gap: c.gap, reason: `contour non fermé (écart ${c.gap.toFixed(2).replace(".", ",")} m) : vérifie les longueurs ou saisis les angles (contour non rectangulaire).` };
    const pts = c.points.slice(0, -1);
    let a2 = 0;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a2 += p.x * q.y - q.x * p.y; }
    const floor = Math.abs(a2) / 2;
    if (!(floor > 0)) return { floor: null, ceiling: null, reason: "contour sans surface." };
    const filled = row => row && Object.values(row).some(v => String(v ?? "").trim() !== "");
    const slopes = (extras.slopes || []).filter(filled);
    const noCeiling = reason => ({ floor, ceiling: null, gap: c.gap, ceilingReason: reason });
    const manualText = String(extras.manual ?? "").trim();
    if (manualText !== "") {
      const m = readNumber(extras.manual);
      if (m === null || !(m > 0)) return noCeiling("surface de plafond saisie illisible ou invalide : saisis un nombre positif en m².");
      return { floor, ceiling: m, ceilingManual: true, ceilingDeduct: 0, gap: c.gap, ceilingReason: null };
    }
    if (roomWalls.some(w => w.rampant) && !slopes.length) return noCeiling("plafond en pente (mur rampant) : saisis les pans inclinés du plafond, ou la surface de plafond, pour la calculer.");
    // Trémies et autres ouvertures de plafond (m²), facultatives : déduites du plafond, jamais du sol.
    const t = readNumber(ceilingOpenings);
    if (t === null && String(ceilingOpenings ?? "").trim() !== "") return noCeiling("surface d’ouvertures de plafond illisible : saisis un nombre en m².");
    if (t !== null && t < 0) return noCeiling("surface d’ouvertures de plafond invalide.");
    let footprint = 0, panArea = 0;
    for (let i = 0; i < slopes.length; i++) {
      const w = readNumber(slopes[i].width), r = readNumber(slopes[i].run), lo = readNumber(slopes[i].low), hi = readNumber(slopes[i].high);
      if (w === null || r === null || lo === null || hi === null) return noCeiling(`pan incliné ${i + 1} incomplet : largeur, projection, hauteurs basse et haute sont nécessaires.`);
      if (!(w > 0) || !(r > 0) || lo < 0 || hi < 0) return noCeiling(`pan incliné ${i + 1} invalide : largeur et projection positives, hauteurs positives.`);
      footprint += w * r; panArea += w * Math.hypot(r, hi - lo);
    }
    if (footprint > floor + 1e-9) return noCeiling("les pans inclinés dépassent la surface au sol de la pièce.");
    const total = floor - footprint + panArea;
    if (t !== null && t >= total) return noCeiling("les ouvertures de plafond dépassent la surface du plafond.");
    return { floor, ceiling: total - (t || 0), ceilingDeduct: t || 0, slopeExtra: panArea - footprint, slopeCount: slopes.length, gap: c.gap, ceilingReason: null };
  }

  /** Linéaires et surfaces annexes d'une pièce : périmètre, plinthes, embrasures, portes et huisseries à peindre.
   * Plinthes = périmètre − largeur des ouvertures au sol (portes, baies, appui à 0).
   * Embrasure = profondeur × (2 × hauteur + largeur) : tableaux et linteau, sans l'appui.
   * Porte à peindre = largeur × hauteur × nombre de faces ; huisserie = 2 × hauteur + largeur (linéaire). */
  function linearsAndAnnexes(roomWalls, roomOpenings) {
    const fm = v => String(Math.round(v * 100) / 100).replace(".", ",");
    const lengths = roomWalls.map(w => readNumber(w.length));
    const perimeter = lengths.length && lengths.every(l => l !== null && l > 0) ? lengths.reduce((a, b) => a + b, 0) : null;
    let floorWidth = 0, reveals = 0, leaves = 0, frames = 0, revealCount = 0, doorCount = 0, partial = false;
    const notes = [];
    roomOpenings.forEach((o, i) => {
      const w = readNumber(o.width), h = readNumber(o.height), d = readNumber(o.reveal), faces = Number(o.paintFaces) || 0;
      if (!(w > 0 && h > 0)) { if (o.type === "Porte" || o.type === "Baie" || d !== null || faces) partial = true; return; }
      if (o.type === "Porte" || o.type === "Baie" || readNumber(o.sill) === 0) floorWidth += w;
      if (d !== null) {
        if (d <= 0) notes.push(`Ouverture ${i + 1} : profondeur d’embrasure invalide, ignorée.`);
        else { reveals += d * (2 * h + w); revealCount++; if (d > 1) notes.push(`Ouverture ${i + 1} : profondeur d’embrasure de ${fm(d)} m inhabituelle (saisie en cm ?).`); }
      }
      if (o.type === "Porte" && faces > 0) { leaves += w * h * Math.min(2, faces); frames += 2 * h + w; doorCount++; }
    });
    if (partial) notes.push("Linéaires et annexes provisoires : au moins une porte, une baie ou une embrasure n’a pas ses dimensions.");
    return { perimeter, skirting: perimeter === null ? null : Math.max(0, perimeter - floorWidth), floorOpeningsWidth: floorWidth, reveals, revealCount, doorLeaves: leaves, doorFrames: frames, doorCount, partial, notes };
  }

  /** Surfaces d'une pièce, toutes parties confondues. */
  function roomSurfaces(room) {
    const h = readNumber(room.defaultHeight);
    const walls = analyseRoom(room.walls || [], room.openings || [], h);
    // Murs isolés : murs sans pièce fermée ; ni sol, ni plafond (ils ne sont pas comptés dans ces totaux du logement).
    const fc = room.isolated ? { floor: null, ceiling: null, reason: "murs isolés : pas de sol ni de plafond." } : floorAndCeiling(room.walls || [], room.ceilingOpenings, { manual: room.ceilingManual, slopes: room.ceilingSlopes });
    return { isolated: !!room.isolated, walls, floor: fc.floor, ceiling: fc.ceiling, ceilingDetail: { manual: !!fc.ceilingManual, slopeCount: fc.slopeCount || 0, slopeExtra: fc.slopeExtra ?? null, deduct: fc.ceilingDeduct || 0 }, floorReason: fc.reason || null, ceilingReason: fc.reason || fc.ceilingReason || null, annexes: linearsAndAnnexes(room.walls || [], room.openings || []) };
  }

  const PARTS = { walls: "murs", ceiling: "plafond", wallsCeiling: "murs + plafond", floor: "sol", reveals: "embrasures", doors: "portes à peindre" };
  /** Surface d'une partie d'une pièce ; null + raison si non calculable. */
  function partArea(room, part) {
    const s = roomSurfaces(room), name = `« ${room.name} »`;
    const wallsOk = s.walls.status === "complete";
    const why = { walls: `surface des murs de ${name} incomplète ou invalide.`, ceiling: `plafond de ${name} : ${s.ceilingReason}`, floor: `sol de ${name} : ${s.floorReason}` };
    if (part === "walls") return wallsOk ? { area: s.walls.net } : { area: null, missing: why.walls };
    if (part === "ceiling") return s.ceiling !== null ? { area: s.ceiling } : { area: null, missing: why.ceiling };
    if (part === "floor") return s.floor !== null ? { area: s.floor } : { area: null, missing: why.floor };
    if (part === "wallsCeiling") {
      if (!wallsOk) return { area: null, missing: why.walls };
      if (s.ceiling === null) return { area: null, missing: why.ceiling };
      return { area: s.walls.net + s.ceiling };
    }
    if (part === "reveals" || part === "doors") {
      const a = s.annexes, v = part === "reveals" ? a.reveals : a.doorLeaves, n = part === "reveals" ? a.revealCount : a.doorCount;
      if (a.partial) return { area: null, missing: `annexes de ${name} provisoires : dimensions d’ouverture manquantes.` };
      if (!n) return { area: null, missing: part === "reveals" ? `aucune profondeur d’embrasure saisie pour ${name}.` : `aucune porte à peindre dans ${name}.` };
      return { area: v };
    }
    return { area: null, missing: "partie de surface inconnue." };
  }
  /** Pièce ou groupe sans aucune saisie (aucune longueur, aucune ouverture). */
  const isEmptyRoom = room => !(room.walls || []).some(w => readNumber(w.length) !== null) && !(room.openings || []).length;
  /** Surface d'un calcul : une pièce, tout le logement, ou saisie libre. */
  function resolveArea(scope, part, rooms, manualValue) {
    if (scope === "manual") { const a = readNumber(manualValue); return a === null ? { area: null, missing: "surface manquante." } : { area: a, label: "surface saisie" }; }
    const list = scope === "home" ? rooms : rooms.filter(r => String(r.id) === String(scope));
    if (!list.length) return { area: null, missing: "pièce introuvable : choisis la surface concernée." };
    let total = 0;
    for (const room of list) {
      // Logement entier : des murs isolés n'ont ni sol ni plafond ; seuls leurs murs comptent.
      if (scope === "home" && room.isolated && (["ceiling", "floor"].includes(part) || isEmptyRoom(room))) continue;
      const r = partArea(room, scope === "home" && room.isolated && part === "wallsCeiling" ? "walls" : part);
      if (r.area === null) return r; total += r.area;
    }
    const where = scope === "home" ? `logement, ${list.length} pièce${list.length > 1 ? "s" : ""}` : `« ${list[0].name} »`;
    return { area: total, label: `${PARTS[part] || part}, ${where}` };
  }

  const priceNumber = x => { if (!x) return null; const v = readNumber(String(x).replace("€", "").replace(/HT|TTC/gi, "").trim()); return v !== null && v >= 0 ? v : null; };
  /** Formats « 1 L ; 5 L » et tarifs « 1 L | HT | TTC ; … ». */
  function parsePackages(packsText, pricesText, usePrices) {
    const sizes = String(packsText || "").split(";").map(x => x.trim()).filter(Boolean).map(label => {
      const m = label.replace(",", ".").match(/[0-9]+(?:\.[0-9]+)?/);
      return m ? { label, quantity: Number(m[0]) } : null;
    }).filter(x => x && x.quantity > 0).sort((a, b) => a.quantity - b.quantity);
    const prices = {};
    if (usePrices) String(pricesText || "").split(";").map(x => x.trim()).filter(Boolean).forEach(line => {
      const a = line.split("|").map(x => x.trim()); if (a.length < 2) return;
      prices[a[0].toLowerCase().replace(/\s/g, "")] = { ht: priceNumber(a[1]), ttc: priceNumber(a[2]) };
    });
    return sizes.map(p => { const price = prices[p.label.toLowerCase().replace(/\s/g, "")] || {}; return { ...p, ht: price.ht ?? null, ttc: price.ttc ?? null }; });
  }
  const hasPriceEntries = pricesText => String(pricesText || "").split(";").some(line => line.split("|").slice(1, 3).some(v => priceNumber(v.trim()) !== null));

  /** Combinaison de formats couvrant le besoin.
   * Tous les formats ont un prix sur une même base (HT ou TTC) : coût minimal, puis reliquat minimal.
   * Sinon : reliquat minimal, puis moins d'emballages. L'option au reliquat minimal est renvoyée si elle diffère. */
  function optimizePackages(required, packages) {
    if (!packages.length) return null;
    const scale = [1, 10, 100, 1000].find(s => packages.every(p => Math.abs(p.quantity * s - Math.round(p.quantity * s)) < 1e-9)) || 1000;
    const need = Math.ceil(required * scale - 1e-9), sizes = packages.map(p => Math.max(1, Math.round(p.quantity * scale)));
    const limit = need + Math.max(...sizes);
    if (!Number.isSafeInteger(limit) || limit > 400000) return { tooLarge: true };
    const ht = packages.every(p => p.ht !== null), ttc = packages.every(p => p.ttc !== null), compare = ht || ttc, price = p => ht ? p.ht : p.ttc;
    const cost = new Float64Array(limit + 1).fill(Infinity), count = new Int32Array(limit + 1).fill(-1), from = new Int32Array(limit + 1).fill(-1);
    cost[0] = 0; count[0] = 0;
    for (let amount = 0; amount <= limit; amount++) {
      if (count[amount] < 0) continue;
      packages.forEach((p, i) => {
        const next = amount + sizes[i]; if (next > limit) return;
        const c = cost[amount] + (compare ? price(p) : 0), k = count[amount] + 1;
        if (count[next] < 0 || (compare ? (c < cost[next] - 1e-9 || (Math.abs(c - cost[next]) <= 1e-9 && k < count[next])) : k < count[next])) { cost[next] = c; count[next] = k; from[next] = i; }
      });
    }
    const build = amount => {
      const counts = Array(packages.length).fill(0);
      for (let a = amount; a > 0; a -= sizes[from[a]]) counts[from[a]]++;
      const lines = packages.map((p, i) => ({ p, count: counts[i] })).filter(x => x.count);
      return { lines, purchased: amount / scale, surplus: Math.max(0, amount / scale - required), ht: ht ? lines.reduce((s, x) => s + x.p.ht * x.count, 0) : null, ttc: ttc ? lines.reduce((s, x) => s + x.p.ttc * x.count, 0) : null };
    };
    let minSurplus = need; while (minSurplus <= limit && count[minSurplus] < 0) minSurplus++;
    if (minSurplus > limit) return null;
    let best = minSurplus;
    if (compare) for (let a = minSurplus + 1; a <= limit; a++) { if (count[a] >= 0 && cost[a] < cost[best] - 1e-9) best = a; }
    const plan = build(best); plan.rule = compare ? "cost" : "surplus";
    if (best !== minSurplus) plan.alternative = build(minSurplus);
    return plan;
  }

  /** Consommation théorique d'un calcul. Entrée : valeurs brutes du formulaire + surface résolue.
   * Sortie : { state: "waiting"|"incomplete"|"invalid"|"ok", message, technical, required, unit, formula, reasons }. */
  function computeConsumption(g, resolved, product) {
    const bad = (state, message, technical = false) => ({ state, message, technical });
    const basis = g.basis, application = g.application, yieldValue = readNumber(g.yield), unit = g.unit === "kg" ? "kg" : "L";
    if (!product && String(g.yield ?? "").trim() === "") return bad("waiting", "Choisis un produit, ou saisis ses données techniques (rendement, unité, formats) dans « Données techniques ».");
    if (resolved.area === null) return bad("incomplete", resolved.missing);
    const area = resolved.area;
    if (area <= 0) return bad("invalid", "la surface doit être positive.");
    const support = String(g.support || "").trim(), compatible = String(g.compatible || "").split(";").map(x => x.trim()).filter(Boolean);
    if (product && !support) return bad("incomplete", "choisis le support parmi les supports compatibles.");
    if (support && compatible.length && !compatible.some(item => item.toLocaleLowerCase("fr-FR") === support.toLocaleLowerCase("fr-FR"))) return bad("invalid", "support non déclaré compatible avec ce produit.");
    if (!["coverage", "rate", "thickness", "unknown"].includes(basis)) return bad("invalid", "base de rendement invalide.", true);
    if (!["coat", "system", "thickness"].includes(application)) return bad("invalid", "type d’application invalide.", true);
    if (basis === "unknown") return bad("incomplete", "rendement / consommation non renseigné dans la fiche technique.", true);
    if (yieldValue === null) return bad("incomplete", "valeur technique (rendement ou consommation) manquante.", true);
    if (yieldValue <= 0) return bad("invalid", "la valeur technique doit être positive.", true);
    if ((basis === "thickness") !== (application === "thickness")) return bad("invalid", "la base de rendement et le type d’application ne correspondent pas.", true);
    const f = n => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), sh = v => String(v).replace(".", ",");
    let required, formula;
    if (basis === "coverage" || basis === "rate") {
      const coats = application === "coat" ? readNumber(g.coats) : 1;
      if (coats === null) return bad("incomplete", "nombre de couches manquant.");
      if (coats <= 0 || !Number.isInteger(coats)) return bad("invalid", "le nombre de couches doit être un entier positif.");
      const k = application === "coat" ? coats : 1, what = application === "coat" ? "couche(s)" : "système";
      required = basis === "coverage" ? area * k / yieldValue : area * yieldValue * k;
      formula = basis === "coverage" ? `${f(area)} m² × ${k} ${what} ÷ ${sh(yieldValue)} m²/${unit}` : `${f(area)} m² × ${sh(yieldValue)} ${unit}/m² × ${k} ${what}`;
    } else {
      const thickness = readNumber(g.thickness);
      if (thickness === null) return bad("incomplete", "épaisseur moyenne manquante.");
      if (thickness <= 0) return bad("invalid", "l’épaisseur doit être positive.");
      required = area * yieldValue * thickness;
      formula = `${f(area)} m² × ${sh(yieldValue)} ${unit}/m²/mm × ${sh(thickness)} mm`;
    }
    if (!Number.isFinite(required) || required <= 0) return bad("invalid", "résultat de consommation invalide.");
    // Coefficient de perte : option explicite par calcul, jamais implicite (vide ou 0 = aucune perte).
    const lossText = String(g.loss ?? "").trim(), lossRaw = readNumber(g.loss);
    if (lossText !== "" && lossRaw === null) return bad("invalid", "le pourcentage de perte est illisible.");
    if (lossRaw !== null && (lossRaw < 0 || lossRaw > 100)) return bad("invalid", "le pourcentage de perte doit être compris entre 0 et 100.");
    const loss = lossRaw ? lossRaw : null, baseRequired = required;
    if (loss) { required = baseRequired * (1 + loss / 100); formula += ` + ${sh(loss)} % de perte`; }
    const pricesOk = !!g.pricesVerified && !!String(g.priceSource || "").trim();
    const packages = parsePackages(g.packs, g.prices, pricesOk);
    if (packages.some(p => { const m = p.label.match(/(kg|l)\s*$/i); return !m || m[1].toLowerCase() !== unit.toLowerCase(); })) return bad("invalid", `l’unité des conditionnements ne correspond pas à l’unité technique (${unit}).`, true);
    const reasons = [];
    if (!g.verified) reasons.push("données techniques non confirmées");
    if (!String(g.source || "").trim()) reasons.push("source technique absente");
    if (!g.sourceDate) reasons.push("date de vérification absente");
    return { state: "ok", area, areaLabel: resolved.label, required, baseRequired, loss, unit, formula, reasons, reliable: !reasons.length, packages, pricesOk, hasPrices: hasPriceEntries(g.prices) };
  }

  /** Liste d'achat : regroupe les besoins d'un même produit (mêmes formats et tarifs) avant d'optimiser l'achat. */
  function shoppingList(computed) {
    const lines = new Map(), skipped = [];
    computed.forEach(({ group, result, productName }) => {
      if (!result || result.state !== "ok") { skipped.push({ group, message: result ? result.message : "non calculé" }); return; }
      const key = [group.product || "manuel:" + group.id, result.unit, group.packs, result.pricesOk ? group.prices : ""].join("|");
      if (!lines.has(key)) lines.set(key, { productName, unit: result.unit, required: 0, groups: [], reliable: true, packages: result.packages, hasPrices: result.hasPrices, pricesOk: result.pricesOk });
      const line = lines.get(key);
      line.required += result.required; line.groups.push(group); line.reliable = line.reliable && result.reliable;
    });
    const out = [...lines.values()].map(line => ({ ...line, plan: line.packages.length ? optimizePackages(line.required, line.packages) : null }));
    const priced = out.filter(l => l.plan && !l.plan.tooLarge && l.plan.ttc !== null);
    const total = { ttc: priced.reduce((s, l) => s + l.plan.ttc, 0), complete: priced.length === out.length && !skipped.length, pricedLines: priced.length, lines: out.length };
    return { lines: out, skipped, total };
  }


  /**
   * Format d'échange « scan » (app « metria-scan », schéma 1) : pièces décrites par leurs coins (m) et leurs ouvertures.
   * Convertit en état importable (pièces, murs longueur + rotation, ouvertures). Lève une Error si le fichier est inutilisable ;
   * les anomalies mineures sont renvoyées dans warnings (jamais de valeur inventée : donnée absente => null).
   */
  function scanToState(data) {
    const fail = m => { throw new Error(m); };
    if (!data || typeof data !== "object" || data.app !== "metria-scan") fail("ce fichier n’est pas un relevé scanné MÉTRIA");
    if (data.schema !== 1) fail("version de format non prise en charge (schéma " + data.schema + ")");
    if (data.units !== undefined && data.units !== "m") fail("seule l’unité « m » est prise en charge");
    if (!Array.isArray(data.rooms) || !data.rooms.length) fail("le fichier ne contient aucune pièce");
    if (data.rooms.length > 50) fail("trop de pièces (50 maximum)");
    const warnings = [], r3 = v => Math.round(v * 1000) / 1000;
    const num = v => (v === null || v === undefined || v === "") ? null : (typeof v === "number" && Number.isFinite(v) ? v : fail("une valeur numérique est invalide"));
    const rooms = data.rooms.map((raw, ri) => {
      if (!raw || typeof raw !== "object") fail("pièce " + (ri + 1) + " invalide");
      const name = String(raw.name ?? "Pièce " + (ri + 1)).slice(0, 120) || "Pièce " + (ri + 1), label = "« " + name + " »";
      if (!Array.isArray(raw.corners) || raw.corners.length < 3) fail(label + " : au moins 3 coins sont nécessaires");
      if (raw.corners.length > 100) fail(label + " : trop de coins (100 maximum)");
      let pts = raw.corners.map(c => { const x = Array.isArray(c) ? c[0] : c && c.x, y = Array.isArray(c) ? c[1] : c && c.y; if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e5 || Math.abs(y) > 1e5) fail(label + " : coordonnée de coin invalide"); return { x, y }; });
      if (pts.length > 3 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 0.001) pts = pts.slice(0, -1);
      const n = pts.length;
      let a2 = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % n]; a2 += p.x * q.y - q.x * p.y; });
      if (Math.abs(a2) < 1e-6) fail(label + " : les coins ne délimitent aucune surface");
      const cw = a2 < 0; if (cw) pts = pts.slice().reverse();
      const edge = i => { const p = pts[i], q = pts[(i + 1) % n]; return { dx: q.x - p.x, dy: q.y - p.y, L: Math.hypot(q.x - p.x, q.y - p.y) }; };
      const edges = pts.map((_, i) => edge(i));
      edges.forEach((e, i) => { if (e.L < 0.001) fail(label + " : le mur " + (i + 1) + " est de longueur nulle"); });
      const walls = edges.map((e, i) => {
        const f = edges[(i + 1) % n];
        let t = (Math.atan2(f.dy, f.dx) - Math.atan2(e.dy, e.dx)) * 180 / Math.PI;
        t = ((t + 540) % 360) - 180;
        return { length: r3(e.L), startHeight: null, endHeight: null, rampant: false, turn: Math.round(t * 100) / 100 };
      });
      const height = num(raw.height);
      if (height === null) warnings.push(label + " : hauteur sous plafond absente, à saisir.");
      else if (!(height > 0)) fail(label + " : hauteur invalide");
      const ops = Array.isArray(raw.openings) ? raw.openings : [];
      if (ops.length > 300) fail(label + " : trop d’ouvertures");
      const openings = ops.map((o, oi) => {
        if (!o || typeof o !== "object") fail(label + " : ouverture " + (oi + 1) + " invalide");
        let wall = num(o.wall), type = OPENING_TYPES.includes(o.type) ? o.type : "Autre", offset = num(o.offset);
        const width = num(o.width);
        if (!OPENING_TYPES.includes(o.type)) warnings.push(label + " : ouverture " + (oi + 1) + " de type inconnu, classée « Autre ».");
        if (wall !== null && !(Number.isInteger(wall) && wall >= 1 && wall <= n)) { warnings.push(label + " : ouverture " + (oi + 1) + " sur un mur inexistant, à rattacher."); wall = null; }
        else if (wall !== null && cw) {
          const j = wall - 1, k = (n - 2 - j + 2 * n) % n;
          wall = k + 1;
          if (offset !== null && width !== null) offset = r3(edges[k].L - offset - width);
        }
        return { wall, type, width, height: num(o.height), offset, sill: num(o.sill), preset: false, reveal: null, paintFaces: 0 };
      });
      if (cw && ops.length) warnings.push(label + " : coins en sens horaire, ordre des murs inversé (les ouvertures suivent).");
      return { id: ri + 1, name, defaultHeight: height === null ? "" : String(height), ceilingOpenings: "", freeShape: walls.some(w => Math.abs(w.turn - 90) > 0.5), walls, openings };
    });
    const title = typeof data.title === "string" && data.title.trim() ? data.title.trim().slice(0, 120) : "Relevé scanné";
    return { state: { app: "metria-web", format: 3, version: 22, reportTitle: title, rooms, activeRoom: 0, tc: null, lastExportAt: null }, warnings };
  }

  /* ---------- Mesure sur photo (estimation) ----------
   * Une photo d'un mur pris de face contient une référence plane de dimensions connues (feuille A4, porte…).
   * Les 4 coins de la référence donnent l'homographie image → plan du mur (en mètres) ; les coins du mur et
   * des ouvertures sont ensuite ramenés dans ce plan. Hypothèses : référence posée sur le mur, objectif sans
   * forte distorsion. La précision dépend du pointé : elle est estimée en perturbant les points. */
  function solveLinear(A, b) {
    const n = b.length, M = A.map((row, i) => [...row, b[i]]);
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    return M.map((row, i) => row[n] / row[i]);
  }
  /** Homographie (3 × 3, h33 = 1) envoyant 4 points src sur 4 points dst ; null si dégénérée. */
  function homography(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = solveLinear(A, b);
    if (!h || h.some(v => !Number.isFinite(v))) return null;
    return [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
  }
  function applyHomography(H, [x, y]) {
    const w = H[2][0] * x + H[2][1] * y + H[2][2];
    return [(H[0][0] * x + H[0][1] * y + H[0][2]) / w, (H[1][0] * x + H[1][1] * y + H[1][2]) / w];
  }
  /** Le quadrilatère (4 coins dans l'ordre) est-il convexe et non aplati ? */
  function convexQuad(q) {
    if (!Array.isArray(q) || q.length !== 4 || q.some(p => !Array.isArray(p) || !p.every(Number.isFinite))) return false;
    let sign = 0;
    for (let i = 0; i < 4; i++) {
      const [a, b, c] = [q[i], q[(i + 1) % 4], q[(i + 2) % 4]];
      const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(z) < 1e-9) return false;
      if (sign && Math.sign(z) !== sign) return false;
      sign = Math.sign(z);
    }
    return true;
  }
  /** Mesures exactes (sans incertitude) à partir des points d'image. Coins : haut-gauche, haut-droit, bas-droit, bas-gauche.
   * La perspective est tirée des 4 coins du mur (grand rectangle, donc robuste) ; la référence, alignée sur le mur,
   * ne fixe que l'échelle horizontale et verticale. Une petite référence seule amplifierait fortement l'erreur de pointé. */
  function photoGeometry(ref, refW, refH, wallQ, openingQs) {
    if (!(refW > 0 && refH > 0) || !convexQuad(ref) || !convexQuad(wallQ) || !openingQs.every(convexQuad)) return null;
    const H = homography(wallQ, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    if (!H) return null;
    const P = q => q.map(p => applyHomography(H, p));
    const R = P(ref), ext = Q => [((Q[1][0] - Q[0][0]) + (Q[2][0] - Q[3][0])) / 2, ((Q[3][1] - Q[0][1]) + (Q[2][1] - Q[1][1])) / 2];
    const [a, b] = ext(R);
    if (!(a > 1e-6 && b > 1e-6)) return null;
    const sx = refW / a, sy = refH / b;
    const openings = openingQs.map(q => {
      const Q = P(q), [w, h] = ext(Q);
      return { width: w * sx, height: h * sy, offset: (Q[0][0] + Q[3][0]) / 2 * sx, sill: (1 - (Q[3][1] + Q[2][1]) / 2) * sy };
    });
    if (openings.some(o => !(o.width > 0 && o.height > 0))) return null;
    return { width: sx, height: sy, openings };
  }
  /**
   * Mesure sur photo avec estimation de précision. pointError : erreur de pointé en pixels d'image.
   * Renvoie null si les points sont incohérents. uncertainty = écart relatif (90 % des tirages) en %.
   */
  function photoMeasure({ ref, refW, refH, wall, openings = [], pointError = 0 }) {
    const base = photoGeometry(ref, refW, refH, wall, openings);
    if (!base) return null;
    let seed = 12345;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 * 2 - 1; };
    const jit = q => q.map(p => [p[0] + rnd() * pointError, p[1] + rnd() * pointError]);
    const dev = { w: [], h: [], o: openings.map(() => []) };
    if (pointError > 0) for (let t = 0; t < 200; t++) {
      const g = photoGeometry(jit(ref), refW, refH, jit(wall), openings.map(jit));
      if (!g) continue;
      dev.w.push(Math.abs(g.width - base.width) / base.width);
      dev.h.push(Math.abs(g.height - base.height) / base.height);
      g.openings.forEach((o, i) => dev.o[i].push(Math.max(Math.abs(o.width - base.openings[i].width) / base.openings[i].width, Math.abs(o.height - base.openings[i].height) / base.openings[i].height)));
    }
    const p90 = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.floor(0.9 * (s.length - 1))] * 1000) / 10; };
    const wallPct = Math.max(p90(dev.w), p90(dev.h));
    return { width: base.width, height: base.height, uncertainty: wallPct, openings: base.openings.map((o, i) => ({ ...o, uncertainty: p90(dev.o[i]) })) };
  }

  /** Âge d'un relevé de prix en jours (première date AAAA-MM-JJ trouvée), null si aucune date. */
  function priceAgeDays(dateText, now = new Date()) {
    const m = String(dateText || "").match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const d = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - d) / 864e5);
  }
  const PRICE_MAX_AGE_DAYS = 180;

  return { EPS, OPENING_TYPES, PLAUSIBLE, PARTS, linearsAndAnnexes, priceAgeDays, PRICE_MAX_AGE_DAYS, readNumber, rectangleUnionArea, analyseRoom, contour, floorAndCeiling, roomSurfaces, partArea, resolveArea, priceNumber, parsePackages, optimizePackages, computeConsumption, shoppingList, scanToState, homography, applyHomography, convexQuad, photoMeasure };
});
