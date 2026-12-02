// Exécution automatisée des 27 scénarios de SCENARIOS_DE_TEST.md (Chromium, PC + émulation iPhone 13).
// Usage : node tests/e2e/scenarios.js [adresse]   (par défaut http://localhost:8000/, servir le dépôt avec « python3 -m http.server 8000 »)
// Nécessite Playwright et Chromium. Code de sortie 1 si un scénario échoue.
const {chromium,devices}=require('playwright');
const fs=require('fs');
const URL_=process.argv[2]||'http://localhost:8000/';
const DIR=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'metria-e2e-'))+'/';
const results=[];const check=(n,name,ok,detail='')=>{results.push({n,name,ok:!!ok,detail});};
(async()=>{
 const b=await chromium.launch();const errors=[];
 const ctx=await b.newContext({acceptDownloads:true,locale:'fr-FR'});const p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 const t=async sel=>((await p.textContent(sel.startsWith('#')||sel.startsWith('.')||sel.includes('[')?sel:'#'+sel))||'').replace(/\s+/g,' ').trim();
 const visible=async sel=>p.$$eval(sel,els=>els.filter(e=>e.offsetParent!==null).length);
 await p.goto(URL_+'?run='+Date.now());await p.click('#reset');
 // 1
 await p.fill('#defaultHeight','2,50');await p.fill('#rectLength','4,20');await p.fill('#rectWidth','3,60');await p.click('#applyRect');
 const fieldsPerWall=await p.$$eval('#walls .wallrow',rows=>rows.map(r=>[...r.querySelectorAll('input')].filter(i=>i.offsetParent!==null).length));
 check(1,'Pièce rectangulaire',(await t('grossArea'))==='39,00 m²'&&(await t('netBadge'))==='Complet'&&fieldsPerWall.every(n=>n===1),`brute ${await t('grossArea')}, statut ${await t('netBadge')}, champs par mur ${fieldsPerWall}`);
 // 2
 await p.fill('[data-i="0"][data-k="length"]','5');
 check(2,'Recalcul',(await t('grossArea'))==='41,00 m²',await t('grossArea'));
 // 3
 await p.fill('#defaultHeight','2,70');const g3=await t('grossArea');
 check(3,'Hauteur héritée',g3==='44,28 m²',`${g3} (attendu (5+3,6+4,2+3,6) × 2,70 = 44,28)`);
 // 4
 await p.fill('#defaultHeight','');
 const w4=await t('wallResults');
 check(4,'Donnée manquante',(await t('netArea'))==='Incomplet'&&(await t('grossArea')).includes('(partiel)')&&(w4.match(/données manquantes/g)||[]).length===4&&!/ 0,00/.test(w4),`net ${await t('netArea')}, brute ${await t('grossArea')}`);
 await p.fill('#defaultHeight','2,50');await p.fill('[data-i="0"][data-k="length"]','4,2');
 // 5
 await p.click('[data-wtoggle="2"]');await p.check('[data-i="2"][data-k="rampant"]');
 const st5a=await t('netArea');await p.fill('[data-i="2"][data-k="endHeight"]','3,5');
 const row3=await p.$eval('#wallResults tbody tr:nth-child(3)',r=>r.textContent);
 check(5,'Rampant',st5a==='Incomplet'&&row3.includes('Trapézoïdal')&&row3.includes('12,60'),`sans fin : ${st5a} ; mur 3 : ${row3.replace(/\s+/g,' ')} (attendu 4,20 × 3,00 = 12,60)`);
 await p.uncheck('[data-i="2"][data-k="rampant"]');
 // 6
 await p.selectOption('#presetWall','1');await p.click('[data-preset="1"]');
 const d6=await t('deductions'),b6=await t('netBadge'),badge6=await p.$$eval('#openings .badge',x=>x.length);
 await p.fill('[data-o="0"][data-k="width"]','0,83');const badge6b=await p.$$eval('#openings .badge',x=>x.length);
 check(6,'Dimensions types',d6==='1,69 m²'&&badge6===1&&b6==='Complet, à contrôler'&&badge6b===0,`déduit ${d6}, statut « ${b6} », badge avant/après mesure ${badge6}/${badge6b}`);
 // 7
 await p.click('#addOpening');await p.fill('[data-o="1"][data-k="width"]','0,9');
 check(7,'Ouverture incomplète',(await t('deductions')).startsWith('1,69')&&(await t('netBadge'))==='Provisoire'&&(await t('warnings')).includes('Ouverture 2 : largeur ou hauteur manquante'),`${await t('deductions')} ; ${await t('netBadge')}`);
 // 8
 await p.fill('[data-o="1"][data-k="height"]','1');await p.fill('[data-o="1"][data-k="width"]','9');
 check(8,'Ouverture invalide',(await t('netBadge'))==='Invalide'&&(await t('warnings')).includes('dépasse la longueur'),await t('netBadge'));
 await p.click('[data-oremove="1"]');
 // 9
 await p.click('#addOpening');await p.selectOption('[data-o="1"][data-k="type"]','Fenêtre');await p.selectOption('[data-o="1"][data-k="wall"]','2');await p.fill('[data-o="1"][data-k="width"]','1');await p.fill('[data-o="1"][data-k="height"]','1');
 await p.click('#addOpening');await p.selectOption('[data-o="2"][data-k="type"]','Fenêtre');await p.selectOption('[data-o="2"][data-k="wall"]','2');await p.fill('[data-o="2"][data-k="width"]','1');await p.fill('[data-o="2"][data-k="height"]','1');
 for(const i of [1,2]){await p.click(`[data-otoggle="${i}"]`);}
 await p.fill('[data-o="1"][data-k="offset"]','1');await p.fill('[data-o="1"][data-k="sill"]','1');await p.fill('[data-o="2"][data-k="offset"]','1,5');await p.fill('[data-o="2"][data-k="sill"]','1');
 const d9=await t('deductions');
 check(9,'Chevauchement',d9==='3,19 m²'&&(await t('warnings')).includes('chevauchent'),`déduit ${d9} (attendu 1,69 + 1,50 = 3,19)`);
 for(const i of [2,1])await p.click(`[data-oremove="${i}"]`);
 // 10
 const net10=await t('netArea');await p.check('#freeShape');
 const turns=await visible('[data-k="turn"]');await p.fill('[data-i="1"][data-k="turn"]','80');
 const clo=await t('closure'),net10b=await t('netArea');await p.fill('[data-i="1"][data-k="turn"]','90');await p.uncheck('#freeShape');
 check(10,'Contour non rectangulaire',turns===4&&/Écart de fermeture indicatif : [1-9]/.test(clo)&&net10===net10b,`${turns} angles ; ${clo.slice(0,60)} ; surface ${net10} → ${net10b}`);
 // 11
 await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');
 const open11=await p.$eval('#tcTech',d=>d.open),sum11=await t('tcTechSummary');
 await p.selectOption('#tcSupport',{index:1});
 const scope11=await p.inputValue('#tcAreaScope'),part11=await p.inputValue('#tcAreaPart');
 const r11a=await t('tcResult');await p.fill('[data-i="0"][data-k="length"]','5');const r11b=await t('tcResult');await p.fill('[data-i="0"][data-k="length"]','4,2');
 const visibleTc=await p.$$eval('#productCalcPanel > .grid input, #productCalcPanel > .grid select',els=>els.filter(e=>e.offsetParent!==null).length);
 check(11,'Consommation catalogue',!open11&&sum11.includes('✓ sourcé le')&&part11==='walls'&&scope11!=='manual'&&r11a.includes('Surface : 37,31 m²')&&r11b.includes('Surface : 39,31 m²'),`données techniques repliées ${!open11}, ${visibleTc} champs visibles, surface ${r11a.match(/Surface : [^)]*\)/)?.[0]} puis ${r11b.match(/Surface : [^)]*\)/)?.[0]}`);
 // 12
 await p.click('#addRoom');await p.selectOption('#roomSelect','0');await p.selectOption('#tcAreaScope','home');
 const r12=await t('tcResult');
 check(12,'Surface du logement',r12.startsWith('Calcul incomplet')&&r12.includes('« Pièce 2 »'),r12.slice(0,110));
 await p.selectOption('#tcAreaScope',{index:0});
 // 13
 await p.click('#tcAddGroup');const open13=await p.$eval('#tcTech',d=>d.open);
 await p.selectOption('#tcAreaScope','manual');await p.fill('#tcArea','40');await p.fill('#tcYield','10');await p.fill('#tcCoats','2');await p.fill('#tcPacks','1 L ; 2,5 L ; 10 L');
 const r13=await t('tcResult');
 check(13,'Consommation manuelle',open13&&r13.includes('Consommation théorique : 8,00 L')&&r13.includes('Quantités achetées : 8,00 L')&&r13.includes('Reliquat : 0,00 L')&&r13.includes('DONNÉE DE TEST'),r13.slice(0,140));
 // 14
 await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');await p.selectOption('#tcSupport',{index:1});
 await p.$eval('#tcTech',d=>d.open=true);await p.selectOption('#tcBasis','unknown');await p.$eval('#tcTech',d=>d.open=false);await p.fill('#tcCoats','3');
 const r14=await t('tcResult'),open14=await p.$eval('#tcTech',d=>d.open);
 check(14,'Erreur technique',r14.startsWith('Calcul incomplet')&&open14,`${r14.slice(0,80)} ; bloc ouvert ${open14}`);
 await p.selectOption('#tcBasis','coverage');await p.fill('#tcCoats','2');
 // 15
 await p.$eval('#tcTech',d=>d.open=true);await p.fill('#tcPacks','5 kg');const r15=await t('tcResult');
 check(15,'Unités',r15.startsWith('Non calculable')&&r15.includes('unité'),r15.slice(0,100));
 // 16
 await p.selectOption('#tcProduct','METRIA-PR-SIK-ALPHA-CLASSIC-PRIMER');await p.selectOption('#tcSupport',{index:1});await p.fill('#tcArea','100');
 const r16=await t('tcResult');
 await p.$eval('#tcTech',d=>d.open=true);await p.fill('#tcPrices','15 L | | 188,55');await p.check('#tcPricesVerified');const r16b=await t('tcResult');
 check(16,'Choix des formats',r16.includes('1 × 15 L')&&r16.includes('188,55 € TTC')&&r16.includes('3 × 1 L + 2 × 5 L')&&r16.includes('reliquat 0,50 L')&&r16.includes('53,49 € TTC de plus')&&r16b.includes('reliquat minimal (prix incomplets'),`${(r16.match(/Quantités achetées[^.]*\./)||[''])[0]} ; prix partiels → ${(r16b.match(/Combinaison retenue[^.]*/)||[''])[0]}`);
 // 17
 await p.waitForTimeout(500);const before17={net:await t('netArea'),groups:await p.$$eval('#tcGroupSelect option',o=>o.length),rooms:await p.$$eval('#roomSelect option',o=>o.length)};
 await p.reload();await p.waitForTimeout(300);const after17={net:await t('netArea'),groups:await p.$$eval('#tcGroupSelect option',o=>o.length),rooms:await p.$$eval('#roomSelect option',o=>o.length)};
 const other=await b.newContext();const o=await other.newPage();await o.goto(URL_);const otherMsg=(await o.textContent('#saveMsg')).trim();await other.close();
 const legacyCtx=await b.newContext();const lp=await legacyCtx.newPage();await lp.goto(URL_);
 await lp.evaluate(()=>localStorage.setItem('metria-lab-v04',JSON.stringify({rooms:[{name:'V15',walls:[{length:4,startHeight:2.5,endHeight:2.5,turn:90},{length:3,startHeight:2.5,endHeight:2.5,turn:90},{length:4,startHeight:2.5,endHeight:2.5,turn:90},{length:3,startHeight:2.5,endHeight:2.5,turn:90}],openings:[]}],activeRoom:0})));
 await lp.reload();const legacy=(await lp.textContent('#grossArea')).trim();await legacyCtx.close();
 check(17,'Stockage',JSON.stringify(before17)===JSON.stringify(after17)&&otherMsg.startsWith('Aucune sauvegarde')&&legacy==='35,00 m²',`avant/après ${JSON.stringify(before17)} / ${JSON.stringify(after17)} ; autre appareil : « ${otherMsg.slice(0,40)} » ; sauvegarde V15 reprise : ${legacy}`);
 // 18 (fait après 23, pour garder les données) — voir plus bas
 // 20
 await p.selectOption('#roomSelect','0');
 check(20,'Sol et plafond (rectangle)',(await t('floorArea'))==='15,12 m²'&&(await t('ceilingArea'))==='15,12 m²',`sol ${await t('floorArea')}, plafond ${await t('ceilingArea')}`);
 await p.click('[data-wtoggle="1"]');await p.check('[data-i="1"][data-k="rampant"]');await p.fill('[data-i="1"][data-k="endHeight"]','3');
 const ceil20=await t('ceilingArea'),info20=await t('floorInfo');await p.uncheck('[data-i="1"][data-k="rampant"]');
 await p.fill('[data-i="0"][data-k="length"]','4');await p.fill('[data-i="1"][data-k="length"]','3');await p.fill('[data-i="2"][data-k="length"]','4');await p.fill('[data-i="3"][data-k="length"]','2');
 const floor20=await t('floorArea'),info20b=await t('floorInfo');
 await p.fill('[data-i="0"][data-k="length"]','4,2');await p.fill('[data-i="1"][data-k="length"]','3,6');await p.fill('[data-i="2"][data-k="length"]','4,2');await p.fill('[data-i="3"][data-k="length"]','3,6');
 results.find(r=>r.n===20).ok=results.find(r=>r.n===20).ok&&ceil20==='Non calculable'&&info20.includes('plafond en pente')&&floor20==='Non calculable'&&/écart 1,00 m/.test(info20b);
 results.find(r=>r.n===20).detail+=` ; rampant → plafond ${ceil20} ; murs 4/3/4/2 → sol ${floor20} (${info20b.slice(0,70)})`;
 // 21
 await p.click('#reset');await p.fill('#rectLength','4,2');await p.fill('#rectWidth','3,6');await p.click('#applyRect');
 await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');await p.selectOption('#tcSupport',{index:1});
 await p.click('#tcAddGroup');await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');await p.selectOption('#tcSupport',{index:1});await p.selectOption('#tcAreaPart','ceiling');
 await p.click('#tcAddGroup');await p.selectOption('#tcProduct','METRIA-PR-SIK-ALPHA-CLASSIC-PRIMER');await p.selectOption('#tcSupport',{index:2});await p.selectOption('#tcAreaPart','wallsCeiling');
 const shop=await t('shoppingList');
 check(21,'Calculs multiples',/Alpha Classic Mat \(2 calculs\)13,53 L/.test(shop)&&shop.includes('(partiel)'),shop.slice(0,230));
 // 22
 const support1='Plafonds intérieurs (compatibilité exacte à confirmer par fiche technique)';
 await p.selectOption('#tcGroupSelect','0');
 const g22={product:await p.inputValue('#tcProduct'),support:await p.inputValue('#tcSupport'),part:await p.inputValue('#tcAreaPart')};
 check(22,'Changement de calcul',g22.product==='METRIA-PT-SIK-ALPHA-CLASSIC-MAT'&&g22.part==='walls'&&g22.support!=='',JSON.stringify(g22));
 // 27 : export PDF (document imprimable)
 await p.fill('#reportTitle','Essai automatique');
 await p.evaluate(()=>{window.__printed=0;window.print=()=>{window.__printed++}});
 await p.click('#exportPdf');
 const rep27=await p.evaluate(()=>({printed:window.__printed,title:document.title,h1:document.querySelector('#report h1')?.textContent,sections:[...document.querySelectorAll('#report h2')].map(h=>h.textContent),plans:document.querySelectorAll('#report .r-plan svg').length,text:document.getElementById('report').textContent}));
 await p.emulateMedia({media:'print'});const pdf=await p.pdf({format:'A4',printBackground:true});await p.emulateMedia({media:'screen'});
 const pdfPath=DIR+'export.pdf';fs.writeFileSync(pdfPath,pdf);const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;
 check(27,'Export PDF',rep27.printed===1&&rep27.h1==='Essai automatique'&&/^MÉTRIA - Essai automatique - \d{4}-\d{2}-\d{2}$/.test(rep27.title)&&['Synthèse du logement','Pièce 1','Calculs de consommation','Liste d’achat','Sources des données produits'].every(x=>rep27.sections.includes(x))&&rep27.plans===1&&rep27.text.includes('Alpha Classic Mat (2 calculs)')&&rep27.text.includes('15,12 m²')&&pages>=1&&pdf.length>20000,`titre de fichier « ${rep27.title} », sections ${rep27.sections.join(' / ')}, ${rep27.plans} plan(s), PDF ${pages} page(s), ${Math.round(pdf.length/1024)} Ko`);
 // 23
 await p.waitForTimeout(400);const ref23=await t('shoppingList');
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#exportData')]);const file=DIR+'scen-export.json';await dl.saveAs(file);
 await p.click('#reset');const afterReset=await p.$$eval('#tcGroupSelect option',o=>o.length);
 await p.setInputFiles('#importFile',file);await p.waitForTimeout(300);const imp=await t('shoppingList');
 fs.writeFileSync(DIR+'scen-bad.json','{"hello":"world"}');await p.setInputFiles('#importFile',DIR+'scen-bad.json');await p.waitForTimeout(200);
 const bad=await t('saveMsg'),kept=await t('shoppingList');
 check(23,'Export / import',afterReset===1&&imp===ref23&&bad.startsWith('Import impossible')&&kept===ref23,`fichier ${dl.suggestedFilename()} ; liste identique après import ${imp===ref23} ; fichier invalide : « ${bad.slice(0,60)} »`);
 // 24 : export PC → import iPhone
 const ip=await b.newContext({...devices['iPhone 13'],locale:'fr-FR'});const q=await ip.newPage();q.on('pageerror',e=>errors.push('iPhone: '+e.message));q.on('dialog',d=>d.accept());
 await q.goto(URL_);await q.setInputFiles('#importFile',file);await q.waitForTimeout(300);
 const qShop=((await q.textContent('#shoppingList'))||'').replace(/\s+/g,' ').trim(),qNet=((await q.textContent('#netArea'))||'').trim();
 check(24,'Transfert PC → iPhone',qShop===ref23&&qNet===(await t('netArea')),`iPhone : ${qNet}, liste identique ${qShop===ref23}`);
 // 19
 const overflow=await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 const small=await q.$$eval('input:not([type=checkbox]):not([type=file]),select',els=>els.filter(e=>e.offsetParent!==null&&parseFloat(getComputedStyle(e).fontSize)<16).length);
 await q.click('#reset');await q.tap('#rectLength');await q.fill('#rectLength','4,2');await q.fill('#rectWidth','3,6');await q.tap('#applyRect');
 const comma=((await q.textContent('#grossArea'))||'').trim();
 check(19,'Mobile',overflow&&small===0&&comma==='39,00 m²',`pas de défilement horizontal ${overflow}, champs < 16 px : ${small}, saisie « 4,2 » → ${comma}`);
 // 25 (ce qui est vérifiable sans iPhone réel)
 const meta=await q.evaluate(()=>({capable:document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content,title:document.querySelector('meta[name="apple-mobile-web-app-title"]')?.content,icon:document.querySelector('link[rel="apple-touch-icon"]')?.href,manifest:document.querySelector('link[rel="manifest"]')?.href,hint:!document.getElementById('installHint').classList.contains('hidden')}));
 const icon=await q.request.get(meta.icon),man=await (await q.request.get(meta.manifest)).json();
 check(25,'Installation iPhone (partiel)',meta.capable==='yes'&&meta.title==='MÉTRIA'&&icon.status()===200&&man.display==='standalone'&&meta.hint,`méta plein écran ${meta.capable}, titre ${meta.title}, icône HTTP ${icon.status()}, manifeste « ${man.display} », conseil affiché ${meta.hint}`);
 // 26
 await q.waitForTimeout(1500);await q.reload();await q.waitForTimeout(800);await ip.setOffline(true);await q.reload();
 await q.fill('#rectLength','5');await q.fill('#rectWidth','4');await q.tap('#applyRect');
 const off=((await q.textContent('#grossArea'))||'').trim();await ip.setOffline(false);
 check(26,'Hors ligne',off==='45,00 m²',`hors ligne : page chargée, saisie 5 × 4 → ${off}`);
 // 18
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 const r18={rooms:await p.$$eval('#roomSelect option',o=>o.length),walls:await p.$$eval('#walls [data-k="length"]',x=>x.map(i=>i.value).join('|')),groups:await p.$$eval('#tcGroupSelect option',o=>o.length),product:await p.inputValue('#tcProduct')};
 check(18,'Remise à zéro',r18.rooms===1&&r18.walls==='|||'&&r18.groups===1&&r18.product==='',JSON.stringify(r18));
 await b.close();
 results.sort((a,b)=>a.n-b.n);
 for(const r of results)console.log(`${r.ok?'OK  ':'ÉCHEC'} ${String(r.n).padStart(2)}. ${r.name} — ${r.detail}`);
 console.log(`\n${results.filter(r=>r.ok).length}/${results.length} réussis ; erreurs JavaScript : ${errors.length?errors.join(' | '):'aucune'}`);
 if(results.length!==27||results.some(r=>!r.ok)||errors.length)process.exit(1);
})().catch(e=>{console.error('ARRÊT',e.message);process.exit(1)});
