// Exécution automatisée des 53 scénarios de SCENARIOS_DE_TEST.md (Chromium, PC + émulation iPhone 13).
// Usage : [BROWSER=chromium|webkit] node tests/e2e/scenarios.js [adresse]   (par défaut http://localhost:8000/, servir le dépôt avec « python3 -m http.server 8000 »)
// Nécessite Playwright et Chromium. Code de sortie 1 si un scénario échoue.
const PW=require('playwright'),{devices}=PW;
const ENGINE=process.env.BROWSER||'chromium',engine=PW[ENGINE];
if(!engine||!engine.launch){console.error('Moteur inconnu : '+ENGINE);process.exit(1)}
const fs=require('fs');
const URL_=process.argv[2]||'http://localhost:8000/';
const DIR=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'metria-e2e-'))+'/';
const results=[];let step=0;const check=(n,name,ok,detail='')=>{results.push({n,name,ok:!!ok,detail});};
(async()=>{
 const b=await engine.launch();const errors=[];
 const ctx=await b.newContext({acceptDownloads:true,locale:'fr-FR'});const p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 const t=async sel=>((await p.textContent(sel.startsWith('#')||sel.startsWith('.')||sel.includes('[')?sel:'#'+sel))||'').replace(/\s+/g,' ').trim();
 const visible=async sel=>p.$$eval(sel,els=>els.filter(e=>e.offsetParent!==null).length);
 await p.goto(URL_+'?run='+Date.now());await p.click('#reset');
 // 1
 step=1;
 await p.fill('#defaultHeight','2,50');await p.fill('#rectLength','4,20');await p.fill('#rectWidth','3,60');await p.click('#applyRect');
 const fieldsPerWall=await p.$$eval('#walls .wallrow',rows=>rows.map(r=>[...r.querySelectorAll('input')].filter(i=>i.offsetParent!==null).length));
 check(1,'Pièce rectangulaire',(await t('grossArea'))==='39,00 m²'&&(await t('netBadge'))==='Complet'&&fieldsPerWall.every(n=>n===1),`brute ${await t('grossArea')}, statut ${await t('netBadge')}, champs par mur ${fieldsPerWall}`);
 // 2
 step=2;
 await p.fill('[data-i="0"][data-k="length"]','5');
 check(2,'Recalcul',(await t('grossArea'))==='41,00 m²',await t('grossArea'));
 // 3
 step=3;
 await p.fill('#defaultHeight','2,70');const g3=await t('grossArea');
 check(3,'Hauteur héritée',g3==='44,28 m²',`${g3} (attendu (5+3,6+4,2+3,6) × 2,70 = 44,28)`);
 // 4
 step=4;
 await p.fill('#defaultHeight','');
 const w4=await t('wallResults');
 check(4,'Donnée manquante',(await t('netArea'))==='Incomplet'&&(await t('grossArea')).includes('(partiel)')&&(w4.match(/données manquantes/g)||[]).length===4&&!/ 0,00/.test(w4),`net ${await t('netArea')}, brute ${await t('grossArea')}`);
 await p.fill('#defaultHeight','2,50');await p.fill('[data-i="0"][data-k="length"]','4,2');
 // 5
 step=5;
 await p.click('[data-wtoggle="2"]');await p.check('[data-i="2"][data-k="rampant"]');
 const st5a=await t('netArea');await p.fill('[data-i="2"][data-k="endHeight"]','3,5');
 const row3=await p.$eval('#wallResults tbody tr:nth-child(3)',r=>r.textContent);
 check(5,'Rampant',st5a==='Incomplet'&&row3.includes('Trapézoïdal')&&row3.includes('12,60'),`sans fin : ${st5a} ; mur 3 : ${row3.replace(/\s+/g,' ')} (attendu 4,20 × 3,00 = 12,60)`);
 await p.uncheck('[data-i="2"][data-k="rampant"]');
 // 6
 step=6;
 await p.selectOption('#presetWall','1');await p.click('[data-preset="1"]');
 const d6=await t('deductions'),b6=await t('netBadge'),badge6=await p.$$eval('#openings .badge',x=>x.length);
 await p.fill('[data-o="0"][data-k="width"]','0,83');const badge6b=await p.$$eval('#openings .badge',x=>x.length);
 check(6,'Dimensions types',d6==='1,69 m²'&&badge6===1&&b6==='Complet, à contrôler'&&badge6b===0,`déduit ${d6}, statut « ${b6} », badge avant/après mesure ${badge6}/${badge6b}`);
 // 7
 step=7;
 await p.click('#addOpening');await p.fill('[data-o="1"][data-k="width"]','0,9');
 check(7,'Ouverture incomplète',(await t('deductions')).startsWith('1,69')&&(await t('netBadge'))==='Provisoire'&&(await t('warnings')).includes('Ouverture 2 : largeur ou hauteur manquante'),`${await t('deductions')} ; ${await t('netBadge')}`);
 // 8
 step=8;
 await p.fill('[data-o="1"][data-k="height"]','1');await p.fill('[data-o="1"][data-k="width"]','9');
 check(8,'Ouverture invalide',(await t('netBadge'))==='Invalide'&&(await t('warnings')).includes('dépasse la longueur'),await t('netBadge'));
 await p.click('[data-oremove="1"]');
 // 9
 step=9;
 await p.click('#addOpening');await p.selectOption('[data-o="1"][data-k="type"]','Fenêtre');await p.selectOption('[data-o="1"][data-k="wall"]','2');await p.fill('[data-o="1"][data-k="width"]','1');await p.fill('[data-o="1"][data-k="height"]','1');
 await p.click('#addOpening');await p.selectOption('[data-o="2"][data-k="type"]','Fenêtre');await p.selectOption('[data-o="2"][data-k="wall"]','2');await p.fill('[data-o="2"][data-k="width"]','1');await p.fill('[data-o="2"][data-k="height"]','1');
 for(const i of [1,2]){await p.click(`[data-otoggle="${i}"]`);}
 await p.fill('[data-o="1"][data-k="offset"]','1');await p.fill('[data-o="1"][data-k="sill"]','1');await p.fill('[data-o="2"][data-k="offset"]','1,5');await p.fill('[data-o="2"][data-k="sill"]','1');
 const d9=await t('deductions');
 check(9,'Chevauchement',d9==='3,19 m²'&&(await t('warnings')).includes('chevauchent'),`déduit ${d9} (attendu 1,69 + 1,50 = 3,19)`);
 for(const i of [2,1])await p.click(`[data-oremove="${i}"]`);
 // 10
 step=10;
 const net10=await t('netArea');await p.check('#freeShape');
 const turns=await visible('[data-k="turn"]');await p.fill('[data-i="1"][data-k="turn"]','80');
 const clo=await t('closure'),net10b=await t('netArea');await p.fill('[data-i="1"][data-k="turn"]','90');await p.uncheck('#freeShape');
 check(10,'Contour non rectangulaire',turns===4&&/Écart de fermeture indicatif : [1-9]/.test(clo)&&net10===net10b,`${turns} angles ; ${clo.slice(0,60)} ; surface ${net10} → ${net10b}`);
 // 11
 step=11;
 await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');
 const open11=await p.$eval('#tcTech',d=>d.open),sum11=await t('tcTechSummary');
 await p.selectOption('#tcSupport',{index:1});
 const scope11=await p.inputValue('#tcAreaScope'),part11=await p.inputValue('#tcAreaPart');
 const r11a=await t('tcResult');await p.fill('[data-i="0"][data-k="length"]','5');const r11b=await t('tcResult');await p.fill('[data-i="0"][data-k="length"]','4,2');
 const visibleTc=await p.$$eval('#productCalcPanel > .grid input, #productCalcPanel > .grid select',els=>els.filter(e=>e.offsetParent!==null).length);
 check(11,'Consommation catalogue',visibleTc===6&&!open11&&sum11.includes('✓ sourcé le')&&part11==='walls'&&scope11!=='manual'&&r11a.includes('Surface : 37,31 m²')&&r11b.includes('Surface : 39,31 m²'),`données techniques repliées ${!open11}, ${visibleTc} champs visibles, surface ${r11a.match(/Surface : [^)]*\)/)?.[0]} puis ${r11b.match(/Surface : [^)]*\)/)?.[0]}`);
 // 12
 step=12;
 await p.click('#addRoom');await p.selectOption('#roomSelect','0');await p.selectOption('#tcAreaScope','home');
 const r12=await t('tcResult');
 check(12,'Surface du logement',r12.startsWith('Calcul incomplet')&&r12.includes('« Pièce 2 »'),r12.slice(0,110));
 await p.selectOption('#tcAreaScope',{index:0});
 // 13
 step=13;
 await p.click('#tcAddGroup');const open13=await p.$eval('#tcTech',d=>d.open);
 await p.selectOption('#tcAreaScope','manual');await p.fill('#tcArea','40');await p.fill('#tcYield','10');await p.fill('#tcCoats','2');await p.fill('#tcPacks','1 L ; 2,5 L ; 10 L');
 const r13=await t('tcResult');
 check(13,'Consommation manuelle',open13&&r13.includes('Consommation théorique : 8,00 L')&&r13.includes('Quantités achetées : 8,00 L')&&r13.includes('Reliquat : 0,00 L')&&r13.includes('DONNÉE DE TEST'),r13.slice(0,140));
 // 14
 step=14;
 await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');await p.selectOption('#tcSupport',{index:1});
 await p.$eval('#tcTech',d=>d.open=true);await p.selectOption('#tcBasis','unknown');await p.$eval('#tcTech',d=>d.open=false);await p.fill('#tcCoats','3');
 const r14=await t('tcResult'),open14=await p.$eval('#tcTech',d=>d.open);
 check(14,'Erreur technique',r14.startsWith('Calcul incomplet')&&open14,`${r14.slice(0,80)} ; bloc ouvert ${open14}`);
 await p.selectOption('#tcBasis','coverage');await p.fill('#tcCoats','2');
 // 15
 step=15;
 await p.$eval('#tcTech',d=>d.open=true);await p.fill('#tcPacks','5 kg');const r15=await t('tcResult');
 check(15,'Unités',r15.startsWith('Non calculable')&&r15.includes('unité'),r15.slice(0,100));
 // 16
 step=16;
 await p.selectOption('#tcProduct','METRIA-PR-SIK-ALPHA-CLASSIC-PRIMER');await p.selectOption('#tcSupport',{index:1});await p.fill('#tcArea','100');
 const r16=await t('tcResult');
 await p.$eval('#tcTech',d=>d.open=true);await p.fill('#tcPrices','15 L | | 188,55');await p.check('#tcPricesVerified');const r16b=await t('tcResult');
 check(16,'Choix des formats',r16.includes('1 × 15 L')&&r16.includes('188,55 € TTC')&&r16.includes('3 × 1 L + 2 × 5 L')&&r16.includes('reliquat 0,50 L')&&r16.includes('53,49 € TTC de plus')&&r16b.includes('reliquat minimal (prix incomplets'),`${(r16.match(/Quantités achetées[^.]*\./)||[''])[0]} ; prix partiels → ${(r16b.match(/Combinaison retenue[^.]*/)||[''])[0]}`);
 // 17
 step=17;
 await p.waitForTimeout(500);const before17={net:await t('netArea'),groups:await p.$$eval('#tcGroupSelect option',o=>o.length),rooms:await p.$$eval('#roomSelect option',o=>o.length)};
 await p.reload();await p.waitForTimeout(300);const after17={net:await t('netArea'),groups:await p.$$eval('#tcGroupSelect option',o=>o.length),rooms:await p.$$eval('#roomSelect option',o=>o.length)};
 const other=await b.newContext();const o=await other.newPage();await o.goto(URL_);const otherMsg=(await o.textContent('#saveMsg')).trim();await other.close();
 const legacyCtx=await b.newContext();const lp=await legacyCtx.newPage();await lp.goto(URL_);
 await lp.evaluate(()=>{localStorage.clear();localStorage.setItem('metria-lab-v04',JSON.stringify({rooms:[{name:'V15',walls:[{length:4,startHeight:2.5,endHeight:2.5,turn:90},{length:3,startHeight:2.5,endHeight:2.5,turn:90},{length:4,startHeight:2.5,endHeight:2.5,turn:90},{length:3,startHeight:2.5,endHeight:2.5,turn:90}],openings:[]}],activeRoom:0}))});
 await lp.reload();const legacy=(await lp.textContent('#grossArea')).trim();await legacyCtx.close();
 check(17,'Stockage',JSON.stringify(before17)===JSON.stringify(after17)&&otherMsg.startsWith('Aucune sauvegarde')&&legacy==='35,00 m²',`avant/après ${JSON.stringify(before17)} / ${JSON.stringify(after17)} ; autre appareil : « ${otherMsg.slice(0,40)} » ; sauvegarde V15 reprise : ${legacy}`);
 // 18 (fait après 23, pour garder les données) — voir plus bas
 step=18;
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
 step=21;
 await p.click('#reset');await p.fill('#rectLength','4,2');await p.fill('#rectWidth','3,6');await p.click('#applyRect');
 await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');await p.selectOption('#tcSupport',{index:1});
 await p.click('#tcAddGroup');await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');await p.selectOption('#tcSupport',{index:1});await p.selectOption('#tcAreaPart','ceiling');
 await p.click('#tcAddGroup');await p.selectOption('#tcProduct','METRIA-PR-SIK-ALPHA-CLASSIC-PRIMER');await p.selectOption('#tcSupport',{index:2});await p.selectOption('#tcAreaPart','wallsCeiling');
 const shop=await t('shoppingList');
 check(21,'Calculs multiples',/Alpha Classic Mat \(2 calculs\)Détail : 9,75 L \(murs, « Pièce 1 »\) \+ 3,78 L \(plafond, « Pièce 1 »\) = 13,53 L13,53 L/.test(shop)&&shop.includes('(partiel)'),shop.slice(0,230));
 // 22
 step=22;
 const support1='Plafonds intérieurs (compatibilité exacte à confirmer par fiche technique)';
 await p.selectOption('#tcGroupSelect','0');
 const g22={product:await p.inputValue('#tcProduct'),support:await p.inputValue('#tcSupport'),part:await p.inputValue('#tcAreaPart')};
 check(22,'Changement de calcul',g22.product==='METRIA-PT-SIK-ALPHA-CLASSIC-MAT'&&g22.part==='walls'&&g22.support!=='',JSON.stringify(g22));
 // 27 : export PDF (fichier généré sur l'appareil)
 step=27;
 await p.fill('#reportTitle','Essai automatique');
 const [dl27]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.click('#exportPdf')]);
 const pdfPath=DIR+'export.pdf';await dl27.saveAs(pdfPath);const pdf=fs.readFileSync(pdfPath);
 const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g)||[]).length;
 const msg27=await t('pdfMsg'),reportCleared=await p.$eval('#report',r=>r.childElementCount===0);
 check(27,'Export PDF',pdf.slice(0,5).toString()==='%PDF-'&&pages>=1&&pdf.length>3000&&/^METRIA - Essai automatique - \d{4}-\d{2}-\d{2}\.pdf$/.test(dl27.suggestedFilename().replace(/_/g,' '))&&msg27.startsWith('PDF téléchargé')&&reportCleared,`fichier « ${dl27.suggestedFilename()} », ${pages} page(s), ${Math.round(pdf.length/1024)} Ko ; message « ${msg27.slice(0,40)} »`);
 // 23
 step=23;
 await p.waitForTimeout(400);const ref23=await t('shoppingList');
 const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#exportData')]);const file=DIR+'scen-export.json';await dl.saveAs(file);
 await p.click('#reset');const afterReset=await p.$$eval('#tcGroupSelect option',o=>o.length);
 await p.setInputFiles('#importFile',file);await p.waitForTimeout(300);const imp=await t('shoppingList');
 fs.writeFileSync(DIR+'scen-bad.json','{"hello":"world"}');await p.setInputFiles('#importFile',DIR+'scen-bad.json');await p.waitForTimeout(200);
 const bad=await t('saveMsg'),kept=await t('shoppingList');
 check(23,'Export / import',afterReset===1&&imp===ref23&&bad.startsWith('Import impossible')&&kept===ref23,`fichier ${dl.suggestedFilename()} ; liste identique après import ${imp===ref23} ; fichier invalide : « ${bad.slice(0,60)} »`);
 // 24 : export PC → import iPhone
 step=24;
 const ip=await b.newContext({...devices['iPhone 13'],locale:'fr-FR'});const q=await ip.newPage();q.on('pageerror',e=>errors.push('iPhone: '+e.message));q.on('dialog',d=>d.accept());
 await q.goto(URL_);await q.setInputFiles('#importFile',file);await q.waitForTimeout(300);
 const qShop=((await q.textContent('#shoppingList'))||'').replace(/\s+/g,' ').trim(),qNet=((await q.textContent('#netArea'))||'').trim();
 check(24,'Transfert PC → iPhone',qShop===ref23&&qNet===(await t('netArea')),`iPhone : ${qNet}, liste identique ${qShop===ref23}`);
 // 19
 step=19;
 const overflow=await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 const dims=await q.evaluate(()=>`scrollWidth ${document.documentElement.scrollWidth}, innerWidth ${innerWidth} ; contenus qui débordent : `+[...document.querySelectorAll('body *')].filter(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&getComputedStyle(e).overflowX==='visible').map(e=>`${e.tagName.toLowerCase()}${e.id?'#'+e.id:''}${typeof e.className==='string'&&e.className?'.'+e.className.split(' ').join('.'):''} ${e.clientWidth}→${e.scrollWidth} « ${(e.textContent||'').trim().slice(0,40)} »`).slice(-6).join(' | '));
 const wide=overflow?[]:await q.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+0.5).map(e=>{const r=e.getBoundingClientRect();return `${e.tagName.toLowerCase()}${e.id?'#'+e.id:''}${e.className&&typeof e.className==='string'?'.'+e.className.split(' ').join('.'):''} (${Math.round(r.right)} px)`}).slice(0,8));
 const small=await q.$$eval('input:not([type=checkbox]):not([type=file]),select',els=>els.filter(e=>e.offsetParent!==null&&parseFloat(getComputedStyle(e).fontSize)<16).length);
 await q.click('#reset');await q.tap('#rectLength');await q.fill('#rectLength','4,2');await q.fill('#rectWidth','3,6');await q.tap('#applyRect');
 const comma=((await q.textContent('#grossArea'))||'').trim();
  check(19,'Mobile',overflow&&small===0&&comma==='39,00 m²',`pas de défilement horizontal ${overflow}${overflow?'':' ('+dims+')'}${wide.length?' — dépassent : '+wide.join(', '):''}, champs < 16 px : ${small}, saisie « 4,2 » → ${comma}`);
 // 25 (ce qui est vérifiable sans iPhone réel)
 step=25;
 const meta=await q.evaluate(()=>({capable:document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.content,title:document.querySelector('meta[name="apple-mobile-web-app-title"]')?.content,icon:document.querySelector('link[rel="apple-touch-icon"]')?.href,manifest:document.querySelector('link[rel="manifest"]')?.href,hint:!document.getElementById('installHint').classList.contains('hidden')}));
 const icon=await q.request.get(meta.icon),man=await (await q.request.get(meta.manifest)).json();
 check(25,'Installation iPhone (partiel)',meta.capable==='yes'&&meta.title==='MÉTRIA'&&icon.status()===200&&man.display==='standalone'&&meta.hint,`méta plein écran ${meta.capable}, titre ${meta.title}, icône HTTP ${icon.status()}, manifeste « ${man.display} », conseil affiché ${meta.hint}`);
 // 26
 step=26;
 await q.waitForTimeout(1500);await q.reload();await q.waitForTimeout(800);
 if(ENGINE==='webkit'){
  // Le WebKit de Playwright ne sait pas recharger une page hors ligne : on vérifie que le service worker est actif et que la page est en cache (mode avion validé sur iPhone réel).
  const sw=await q.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();const keys=await caches.keys();let cached=false;for(const k of keys){const c=await caches.open(k);if(await c.match('index.html')||await c.match('./'))cached=true}return {active:!!(r&&r.active),cached,controlled:!!navigator.serviceWorker.controller}});
  check(26,'Hors ligne (vérification partielle sous WebKit)',sw.active&&sw.cached,`service worker actif ${sw.active}, page en cache ${sw.cached}, page contrôlée ${sw.controlled} ; coupure réseau non simulable sous WebKit (mode avion validé sur iPhone réel)`);
 }else{
  await ip.setOffline(true);await q.reload();
  await q.fill('#rectLength','5');await q.fill('#rectWidth','4');await q.tap('#applyRect');
  const off=((await q.textContent('#grossArea'))||'').trim();await ip.setOffline(false);
  check(26,'Hors ligne',off==='45,00 m²',`hors ligne : page chargée, saisie 5 × 4 → ${off}`);
 }
 // 28 : valeurs inhabituelles
 step=28;
 await p.click('#reset');await p.fill('#rectLength','420');await p.fill('#rectWidth','360');await p.click('#applyRect');
 const w28=await t('warnings'),b28=await t('netBadge');
 await p.fill('#rectLength','4,2');await p.fill('#rectWidth','3,6');await p.click('#applyRect');const w28b=await t('warnings');
 check(28,'Valeurs inhabituelles',w28.includes('Mur 1 : longueur de 420 m inhabituelle (saisie en cm ?)')&&b28==='Complet, à contrôler'&&!w28b.includes('inhabituelle'),`420 × 360 → « ${w28.slice(0,70)} » (${b28}) ; 4,20 × 3,60 → pas d’alerte`);
 // 29 : dupliquer une pièce
 step=29;
 await p.fill('#roomName','Chambre');await p.click('[data-preset="1"]');await p.click('#duplicateRoom');
 const r29={rooms:await p.$$eval('#roomSelect option',o=>o.map(x=>x.textContent)),net:await t('netArea'),openings:await p.$$eval('#openings .openingrow',x=>x.length)};
 check(29,'Dupliquer une pièce',JSON.stringify(r29.rooms)==='["Chambre","Chambre (copie)"]'&&r29.net==='37,31 m²'&&r29.openings===1,JSON.stringify(r29));
 // 30 : plusieurs relevés
 step=30;
 await p.fill('#reportTitle','Chantier A');await p.waitForTimeout(400);
 await p.click('#newProject');await p.fill('#reportTitle','Chantier B');await p.fill('#rectLength','3');await p.fill('#rectWidth','3');await p.click('#applyRect');await p.waitForTimeout(400);
 const names30=await p.$$eval('#projectSelect option',o=>o.map(x=>x.textContent));
 const idA=await p.$eval('#projectSelect',s=>[...s.options].find(o=>o.textContent==='Chantier A').value);
 await p.selectOption('#projectSelect',idA);const a30={title:await p.inputValue('#reportTitle'),rooms:await p.$$eval('#roomSelect option',o=>o.length),net:await t('netArea')};
 const idB=await p.$eval('#projectSelect',s=>[...s.options].find(o=>o.textContent==='Chantier B').value);
 await p.selectOption('#projectSelect',idB);const b30=await t('grossArea');
 await p.click('#duplicateProject');const dup30=await p.$$eval('#projectSelect option',o=>o.map(x=>x.textContent));
 await p.click('#deleteProject');const del30=await p.$$eval('#projectSelect option',o=>o.map(x=>x.textContent));
 await p.waitForTimeout(400);await p.reload();await p.waitForTimeout(300);const after30={title:await p.inputValue('#reportTitle'),count:await p.$$eval('#projectSelect option',o=>o.length)};
 check(30,'Plusieurs relevés',names30.includes('Chantier A')&&names30.includes('Chantier B')&&a30.title==='Chantier A'&&a30.rooms===2&&a30.net==='37,31 m²'&&b30==='30,00 m²'&&dup30.includes('Chantier B (copie)')&&!del30.includes('Chantier B (copie)')&&after30.count===del30.length,`relevés ${names30.join(', ')} ; A rouvert : ${a30.rooms} pièces, ${a30.net} ; B : ${b30} ; après duplication ${dup30.length}, après suppression ${del30.length} ; après actualisation « ${after30.title} », ${after30.count} relevé(s)`);
 // 31 : rappel de sauvegarde
 step=31;
 const s31a=await t('backupStatus'),c31a=await p.$eval('#backupStatus',e=>e.className);
 const [dl31]=await Promise.all([p.waitForEvent('download'),p.click('#exportData')]);
 const s31b=await t('backupStatus'),c31b=await p.$eval('#backupStatus',e=>e.className);
 check(31,'Rappel de sauvegarde',s31a.includes('jamais été exporté')&&c31a==='notice'&&s31b.includes('aujourd’hui')&&c31b==='muted'&&/^metria-chantier-a-\d{4}-\d{2}-\d{2}\.json$/.test(dl31.suggestedFilename()),`avant : « ${s31a.slice(0,45)} » (${c31a}) ; après export « ${dl31.suggestedFilename()} » : « ${s31b.slice(0,60)} » (${c31b})`);
 // 32 : linéaires et embrasures
 step=32;
 await p.click('#reset');await p.fill('#rectLength','4,2');await p.fill('#rectWidth','3,6');await p.click('#applyRect');
 await p.selectOption('#presetWall','1');await p.click('[data-preset="1"]');
 await p.selectOption('#presetWall','2');await p.click('[data-preset="4"]');
 const per32=await t('perimeter'),sk32=await t('skirting');
 await p.click('[data-otoggle="1"]');await p.fill('[data-o="1"][data-k="reveal"]','0,2');
 const rv32=await t('reveals');
 check(32,'Linéaires et embrasures',per32==='15,60 m'&&sk32==='14,77 m'&&rv32==='0,78 m²',`périmètre ${per32}, plinthes ${sk32} (15,60 − porte 0,83), embrasure fenêtre 1,20 × 1,35 sur 0,20 m → ${rv32} (0,2 × (2 × 1,35 + 1,20) = 0,78)`);
 // 33 : portes à peindre
 step=33;
 await p.click('[data-otoggle="0"]');await p.selectOption('[data-o="0"][data-k="paintFaces"]','2');
 const dl33=await t('doorLeaves'),df33=await t('doorFrames');
 await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');await p.selectOption('#tcSupport',{index:1});await p.selectOption('#tcAreaPart','doors');
 const r33=await t('tcResult');
 check(33,'Portes à peindre',dl33==='3,39 m²'&&df33==='4,91 m'&&r33.includes('Surface : 3,39 m² (portes à peindre'),`vantaux ${dl33} (0,83 × 2,04 × 2), huisseries ${df33} (2 × 2,04 + 0,83) ; calcul « ${(r33.match(/Surface : [^)]*\)/)||[''])[0]} »`);
 // 34 : annuler une suppression
 step=34;
 await p.click('#reset');await p.fill('#rectLength','4');await p.fill('#rectWidth','3');await p.click('#applyRect');
 await p.click('#addRoom');await p.fill('#roomName','Chambre');await p.fill('#rectLength','3');await p.fill('#rectWidth','3');await p.click('#applyRect');
 await p.click('#deleteRoom');const toast34=await t('toastMsg'),rooms34=await p.$$eval('#roomSelect option',o=>o.length);
 await p.click('#toastUndo');const back34=await p.$$eval('#roomSelect option',o=>o.map(x=>x.textContent));
 await p.click('[data-remove="0"]');const walls34=await p.$$eval('#walls .wallrow',x=>x.length);await p.click('#toastUndo');const wallsBack34=await p.$$eval('#walls .wallrow',x=>x.length);
 check(34,'Annuler une suppression',toast34==='Pièce « Chambre » supprimée.'&&rooms34===1&&back34.includes('Chambre')&&walls34===3&&wallsBack34===4,`« ${toast34} » → ${rooms34} pièce ; après Annuler : ${back34.join(', ')} ; mur supprimé ${walls34} → rétabli ${wallsBack34}`);
 // 35 : ouvertures de plafond
 step=35;
 await p.fill('#ceilingOpenings','1,5');const c35=await t('ceilingArea'),f35=await t('floorArea'),i35=await t('floorInfo');
 await p.fill('#ceilingOpenings','20');const c35b=await t('ceilingArea');await p.fill('#ceilingOpenings','abc');const c35c=await t('ceilingArea'),i35c=await t('floorInfo');await p.fill('#ceilingOpenings','');
 check(35,'Ouvertures de plafond',f35==='9,00 m²'&&c35==='7,50 m²'&&i35.includes('1,50 m² d’ouvertures de plafond déduits')&&c35b==='Non calculable'&&c35c==='Non calculable'&&i35c.includes('illisible'),`sol ${f35}, plafond ${c35} avec 1,5 m² de trémie ; 20 m² → ${c35b} ; « abc » → ${c35c}`);
 // 36 : import d'un relevé scanné
 step=36;
 await p.click('#reset');await p.setInputFiles('#importFile','docs/exemple-releve-scan.json');await p.waitForTimeout(400);
 const m36=await t('saveMsg'),n36=await p.$$eval('#roomSelect option',o=>o.map(x=>x.textContent));
 const net36=await t('netArea'),fl36=await t('floorArea');
 fs.writeFileSync(DIR+'scen-scan-bad.json','{"app":"metria-scan","schema":1,"rooms":[{"name":"X","corners":[[0,0],[1,0]]}]}');await p.setInputFiles('#importFile',DIR+'scen-scan-bad.json');await p.waitForTimeout(300);
 const bad36=await t('saveMsg'),still36=await p.$$eval('#roomSelect option',o=>o.length);
 check(36,'Import scan',m36.includes('Exemple de relevé scanné')&&m36.includes('hauteur sous plafond absente')&&n36.length===2&&net36==='41,93 m²'&&fl36==='20,00 m²'&&bad36.startsWith('Import impossible')&&still36===2,`pièces ${n36.join(', ')} ; salon net ${net36}, sol ${fl36} ; refus : « ${bad36.slice(0,60)} »`);
 // 37 : coefficient de perte optionnel
 step=37;
 await p.click('#reset');await p.fill('#rectLength','4');await p.fill('#rectWidth','3');await p.click('#applyRect');
 await p.selectOption('#tcProduct','METRIA-PT-SIK-ALPHA-CLASSIC-MAT');await p.selectOption('#tcSupport',{index:1});
 const q37=x=>{const m=x.match(/Consommation théorique : ([\d\s\u202f\u00a0,]+) /);return m?parseFloat(m[1].replace(/[\s\u202f\u00a0]/g,'').replace(',','.')):null};
 const a37=await t('tcResult');await p.fill('#tcLoss','10');const b37=await t('tcResult');await p.fill('#tcLoss','abc');const c37=await t('tcResult');await p.fill('#tcLoss','');const d37=await t('tcResult');
 check(37,'Coefficient de perte',a37.includes('Aucun coefficient de perte ajouté')&&q37(a37)>0&&Math.abs(q37(b37)-q37(a37)*1.1)<0.011&&b37.includes('+ 10 % de perte')&&b37.includes('Perte de 10,00 %')&&c37.includes('illisible')&&q37(d37)===q37(a37),`sans perte ${q37(a37)} → 10 % ${q37(b37)} ; « abc » : ${c37.slice(0,60)} ; retour ${q37(d37)}`);
 // 38 : plafond en pente, surface saisie
 step=38;
 await p.click('#reset');await p.fill('#rectLength','5');await p.fill('#rectWidth','4');await p.click('#applyRect');
 await p.click('#ceilingExtra summary');await p.click('#addSlope');
 const sl=await p.$$('#ceilingSlopes .ceilrow input');for(const [i,v] of ['5','2','1','3'].entries())await sl[i].fill(v);
 const c38a=await t('ceilingArea'),i38a=await t('floorInfo');
 await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);
 const c38c=await t('ceilingArea'),open38=await p.$eval('#ceilingExtra',d=>d.open);
 await p.fill('#ceilingManual','18');const c38d=await t('ceilingArea');await p.fill('#ceilingManual','abc');const c38e=await t('ceilingArea');await p.fill('#ceilingManual','');
 await p.click('#ceilingSlopes .ceilrow .smallbtn');const c38f=await t('ceilingArea');
 check(38,'Plafond en pente',c38a==='24,14 m²'&&i38a.includes('pente')&&c38c==='24,14 m²'&&open38&&c38d==='18,00 m²'&&c38e==='Non calculable'&&c38f==='20,00 m²',`pan ${c38a} ; après rechargement ${c38c} ; saisie 18 → ${c38d} ; « abc » → ${c38e} ; pan retiré → ${c38f}`);
 // 39 : annulation multi-niveaux conservée après rechargement
 step=39;
 await p.click('#reset');await p.fill('#rectLength','4');await p.fill('#rectWidth','3');await p.click('#applyRect');
 await p.click('#addRoom');await p.fill('#roomName','Chambre');await p.fill('#rectLength','3');await p.fill('#rectWidth','3');await p.click('#applyRect');
 await p.click('#addRoom');await p.fill('#roomName','Cuisine');await p.fill('#rectLength','2');await p.fill('#rectWidth','2');await p.click('#applyRect');
 const none39=await p.$eval('#undoLast',b=>b.classList.contains('hidden'));
 await p.click('#deleteRoom');await p.click('#deleteRoom');const left39=await p.$$eval('#roomSelect option',o=>o.length);
 await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);
 const lbl39=await t('undoLast');
 await p.click('#undoLast');const mid39=await p.$$eval('#roomSelect option',o=>o.map(x=>x.textContent));
 await p.click('#undoLast');const back39=await p.$$eval('#roomSelect option',o=>o.map(x=>x.textContent)),hid39=await p.$eval('#undoLast',b=>b.classList.contains('hidden'));
 check(39,'Annulation multi-niveaux',none39&&left39===1&&lbl39.includes('2 annulations possibles')&&lbl39.includes('Chambre')&&mid39.length===2&&mid39.includes('Chambre')&&back39.length===3&&back39.includes('Cuisine')&&hid39,`avant ${none39?'rien':'?'} ; après 2 suppressions ${left39} pièce ; après rechargement « ${lbl39} » ; 1re annulation ${mid39.join(', ')} ; 2e ${back39.join(', ')} ; bouton masqué ${hid39}`);
 // 40 : nouveaux produits de la bibliothèque (plafond, cuisine et bains, laque, colle toile de verre)
 step=40;
 await p.click('#reset');await p.fill('#rectLength','4');await p.fill('#rectWidth','3');await p.click('#applyRect');await p.fill('#defaultHeight','2,5');
 const ids40=['METRIA-PT-SIK-ALPHACRYL-PURE-PLAFOND','METRIA-PT-TOL-CUISINE-BAINS-SATIN','METRIA-PT-TOL-LAQUE-SATIN','METRIA-CO-PRB-FIXOMUR-TDV','METRIA-CO-BOSTIK-FIBRE-VERRE-PREMIUM'],out40=[];
 for(const id of ids40){await p.selectOption('#tcProduct',id);await p.selectOption('#tcSupport',{index:1});const r=await t('tcResult'),m=r.match(/Surface : ([\d,]+) m²[\s\S]*?Consommation théorique : ([\d,]+) (L|kg)/);out40.push({id,ok:!!m&&r.includes('Données techniques confirmées')&&!r.startsWith('Calcul incomplet'),area:m?.[1],qty:m?.[2],unit:m?.[3]})}
 const near40=(a,b)=>Math.abs(parseFloat(a.replace(',','.'))-b)<0.011;
 const k=out40.map(o=>o.ok?`${o.qty} ${o.unit}`:'ÉCHEC').join(' ; ');
 check(40,'Nouveaux produits',out40.every(o=>o.ok)&&out40[3].unit==='kg'&&out40[4].unit==='kg'&&near40(out40[3].qty,parseFloat(out40[3].area.replace(',','.'))*0.25)&&out40[0].unit==='L'&&near40(out40[0].qty,parseFloat(out40[0].area.replace(',','.'))*2/8),k+' (surface '+out40[0].area+' m²)');
 // 41 : détail des pans dans le PDF
 step=41;
 await p.click('#reset');await p.fill('#rectLength','5');await p.fill('#rectWidth','4');await p.click('#applyRect');await p.fill('#defaultHeight','2,5');
 await p.click('#ceilingExtra summary');await p.click('#addSlope');
 const sl41=await p.$$('#ceilingSlopes .ceilrow input');for(const [i,v] of ['5','2','1','3'].entries())await sl41[i].fill(v);
 await p.fill('#ceilingOpenings','1');
 const [dl41]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.click('#exportPdf')]);
 const f41=DIR+'export41.pdf';await dl41.saveAs(f41);const raw41=fs.readFileSync(f41).toString('latin1');
 const zl=require('zlib');let pdf41=raw41;for(const m of raw41.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)){try{pdf41+='\n'+zl.inflateSync(Buffer.from(m[1],'latin1')).toString('latin1')}catch{}}
 check(41,'Détail des pans dans le PDF',raw41.startsWith('%PDF-')&&pdf41.includes('Surface inclin')&&pdf41.includes('de pente \\(1 pan')&&pdf41.includes('4,14 m')&&pdf41.includes('1,00 m'),`PDF ${pdf41.length} octets ; tableau des pans ${pdf41.includes('Surface inclin')} ; ligne de détail ${pdf41.includes('de pente \\(1 pan')}`);
 // 42 : design Laboratoire V16, bandeau visible
 step=42;
 await p.evaluate(()=>window.scrollTo(0,0));
 const d42=await p.evaluate(async()=>{await document.fonts.ready;const h=document.querySelector('header'),b=document.querySelector('.brand').getBoundingClientRect(),hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2),tab=getComputedStyle(document.querySelector('.tab.active'));return {headerTop:h.getBoundingClientRect().top,brandVisible:b.top>=0&&b.height>0&&!!hit&&h.contains(hit),bg:getComputedStyle(document.body).backgroundColor,font:document.fonts.check('16px Archivo'),underline:tab.borderBottomWidth+' '+tab.borderBottomColor,aside:getComputedStyle(document.querySelector('aside')).backgroundColor,selPad:[...document.querySelectorAll('.presets select,.openingrow select,#roomSelect')].map(x=>parseFloat(getComputedStyle(x).paddingRight)),headerBg:getComputedStyle(h).backgroundColor,brandColor:getComputedStyle(document.querySelector('.brand')).color}});
 check(42,'Design Laboratoire V16',d42.headerTop===0&&d42.brandVisible&&d42.bg==='rgb(255, 255, 255)'&&d42.font&&d42.underline==='2px rgb(94, 68, 160)'&&d42.aside==='rgb(238, 240, 243)'&&d42.selPad.length>0&&d42.selPad.every(v=>v>=28)&&d42.headerBg==='rgb(48, 34, 63)'&&d42.brandColor==='rgb(255, 255, 255)',`bandeau en haut ${d42.headerTop}, nom visible ${d42.brandVisible}, fond ${d42.bg}, police Archivo chargée ${d42.font}, onglet actif ${d42.underline}, feuille de résultats ${d42.aside}, marge droite des listes ${d42.selPad.join('/')} px, bandeau ${d42.headerBg}, nom ${d42.brandColor}`);
 // 43 : envoyer ce relevé (partage) et rappel de sauvegarde
 step=43;
 await p.click('#reset');await p.fill('#rectLength','4');await p.fill('#rectWidth','3');await p.click('#applyRect');await p.fill('#reportTitle','Chantier Essai');await p.waitForTimeout(600);
 const banner0=await p.$eval('#backupBanner',b=>b.classList.contains('hidden'));
 // partage annulé : rien n'est marqué comme sauvegardé
 await p.evaluate(()=>{navigator.canShare=()=>true;navigator.share=async()=>{throw new DOMException('annulé','AbortError')}});
 await p.click('#sendData');await p.waitForTimeout(150);
 const cancelled43=await t('saveMsg'),statusAfterCancel=await t('backupStatus');
 // partage réussi : le fichier reçu est un relevé complet
 await p.evaluate(()=>{navigator.share=async d=>{const f=d.files[0];window.__shared={name:f.name,type:f.type,text:await f.text()}}});
 await p.click('#sendData');await p.waitForTimeout(250);
 const shared=await p.evaluate(()=>window.__shared),sentMsg=await t('saveMsg'),statusSent=await t('backupStatus');
 let json43=null;try{json43=JSON.parse(shared.text)}catch{}
 // sans partage disponible : téléchargement du fichier
 await p.evaluate(()=>{delete navigator.canShare;navigator.share=undefined});
 const [dl43]=await Promise.all([p.waitForEvent('download'),p.click('#sendData')]);
 const fallbackMsg=await t('saveMsg');
 // rappel : relevé créé il y a 3 jours et jamais sauvegardé
 await p.click('#reset');await p.fill('#rectLength','4');await p.fill('#rectWidth','3');await p.click('#applyRect');await p.waitForTimeout(600);
 await p.evaluate(()=>{const k='metria-releves-v1',x=JSON.parse(localStorage.getItem(k)),e=x.list.find(i=>i.id===x.current);e.createdAt=new Date(Date.now()-3*864e5).toISOString();localStorage.setItem(k,JSON.stringify(x))});
 await p.reload();await p.waitForTimeout(500);
 const banner1=await p.$eval('#backupBanner',b=>!b.classList.contains('hidden')),bannerText=await t('backupBannerText');
 await p.click('#bannerLater');const bannerLater=await p.$eval('#backupBanner',b=>b.classList.contains('hidden'));
 await p.reload();await p.waitForTimeout(500);const bannerStays=await p.$eval('#backupBanner',b=>b.classList.contains('hidden'));
 check(43,'Envoyer ce relevé et rappel',banner0&&cancelled43.startsWith('Envoi annulé')&&statusAfterCancel.includes('jamais')&&shared&&shared.type==='application/json'&&/^metria-chantier-essai-\d{4}-\d{2}-\d{2}\.json$/.test(shared.name)&&json43&&json43.app==='metria-web'&&json43.rooms.length>=1&&sentMsg.startsWith('Relevé envoyé')&&statusSent.includes('aujourd’hui')&&/^metria-chantier-essai-/.test(dl43.suggestedFilename())&&fallbackMsg.includes('partage n’est pas disponible')&&banner1&&bannerText.includes('jamais')&&bannerLater&&bannerStays,`rappel absent sur relevé neuf ${banner0} ; annulé « ${cancelled43.slice(0,20)} » ; partagé ${shared&&shared.name} ; sans partage ${dl43.suggestedFilename()} ; rappel après 3 jours ${banner1}, reporté ${bannerLater}, reste masqué ${bannerStays}`);
 // 44 : liste des produits groupée par prix connu / non connu
 step=44;
 const g44=await p.$$eval('#tcProduct optgroup',gs=>gs.map(g=>({label:g.label,ids:[...g.querySelectorAll('option')].map(o=>o.value),texts:[...g.querySelectorAll('option')].map(o=>o.textContent)})));
 const pc44=await p.evaluate(()=>Object.fromEntries(tcCatalog.map(x=>[x.id,Object.keys(tcPriceCatalog[x.id]?.prices||{}).length])));
 const k44=g44.find(g=>g.label==='Prix connu'),u44=g44.find(g=>g.label==='Prix non connu');
 const ok44=g44.length===2&&k44&&u44&&k44.ids.every(i=>pc44[i]>0)&&u44.ids.every(i=>!pc44[i])&&k44.ids.length+u44.ids.length===Object.keys(pc44).length&&k44.ids.includes('METRIA-EN-TOUPRET-GF2')&&k44.texts.some(t=>t.includes('Cachet Bleu')&&t.includes('prix partiels'))&&!k44.texts.find(t=>t.startsWith('GF2')).includes('partiels');
 await p.selectOption('#tcProduct',u44.ids[0]);const v44=await p.inputValue('#tcProduct');await p.selectOption('#tcProduct','');
 check(44,'Produits groupés par prix',ok44&&v44===u44.ids[0],`groupes ${g44.map(g=>g.label+' ('+g.ids.length+')').join(', ')} ; sélection d’un produit sans prix ${v44===u44.ids[0]}`);
 // 45 : onglet « Murs isolés » indépendant de « Saisie des mesures »
 step=45;
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 const rooms45=await p.$$eval('#roomSelect option',o=>o.map(x=>x.textContent).join('|'));
 await p.click('[data-tab="isolated"]');await p.waitForTimeout(150);
 const first45={opts:await p.$$eval('#roomSelect option',o=>o.map(x=>x.textContent).join('|')),label:await t('roomSelectLabel'),walls:await p.$$eval('#walls [data-k="length"]',x=>x.length)};
 await p.fill('#roomName','Mur bordeaux');await p.fill('#defaultHeight','2,5');
 await p.fill('#walls [data-k="length"]','3');await p.click('#addWall');const ls45=await p.$$('#walls [data-k="length"]');await ls45[1].fill('2');await p.waitForTimeout(200);
 const v45={net:await t('netArea'),mode:await p.evaluate(()=>document.body.classList.contains('isolated-mode')),floorHidden:await p.$eval('#floorArea',e=>e.offsetParent===null),rectHidden:await p.$eval('#rectLength',e=>e.offsetParent===null),heading:await t('activeRoomHeading'),label:await t('defaultHeightLabel'),scopeOpt:await p.$$eval('#tcAreaScope option',o=>o.map(x=>x.textContent).join('|'))};
 await p.click('[data-tab="walls"]');await p.waitForTimeout(150);
 const back45={opts:await p.$$eval('#roomSelect option',o=>o.map(x=>x.textContent).join('|')),mode:await p.evaluate(()=>document.body.classList.contains('isolated-mode')),floorShown:await p.$eval('#floorArea',e=>e.offsetParent!==null),heading:await t('activeRoomHeading'),rect:await p.$eval('#rectLength',e=>e.offsetParent!==null)};
 await p.waitForTimeout(700);await p.reload();await p.waitForTimeout(400);
 await p.click('[data-tab="isolated"]');await p.waitForTimeout(150);
 const after45={net:await t('netArea'),name:await p.inputValue('#roomName')};
 await p.click('[data-tab="walls"]');
 check(45,'Onglet Murs isolés',first45.opts==='Murs isolés 1'&&first45.label==='Groupe de murs'&&first45.walls===1&&v45.net.startsWith('12,50')&&v45.mode&&v45.floorHidden&&v45.rectHidden&&v45.heading.startsWith('Murs isolés')&&v45.label.startsWith('Hauteur des murs')&&v45.scopeOpt.includes('Murs isolés : Mur bordeaux')&&back45.opts===rooms45&&!back45.mode&&back45.floorShown&&back45.rect&&back45.heading.startsWith('Informations de la pièce')&&after45.net.startsWith('12,50')&&after45.name==='Mur bordeaux',`groupe créé « ${first45.opts} » ; net ${v45.net} ; sol/plafond masqués ${v45.floorHidden} ; retour à la saisie : pièces « ${back45.opts} » (avant « ${rooms45} »), sol affiché ${back45.floorShown} ; après rechargement ${after45.name} ${after45.net}`);
 // 46 : peintures EVALUX avec prix Brico Dépôt, coût affiché dans le résultat
 step=46;
 await p.click('#tcAddGroup');await p.selectOption('#tcAreaScope','manual');await p.fill('#tcArea','100');
 await p.selectOption('#tcProduct','METRIA-PT-BD-EVALUX-2EN1-MAT');await p.selectOption('#tcSupport',{index:1});await p.waitForTimeout(150);
 const r46=await t('tcResult'),known46=await p.$$eval('#tcProduct optgroup',gs=>{const g=gs.find(x=>x.label==='Prix connu');return g?[...g.querySelectorAll('option')].filter(o=>o.textContent.startsWith('EVALUX')).length:0});
 check(46,'EVALUX : prix et coût',r46.includes('20,00 L')&&r46.includes('2 × 10 L')&&r46.includes('89,80 € TTC')&&/test/i.test(r46)&&known46>=10,`${(r46.match(/Quantités achetées[^.]*\./)||[''])[0]} ; ${(r46.match(/Coût matière[^.]*\./)||[''])[0]} ; EVALUX au prix connu : ${known46}`);
 // 47 : EVALUX Couleur haute résistance (à teinter), prix Brico Dépôt
 step=47;
 await p.click('#tcAddGroup');await p.selectOption('#tcAreaScope','manual');await p.fill('#tcArea','100');
 await p.selectOption('#tcProduct','METRIA-PT-BD-EVALUX-COULEUR-HR-MAT');await p.selectOption('#tcSupport',{index:1});await p.waitForTimeout(150);
 const r47=await t('tcResult');
 check(47,'EVALUX haute résistance : prix et coût',r47.includes('20,00 L')&&r47.includes('2 × 10 L')&&r47.includes('143,80 € TTC')&&!/donnée de test/i.test(r47),`${(r47.match(/Quantités achetées[^.]*\./)||[''])[0]} ; ${(r47.match(/Coût matière[^.]*\./)||[''])[0]}`);
 // 48 : le plan 2D ne montre que les pièces de « Saisie des mesures », jamais les murs isolés
 step=48;
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 await p.click('#addRoom');await p.fill('#roomName','Chambre');await p.fill('#rectLength','3');await p.fill('#rectWidth','2');await p.click('#applyRect');await p.waitForTimeout(150);
 await p.click('[data-tab="isolated"]');await p.waitForTimeout(150);await p.fill('#roomName','Mur bordeaux');await p.fill('#walls [data-k="length"]','5');await p.waitForTimeout(150);
 await p.click('[data-tab="plan"]');await p.waitForTimeout(200);
 const a48={opts:await p.$$eval('#planRoomSelect option',o=>o.map(x=>x.textContent).join('|')),val:await p.$eval('#planRoomSelect',s=>s.selectedOptions[0]?.textContent),info:await t('planInfo'),res:await t('resultHeading')};
 await p.selectOption('#planRoomSelect',{label:'Pièce 1'});await p.waitForTimeout(150);
 const b48={info:await t('planInfo'),res:await t('resultHeading')};
 await p.click('[data-tab="isolated"]');await p.waitForTimeout(150);const c48=await p.inputValue('#roomName');
 check(48,'Plan 2D lié aux pièces',a48.opts==='Pièce 1|Chambre'&&a48.val==='Chambre'&&a48.res.includes('Chambre')&&/4 mur/.test(a48.info)&&b48.res.includes('Pièce 1')&&b48.info!==a48.info&&c48==='Mur bordeaux',`liste ${a48.opts} (sélection ${a48.val}) ; ${a48.res} ; puis ${b48.res} — ${b48.info} ; retour murs isolés : ${c48}`);
 // 49 : calculs de consommation et liste d'achat séparés entre les pièces et les murs isolés
 step=49;
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 await p.selectOption('#tcAreaScope','manual');await p.fill('#tcArea','50');await p.selectOption('#tcProduct','METRIA-PT-BD-EVALUX-MURS-MAT');await p.selectOption('#tcSupport',{index:1});await p.waitForTimeout(200);
 await p.click('[data-tab="isolated"]');await p.waitForTimeout(200);
 await p.fill('#roomName','Mur bordeaux');await p.fill('#defaultHeight','2,5');await p.fill('#walls [data-k="length"]','3');await p.waitForTimeout(200);
 const iso49={groups:await p.$$eval('#tcGroupSelect option',o=>o.map(x=>x.textContent)),scopes:await p.$$eval('#tcAreaScope option',o=>o.map(x=>x.textContent).join('|'))};
 await p.selectOption('#tcAreaScope',{label:'Murs isolés : Mur bordeaux'});await p.selectOption('#tcProduct','METRIA-PT-BD-EVALUX-2EN1-MAT');await p.selectOption('#tcSupport',{index:1});await p.waitForTimeout(250);
 const isoShop49=await t('shoppingList'),isoRes49=await t('tcResult');
 await p.click('[data-tab="plan"]');await p.waitForTimeout(250);
 const planShop49=await t('shoppingList'),planGroups49=await p.$$eval('#tcGroupSelect option',o=>o.map(x=>x.textContent).join('|'));
 await p.click('[data-tab="isolated"]');await p.waitForTimeout(250);const back49=await p.$eval('#tcProduct',s=>s.value);
 check(49,'Calculs séparés pièces / murs isolés',iso49.groups.length===1&&!/Pièce :|Tout le logement/.test(iso49.scopes)&&iso49.scopes.includes('Tous les murs isolés')&&isoRes49.includes('7,50 m²')&&isoShop49.includes('2en1')&&!isoShop49.includes('murs mat')&&planShop49.includes('murs mat')&&!planShop49.includes('2en1')&&!planGroups49.includes('bordeaux')&&back49==='METRIA-PT-BD-EVALUX-2EN1-MAT',`murs isolés : ${iso49.groups.length} calcul(s), surfaces ${iso49.scopes} ; liste ${isoShop49.slice(0,90)} | plan : ${planGroups49} ; liste ${planShop49.slice(0,90)} | retour ${back49}`);
 // 50 : sauvegarde existante — un calcul sur un groupe de murs isolés (même marqué « pièces » par la V48) reste dans « Murs isolés »
 step=50;
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 await p.evaluate(()=>{const idx=JSON.parse(localStorage.getItem('metria-releves-v1')),key='metria-releve-'+idx.current,st=JSON.parse(localStorage.getItem(key));
  st.rooms.push({id:99,name:'Sejour',isolated:true,defaultHeight:'2.5',walls:[{length:3.16,startHeight:null,endHeight:null,rampant:false,turn:90}],openings:[]});
  const g=st.tc.groups[0];st.tc.groups=[{...g,side:'rooms',tcProduct:'METRIA-PT-BD-EVALUX-COULEUR-HR-MAT',tcAreaScope:'99',tcAreaPart:'walls',tcSupport:'Murs et plafonds intérieurs',tcYield:'10',tcPacks:'1 L ; 2,5 L ; 5 L ; 10 L'}];st.tc.active=0;st.activeRoom=0;
  localStorage.setItem(key,JSON.stringify(st))});
 await p.reload();await p.waitForTimeout(400);
 const w50={groups:await p.$$eval('#tcGroupSelect option',o=>o.map(x=>x.textContent).join('|')),res:await t('tcResult'),shop:await t('shoppingList')};
 await p.click('[data-tab="plan"]');await p.waitForTimeout(200);const pl50=await t('shoppingList');
 await p.click('[data-tab="isolated"]');await p.waitForTimeout(250);
 const i50={groups:await p.$$eval('#tcGroupSelect option',o=>o.map(x=>x.textContent).join('|')),res:await t('tcResult'),shop:await t('shoppingList')};
 check(50,'Ancien calcul de murs isolés rangé à part',!/haute résistance|Sejour/.test(w50.groups+w50.res+w50.shop+pl50)&&i50.groups.includes('haute résistance')&&i50.res.includes('Sejour')&&i50.shop.includes('haute résistance'),`pièces : ${w50.groups} ; murs isolés : ${i50.groups} — ${i50.res.slice(0,80)}`);
 // 51 : onglet « Surfaces en m² » : pièce saisie en m², calcul et liste d'achat propres, conservés au rechargement
 step=51;
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 await p.click('[data-tab="areas"]');await p.waitForTimeout(200);
 const ui51={walls:await p.$eval('#wallPanel',e=>e.offsetParent===null),open:await p.$eval('#openingsHeading',e=>e.offsetParent===null),res:await p.$eval('#netArea',e=>e.offsetParent===null),calc:await p.$eval('#tcGroupSelect',e=>e.offsetParent!==null)};
 await p.fill('#areaName','Chambre');await p.fill('#areaWalls','32,5');await p.fill('#areaCeiling','12');await p.waitForTimeout(150);
 const scopes51=await p.$$eval('#tcAreaScope option',o=>o.map(x=>x.textContent).join('|'));
 await p.selectOption('#tcAreaScope',{label:'Pièce en m² : Chambre'});await p.selectOption('#tcProduct','METRIA-PT-BD-EVALUX-COULEUR-HR-MAT');await p.selectOption('#tcSupport',{index:1});await p.selectOption('#tcAreaPart','wallsCeiling');await p.waitForTimeout(250);
 const r51=await t('tcResult'),shop51=await t('shoppingList');
 await p.click('[data-tab="walls"]');await p.waitForTimeout(250);const wshop51=await t('shoppingList'),wscopes51=await p.$$eval('#tcAreaScope option',o=>o.map(x=>x.textContent).join('|'));
 await p.waitForTimeout(500);await p.reload();await p.waitForTimeout(400);await p.click('[data-tab="areas"]');await p.waitForTimeout(250);
 const back51={name:await p.inputValue('#areaName'),walls:await p.inputValue('#areaWalls'),res:await t('tcResult')};
 check(51,'Surfaces en m²',ui51.walls&&ui51.open&&ui51.res&&ui51.calc&&scopes51==='Pièce en m² : Chambre|Toutes les pièces en m²|Saisie libre'&&r51.includes('44,50 m²')&&r51.includes('8,90 L')&&shop51.includes('haute résistance')&&!wshop51.includes('haute résistance')&&wscopes51==='Pièce : Pièce 1|Tout le logement|Saisie libre'&&back51.name==='Chambre'&&back51.walls==='32,5'&&back51.res.includes('44,50 m²'),`${(r51.match(/Surface[^.]*\./)||[''])[0]} ${(r51.match(/Consommation théorique[^)]*\)/)||[''])[0]} | pièces : ${wscopes51} | après rechargement ${back51.name} ${back51.walls}`);
 // 52 : liste d'achat — détail des besoins de chaque calcul pour un même produit
 step=52;
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 await p.selectOption('#tcAreaScope','manual');await p.fill('#tcArea','9,38');await p.selectOption('#tcProduct','METRIA-PT-BD-EVALUX-COULEUR-HR-MAT');await p.selectOption('#tcSupport',{index:1});await p.waitForTimeout(150);
 await p.click('#tcAddGroup');await p.selectOption('#tcAreaScope','manual');await p.fill('#tcArea','13,5');await p.selectOption('#tcProduct','METRIA-PT-BD-EVALUX-COULEUR-HR-MAT');await p.selectOption('#tcSupport',{index:1});await p.waitForTimeout(250);
 const shop52=await t('shoppingList');
 check(52,"Détail de la liste d'achat",shop52.includes('(2 calculs)')&&shop52.includes('Détail : 1,88 L (surface saisie) + 2,70 L (surface saisie) = 4,58 L')&&shop52.includes('1 × 5 L')&&shop52.includes('61,90 €'),shop52.slice(0,240));
 // 53 : Dulux Valentine — fiche technique confirmée et prix Castorama
 step=53;
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 await p.selectOption('#tcAreaScope','manual');await p.fill('#tcArea','100');await p.selectOption('#tcProduct','METRIA-PT-DV-HR-MAT');await p.selectOption('#tcSupport',{index:1});await p.waitForTimeout(250);
 const r53=await t('tcResult');await p.selectOption('#tcProduct','METRIA-PR-DV-SC-PLAQUES-PLATRE');await p.selectOption('#tcSupport',{index:1});await p.waitForTimeout(250);const test53=await t('tcResult');const dv53=await p.$$eval('#tcProduct optgroup',gs=>{const g=gs.find(x=>x.label==='Prix connu');return g?[...g.querySelectorAll('option')].filter(o=>o.textContent.startsWith('Dulux Valentine')).length:0});
 check(53,'Dulux Valentine : fiche et prix',r53.startsWith('Données techniques confirmées')&&r53.includes('20,00 L')&&r53.includes('2 × 10 L')&&r53.includes('219,80 € TTC')&&dv53===61&&test53.startsWith('DONNÉE DE TEST'),`${(r53.match(/Quantités achetées[^.]*\./)||[''])[0]} ; ${(r53.match(/Coût matière[^.]*\./)||[''])[0]} ; Dulux au prix connu : ${dv53}`);
 // 18
 step=18;
 await p.click('#reset');await p.reload();await p.waitForTimeout(300);
 const r18={rooms:await p.$$eval('#roomSelect option',o=>o.length),walls:await p.$$eval('#walls [data-k="length"]',x=>x.map(i=>i.value).join('|')),groups:await p.$$eval('#tcGroupSelect option',o=>o.length),product:await p.inputValue('#tcProduct')};
 check(18,'Remise à zéro',r18.rooms===1&&r18.walls==='|||'&&r18.groups===1&&r18.product==='',JSON.stringify(r18));
 await b.close();
 results.sort((a,b)=>a.n-b.n);
 for(const r of results)console.log(`${r.ok?'OK  ':'ÉCHEC'} ${String(r.n).padStart(2)}. ${r.name} — ${r.detail}`);
 console.log(`\n[${ENGINE}] ${results.filter(r=>r.ok).length}/${results.length} réussis ; erreurs JavaScript : ${errors.length?errors.join(' | '):'aucune'}`);
 if(results.length!==53||results.some(r=>!r.ok)||errors.length)process.exit(1);
})().catch(e=>{for(const r of results)console.log(`${r.ok?'OK  ':'ÉCHEC'} ${String(r.n).padStart(2)}. ${r.name} — ${r.detail}`);console.error(`ARRÊT pendant le scénario ${step} [${ENGINE}] :`,e.message);process.exit(1)});
