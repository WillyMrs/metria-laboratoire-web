/* MÉTRIA Web — stockage local de base, calculs de consommation (groupes) et liste d'achat. Script classique : partage la portée globale avec les autres fichiers de js/ (ordre de chargement : voir index.html). */
// Stockage local : enregistrement automatique, restauration après actualisation, remise à zéro explicite.
let persistTimer=null,persistReady=false;
const storageGet=k=>{try{return localStorage.getItem(k)}catch{return null}};
function schedulePersist(){if(!persistReady)return;clearTimeout(persistTimer);persistTimer=setTimeout(persist,300)}
const tcIds=["tcProduct","tcAreaScope","tcAreaPart","tcArea","tcSupport","tcCompatible","tcBasis","tcApplication","tcYield","tcUnit","tcCoats","tcThickness","tcLoss","tcPacks","tcPrices","tcPriceSource","tcPricesVerified","tcSource","tcSourceDate","tcVerified"];
const tcGet=id=>document.getElementById(id);
const tcNumber=id=>readNumber(tcGet(id).value);
const tcFindProduct=()=>tcCatalog.find(item=>item.id===tcGet("tcProduct").value)||null;
function tcRenderProductInfo(product){
 const target=tcGet("tcProductInfo");target.replaceChildren();
 if(!product){target.textContent="Saisie manuelle : renseigne la valeur technique, sa source et sa date ; sans elles, le résultat reste une donnée de test.";tcGet("tcThicknessHint").textContent="Utilisé seulement pour les produits exprimés par m² et par mm.";return}
 target.append(document.createTextNode(product.name+" · "+product.manufacturer+" · "+product.category+" · "));
 target.append(document.createTextNode(product.verified?"Données techniques relevées sur la source. ":"Données à confirmer : résultat non fiable. "));
 const link=document.createElement("a");link.href=product.source;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Ouvrir la source technique";target.append(link);
 target.append(document.createTextNode(product.checkedAt?" · Données contrôlées sur la source le "+product.checkedAt+".":" · Date de vérification technique non enregistrée dans la bibliothèque : renseigne-la après contrôle de la fiche."));
 const priceData=tcPriceCatalog[product.id];
 if(priceData){
  {const age=MetriaCore.priceAgeDays(priceData.date);target.append(document.createTextNode((age!==null&&age>MetriaCore.PRICE_MAX_AGE_DAYS?" · ⚠ Tarifs anciens (relevés il y a "+Math.round(age/30)+" mois, à vérifier) :":" · Tarifs relevés le "+priceData.date)+" : "))}
  priceData.sources.forEach((source,index)=>{if(index)target.append(document.createTextNode(" ; "));const priceLink=document.createElement("a");priceLink.href=source.url;priceLink.target="_blank";priceLink.rel="noopener noreferrer";priceLink.textContent=source.label;target.append(priceLink)});
  target.append(document.createTextNode(". Prix variables selon le vendeur et le magasin."));
 }else target.append(document.createTextNode(" · Aucun tarif par format confirmé dans la bibliothèque pour le moment."));
 if(product.defaultThicknessMM!==undefined&&product.defaultThicknessMM!==null){
  tcGet("tcThicknessHint").textContent=product.thicknessNote||"Valeur indicative issue de la documentation technique ; adapte-la à la réalité du support.";
  target.append(document.createTextNode(" · Épaisseur proposée : "+product.defaultThicknessMM+" mm. "+(product.thicknessNote||"À ajuster selon le chantier.")));
 }else if(product.category==="Enduit"){
  tcGet("tcThicknessHint").textContent="La fiche ne fixe pas d’épaisseur moyenne unique ; saisis la valeur constatée sur le chantier.";
  target.append(document.createTextNode(" · Aucune épaisseur moyenne unique n’est publiée ; renseigne l’épaisseur réelle du chantier."));
 }else tcGet("tcThicknessHint").textContent=product.basis==="thickness"?"Requis pour calculer ce produit.":"Utilisé seulement pour les produits exprimés par m² et par mm.";
 if(product.technicalNote)target.append(document.createTextNode(" · "+product.technicalNote));
 if(product.yield===null)target.append(document.createTextNode(" · Rendement absent de la fiche."));
 if(product.coats===null&&product.application==="coat")target.append(document.createTextNode(" · Nombre de couches à saisir."));
}
function tcSetSupports(product,selected=""){
 const control=tcGet("tcSupport"),supports=product?.supports||[];control.replaceChildren();
 const empty=document.createElement("option");empty.value="";empty.textContent=supports.length?"Choisir un support compatible…":"Choisis d’abord un produit";control.append(empty);
 supports.forEach(value=>{const option=document.createElement("option");option.value=value;option.textContent=value;control.append(option)});
 control.disabled=!supports.length;control.value=supports.includes(selected)?selected:"";tcGet("tcCompatible").value=supports.join(" ; ");
}
function tcClear(){tcSetSupports(null);tcGet("tcProduct").value="";tcGet("tcBasis").value="coverage";tcGet("tcApplication").value="coat";tcGet("tcYield").value="";tcGet("tcUnit").value="L";tcGet("tcCoats").value="2";tcGet("tcThickness").value="";tcGet("tcLoss").value="";tcGet("tcPacks").value="";tcGet("tcPrices").value="";tcGet("tcPriceSource").value="";tcGet("tcPricesVerified").checked=false;tcGet("tcSource").value="";tcGet("tcSourceDate").value="";tcGet("tcVerified").checked=false;tcRenderProductInfo(null)}
function tcApplyProduct(product){
 tcSetSupports(product);
 tcGet("tcBasis").value=product.basis;tcGet("tcApplication").value=product.application;
 tcGet("tcYield").value=product.yield===null?"":shown(product.yield);
 tcGet("tcUnit").value=product.unit;
 tcGet("tcCoats").value=product.coats===null?"":product.coats;
 tcGet("tcThickness").value=shown(product.defaultThicknessMM??null);
 const priceData=tcPriceCatalog[product.id];
 tcGet("tcPrices").value=product.packages.map(format=>{const price=priceData?.prices?.[format]||{};return `${format} | ${shown(price.ht??null)} | ${shown(price.ttc??null)}`}).join(" ; ");
 tcGet("tcPriceSource").value=priceData?priceData.sources.map(source=>source.label+" — "+source.url).join(" ; ")+" (relevé du "+priceData.date+")":"";
 tcGet("tcPricesVerified").checked=!!priceData&&product.packages.some(format=>priceData.prices[format]&&(priceData.prices[format].ht!==undefined||priceData.prices[format].ttc!==undefined));
 tcGet("tcPacks").value=product.packages.join(" ; ");
 tcGet("tcSource").value=product.source;tcGet("tcSourceDate").value=product.checkedAt||"";
 tcGet("tcVerified").checked=!!product.verified;
 tcRenderProductInfo(product);
}
// Liste des produits en deux groupes : prix relevé (au moins un format) / prix non connu ; « prix partiels » si des formats n'ont pas de prix.
(function tcInitProducts(){const select=tcGet("tcProduct"),known=document.createElement("optgroup"),unknown=document.createElement("optgroup");known.label="Prix connu";unknown.label="Prix non connu";
 tcCatalog.forEach(product=>{const prices=tcPriceCatalog[product.id]?.prices||{},n=(product.packages||[]).filter(p=>prices[p]).length,option=document.createElement("option");option.value=product.id;option.textContent=product.name+" — "+product.manufacturer+" ("+product.category+")"+(n&&n<(product.packages||[]).length?" · prix partiels":"");(n?known:unknown).append(option)});
 [known,unknown].forEach(g=>{if(g.children.length)select.append(g)})})();
function tcShow(kind,lines){const r=tcGet("tcResult");r.className="notice "+kind;r.replaceChildren(...lines.map(t=>{const d=document.createElement("div");d.textContent=t;return d}))}
// ---- Plusieurs calculs de consommation (groupes) et liste d'achat ----
const TC_FIELDS=tcIds.filter(id=>id!=="tcAreaMode");
let tcGroups=[],tcActive=0,tcNextId=1;
const tcPartLabel=p=>MetriaCore.PARTS[p]||p;
function tcScopeLabel(scope){if(scope==="home")return "logement";if(scope==="isolatedAll")return "tous les murs isolés";if(scope==="areasAll")return "toutes les pièces en m²";if(scope==="manual")return "surface libre";const r=tcAllRooms().find(x=>String(x.id)===String(scope));return r?r.name:"pièce supprimée"}
function tcGroupLabel(g,i){const p=tcCatalog.find(x=>x.id===g.tcProduct);return `${i+1}. ${p?p.name:"Saisie manuelle"} — ${g.tcAreaScope==="manual"?"surface libre":tcPartLabel(g.tcAreaPart)+", "+tcScopeLabel(g.tcAreaScope)}`}
function tcRefreshScopeOptions(){
 // Onglet d'un autre côté que le calcul affiché : changer d'abord de calcul (il enregistre la surface encore affichée).
 if(tcGroups[tcActive]&&tcGroupSide(tcGroups[tcActive])!==tcCurSide()){tcRefreshGroupSelect();return}
 const sel=tcGet("tcAreaScope"),cur=sel.value;sel.replaceChildren();
 const side=tcCurSide(),iso=side==="isolated";
 (side==="areas"?areaRooms:rooms.filter(r=>!!r.isolated===iso)).forEach(r=>{const o=document.createElement("option");o.value=String(r.id);o.textContent=(side==="areas"?"Pièce en m² : ":iso?"Murs isolés : ":"Pièce : ")+r.name;sel.append(o)});
 (side==="areas"?[["areasAll","Toutes les pièces en m²"],["manual","Saisie libre"]]:iso?[["isolatedAll","Tous les murs isolés"],["manual","Saisie libre"]]:[["home","Tout le logement"],["manual","Saisie libre"]]).forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;sel.append(o)});
 if([...sel.options].some(o=>o.value===cur))sel.value=cur;else if(cur&&cur===String(tcGroups[tcActive]?.tcAreaScope??"")){const o=document.createElement("option");o.value=cur;o.textContent="Pièce supprimée";sel.append(o);sel.value=cur}
}
// Calculs séparés : ceux des pièces (« Saisie des mesures », « Plan 2D ») et ceux des murs isolés ne s'affichent que dans leur onglet.
const tcCurSide=()=>activeTab==="areas"?"areas":typeof isIsolated==="function"&&isIsolated()?"isolated":"rooms";
const tcAllRooms=()=>[...rooms,...areaRooms];
// La surface choisie décide : une pièce ou « Tout le logement » => pièces ; un groupe de murs isolés ou « Tous les murs isolés » => murs isolés.
// Saisie libre ou pièce supprimée : côté enregistré à la création.
function tcGroupSide(g){if(!g)return "rooms";const scope=String(g.tcAreaScope??"");if(scope==="isolatedAll")return "isolated";if(scope==="areasAll")return "areas";if(scope==="home")return "rooms";const r=tcAllRooms().find(x=>String(x.id)===scope);if(r)return r.areas?"areas":r.isolated?"isolated":"rooms";return g.side==="isolated"||g.side==="areas"?g.side:"rooms"}
const tcSideIndexes=side=>tcGroups.map((g,i)=>i).filter(i=>tcGroupSide(tcGroups[i])===side);
const tcLastBySide={rooms:null,isolated:null,areas:null};
function tcSwitchSide(){const side=tcCurSide();if(tcGroups[tcActive]){tcCapture();tcLastBySide[tcGroupSide(tcGroups[tcActive])]=tcActive}
 let i=tcLastBySide[side];if(!(tcGroups[i]&&tcGroupSide(tcGroups[i])===side))i=tcSideIndexes(side)[0]??-1;if(i<0){tcGroups.push(tcNewGroup());i=tcGroups.length-1}
 tcActive=i;tcClear();tcApplyState(tcGroups[i]);tcGet("tcTech").open=!tcFindProduct();tcCalculate()}
function tcRefreshGroupSelect(){const side=tcCurSide();if(!tcGroups[tcActive]||tcGroupSide(tcGroups[tcActive])!==side){tcSwitchSide();return}
 const idx=tcSideIndexes(side),sel=tcGet("tcGroupSelect");sel.replaceChildren(...idx.map((i,k)=>{const o=document.createElement("option");o.value=String(i);o.textContent=tcGroupLabel(i===tcActive?tcState():tcGroups[i],k);return o}));sel.value=String(tcActive);tcGet("tcDeleteGroup").disabled=idx.length<=1;
 tcGet("tcSideNote").textContent=side==="areas"?"Calculs des pièces saisies en m² : ils n’apparaissent que dans cet onglet.":side==="isolated"?"Calculs des murs isolés : ils n’apparaissent que dans cet onglet.":"Calculs des pièces : ils n’apparaissent ni dans « Murs isolés » ni dans « Surfaces en m² »."}
function tcNewGroup(){const side=tcCurSide(),room=side==="areas"?areaRooms[activeArea]:rooms[activeRoom];return {id:tcNextId++,side,tcProduct:"",tcAreaScope:room?String(room.id):"home",tcAreaPart:"walls",tcArea:"",tcSupport:"",tcCompatible:"",tcBasis:"coverage",tcApplication:"coat",tcYield:"",tcUnit:"L",tcCoats:"2",tcThickness:"",tcLoss:"",tcPacks:"",tcPrices:"",tcPriceSource:"",tcPricesVerified:false,tcSource:"",tcSourceDate:"",tcVerified:false}}
function tcState(){const data={id:tcGroups[tcActive]?.id??tcNextId++},prev=tcGroups[tcActive];if(prev&&prev.side)data.side=prev.side;TC_FIELDS.forEach(id=>data[id]=tcGet(id).type==="checkbox"?tcGet(id).checked:tcGet(id).value);return data}
function tcCapture(){if(tcGroups[tcActive])tcGroups[tcActive]=tcState()}
function tcApplyState(obj){
 if(!obj||typeof obj!=="object")return;
 TC_FIELDS.forEach(id=>{if(obj[id]===undefined)return;if(tcGet(id).type==="checkbox")tcGet(id).checked=!!obj[id];else if(id!=="tcSupport"&&id!=="tcAreaScope")tcGet(id).value=String(obj[id]).slice(0,2000)});
 if(!tcFindProduct())tcGet("tcProduct").value="";
 if(!["L","kg"].includes(tcGet("tcUnit").value))tcGet("tcUnit").value=String(obj.tcUnit).toLowerCase()==="kg"?"kg":"L";
 if(!Object.keys(MetriaCore.PARTS).includes(tcGet("tcAreaPart").value))tcGet("tcAreaPart").value="walls";
 tcRefreshScopeOptions();
 const scope=String(obj.tcAreaScope??"");if(scope){if(![...tcGet("tcAreaScope").options].some(o=>o.value===scope)){const o=document.createElement("option");o.value=scope;o.textContent="Pièce supprimée";tcGet("tcAreaScope").append(o)}tcGet("tcAreaScope").value=scope}
 const product=tcFindProduct();tcSetSupports(product,obj.tcSupport||"");tcRenderProductInfo(product);
}
// Anciennes sauvegardes (un seul calcul, surface « pièce active / logement / libre »).
function tcMigrate(obj,roomId){if(!obj||typeof obj!=="object")return null;const g={...tcNewGroup(),...obj,id:tcNextId++};if(!["isolated","rooms","areas"].includes(obj.side))delete g.side;if(obj.tcAreaScope===undefined){const mode=obj.tcAreaMode??(String(obj.tcArea??"").trim()?"manual":"room");g.tcAreaScope=mode==="home"?"home":mode==="manual"?"manual":String(roomId)}if(!g.tcAreaPart)g.tcAreaPart="walls";delete g.tcAreaMode;return g}
function tcLoadGroups(tc){
 const roomId=rooms[activeRoom]?.id??rooms[0]?.id??"home";tcNextId=1;
 const list=Array.isArray(tc?.groups)?tc.groups.slice(0,50).map(g=>tcMigrate(g,roomId)).filter(Boolean):tc&&Object.keys(tc).length?[tcMigrate(tc,roomId)]:[];
 tcGroups=list.length?list:[tcNewGroup()];tcActive=Math.max(0,Math.min(tcGroups.length-1,Number(tc?.active)||0));
 tcApplyState(tcGroups[tcActive]);tcGet("tcTech").open=!tcFindProduct();tcRefreshGroupSelect();
}
const toCore=g=>({product:g.tcProduct,basis:g.tcBasis,application:g.tcApplication,yield:g.tcYield,unit:g.tcUnit,coats:g.tcCoats,thickness:g.tcThickness,loss:g.tcLoss,packs:g.tcPacks,prices:g.tcPrices,priceSource:g.tcPriceSource,pricesVerified:g.tcPricesVerified,source:g.tcSource,sourceDate:g.tcSourceDate,verified:g.tcVerified,support:g.tcSupport,compatible:g.tcCompatible});
function tcComputeGroup(g){captureRoom();const product=tcCatalog.find(x=>x.id===g.tcProduct)||null;const resolved=MetriaCore.resolveArea(g.tcAreaScope,g.tcAreaPart,tcAllRooms(),g.tcArea);return {product,result:MetriaCore.computeConsumption(toCore(g),resolved,product)}}
function tcUpdateView(){
 const basis=tcGet("tcBasis").value,application=tcGet("tcApplication").value,product=tcFindProduct(),manual=tcGet("tcAreaScope").value==="manual";
 tcGet("tcAreaWrap").classList.toggle("hidden",!manual);tcGet("tcAreaPartWrap").classList.toggle("hidden",manual);
 tcGet("tcCoatsWrap").classList.toggle("hidden",application!=="coat");
 tcGet("tcThicknessWrap").classList.toggle("hidden",basis!=="thickness");
 tcGet("tcSupportWrap").classList.toggle("hidden",!product);
 const y=tcGet("tcYield").value.trim(),unit=tcGet("tcUnit").value,dated=tcGet("tcVerified").checked&&tcGet("tcSource").value.trim()&&tcGet("tcSourceDate").value;
 const tech=basis==="unknown"||!y?"valeur technique à renseigner":basis==="coverage"?`${y} m²/${unit}`:basis==="rate"?`${y} ${unit}/m²`:`${y} ${unit}/m²/mm`;
 const packs=tcGet("tcPacks").value.trim();
 tcGet("tcTechSummary").textContent=" — "+[tech+(application==="coat"?" par couche":application==="system"?" (système)":""),packs?"formats "+packs:"aucun format",dated?"✓ sourcé le "+tcGet("tcSourceDate").value:"⚠ donnée de test"].join(" · ");
}
function tcPlanLines(plan,unit,line){
 const out=[];
 if(!line.packages.length){out.push("Quantités achetées : ajoute des conditionnements pour les calculer.");return out}
 if(plan?.tooLarge){out.push("Quantités achetées : besoin trop important pour l’optimisation automatique des formats.");return out}
 if(!plan){out.push("Quantités achetées : aucune combinaison de formats trouvée.");return out}
 out.push(`Quantités achetées : ${fmt(plan.purchased)} ${unit} — ${plan.lines.map(x=>`${x.count} × ${x.p.label}`).join(" + ")}.`);
 out.push(`Reliquat : ${fmt(plan.surplus)} ${unit}.`);
 if(plan.ht!==null||plan.ttc!==null)out.push("Coût matière indicatif (non ferme, hors main-d’œuvre) : "+[plan.ht!==null?fmt(plan.ht)+" € HT":"",plan.ttc!==null?fmt(plan.ttc)+" € TTC":""].filter(Boolean).join(" · ")+".");
 else if(!line.hasPrices)out.push("Coût : aucun tarif renseigné pour ces formats.");
 else if(!line.pricesOk)out.push("Coût : tarifs ignorés tant que leur source n’est pas indiquée et confirmée.");
 else out.push("Coût : prix incomplets pour au moins un format, comparaison et total indisponibles.");
 out.push(plan.rule==="cost"?"Combinaison retenue : coût minimal (tous les formats ont un prix), puis reliquat minimal.":"Combinaison retenue : reliquat minimal (prix incomplets, coût non comparé).");
 if(plan.alternative){const alt=plan.alternative,price=x=>x.ht!==null&&plan.ht!==null?fmt(x.ht)+" € HT":fmt(x.ttc)+" € TTC";out.push(`Option au reliquat minimal : ${alt.lines.map(x=>`${x.count} × ${x.p.label}`).join(" + ")} — reliquat ${fmt(alt.surplus)} ${unit}, ${price(alt)} (soit ${price({ht:alt.ht!==null?alt.ht-plan.ht:null,ttc:alt.ttc!==null?alt.ttc-plan.ttc:null})} de plus).`)}
 return out;
}
function tcCalculate(){
 if(!tcGroups.length)return;
 tcUpdateView();tcCapture();
 const g=tcGroups[tcActive],{result:r}=tcComputeGroup(g);
 if(r.state==="waiting")tcShow("",[r.message]);
 else if(r.state!=="ok"){if(r.technical)tcGet("tcTech").open=true;tcShow(r.state==="invalid"?"error":"",[(r.state==="invalid"?"Non calculable : ":"Calcul incomplet : ")+r.message])}
 else{
  const lines=[r.reliable?"Données techniques confirmées, sourcées et datées (vérifié le "+g.tcSourceDate+").":"DONNÉE DE TEST — résultat non fiable ("+r.reasons.join(", ")+")."];
  lines.push(`Surface : ${fmt(r.area)} m² (${r.areaLabel}).`);
  lines.push(`Consommation théorique : ${fmt(r.required)} ${r.unit} (${r.formula}). ${r.loss?`Perte de ${fmt(r.loss)} % ajoutée à ta demande (hors perte : ${fmt(r.baseRequired)} ${r.unit}).`:"Aucun coefficient de perte ajouté."}`);
  lines.push(...tcPlanLines(MetriaCore.optimizePackages(r.required,r.packages),r.unit,r));
  tcShow(r.reliable?"success":"",lines);
 }
 tcRefreshGroupSelect();renderShopping();
}
function renderShopping(){
 const side=tcCurSide(),computed=tcGroups.filter(g=>tcGroupSide(g)===side).map((g,i)=>{const {product,result}=tcComputeGroup(g);return {group:{...g,label:tcGroupLabel(g,i),product:g.tcProduct||null,packs:g.tcPacks,prices:g.tcPrices},result,productName:product?product.name:"Saisie manuelle"}});
 const list=MetriaCore.shoppingList(computed),box=$("shoppingList");box.replaceChildren();
 if(!list.lines.length&&!list.skipped.length){box.textContent="Aucun calcul.";return}
 if(list.lines.length){
  const table=document.createElement("table");table.className="restable shop";
  table.innerHTML="<thead><tr><th>Produit</th><th>Besoin</th><th>À acheter</th><th>Coût TTC</th></tr></thead>";
  const tb=document.createElement("tbody");
  list.lines.forEach(l=>{const tr=document.createElement("tr");const plan=l.plan&&!l.plan.tooLarge?l.plan:null;
   const detail=l.parts.length>1?"Détail : "+l.parts.map(x=>`${fmt(x.required)} ${l.unit} (${x.label})`).join(" + ")+` = ${fmt(l.required)} ${l.unit}`:"";
   const cells=[l.productName+(l.reliable?"":" ⚠ test")+(l.groups.length>1?` (${l.groups.length} calculs)`:""),`${fmt(l.required)} ${l.unit}`,plan?plan.lines.map(x=>`${x.count} × ${x.p.label}`).join(" + ")+` (reliquat ${fmt(plan.surplus)} ${l.unit})`:"formats à renseigner",plan&&plan.ttc!==null?fmt(plan.ttc)+" €":"—"];
   cells.forEach((t,k)=>{const td=document.createElement("td");td.textContent=t;if(k===0&&detail){const d=document.createElement("div");d.className="muted shopdetail";d.textContent=detail;td.append(d)}if(k===0||k===2)td.style.whiteSpace="normal";tr.append(td)});tb.append(tr)});
  table.append(tb);box.append(table);
 }
 const t=list.total,sum=document.createElement("div");sum.className="resultline";
 sum.innerHTML=`<span>Total matière indicatif (TTC, non ferme)</span><b>${t.pricedLines?fmt(t.ttc)+" €":"—"}${t.complete?"":" (partiel)"}</b>`;box.append(sum);
 const notes=[];
 if(t.pricedLines<t.lines)notes.push(`${t.lines-t.pricedLines} produit(s) sans prix TTC complet : non compté(s) dans le total.`);
 list.skipped.forEach(s=>notes.push(`${s.group.label} : non calculé (${s.message})`));
 if(list.lines.some(l=>!l.reliable))notes.push("⚠ test : données techniques non confirmées, sourcées et datées.");
 list.lines.forEach(l=>{const id=l.groups[0]?.tcProduct,pd=id&&tcPriceCatalog[id],age=pd&&l.pricesOk?MetriaCore.priceAgeDays(pd.date):null;if(age!==null&&age>MetriaCore.PRICE_MAX_AGE_DAYS)notes.push(`Prix de ${l.productName} relevés il y a ${Math.round(age/30)} mois : à vérifier avant achat.`)});
 if(notes.length){const n=document.createElement("div");n.className="notice";n.replaceChildren(...notes.map(x=>{const d=document.createElement("div");d.textContent=x;return d}));box.append(n)}
}
function tcMarkTechnicalEdited(){if(!tcGet("tcProduct").value||!tcGet("tcVerified").checked)return;tcGet("tcVerified").checked=false;tcRenderProductInfo(tcFindProduct());tcGet("tcProductInfo").append(document.createTextNode(" · Valeurs techniques modifiées : vérifie-les avant de recocher la confirmation."))}
tcGet("tcProduct").addEventListener("change",()=>{const keep={scope:tcGet("tcAreaScope").value,part:tcGet("tcAreaPart").value,area:tcGet("tcArea").value},product=tcFindProduct();if(product)tcApplyProduct(product);else tcClear();tcGet("tcAreaScope").value=keep.scope;tcGet("tcAreaPart").value=keep.part;tcGet("tcArea").value=keep.area;tcGet("tcTech").open=!product;tcCalculate();schedulePersist()});
TC_FIELDS.filter(id=>id!=="tcProduct").forEach(id=>{const el=tcGet(id);const handler=e=>{if(e.isTrusted&&["tcBasis","tcApplication","tcYield","tcUnit","tcPacks","tcSource"].includes(id))tcMarkTechnicalEdited();if(e.isTrusted&&["tcPrices","tcPriceSource"].includes(id))tcGet("tcPricesVerified").checked=false;tcCalculate();schedulePersist()};el.addEventListener("input",handler);el.addEventListener("change",handler)});
tcGet("tcGroupSelect").addEventListener("change",e=>{tcCapture();tcActive=Math.max(0,Math.min(tcGroups.length-1,Number(e.target.value)||0));tcApplyState(tcGroups[tcActive]);tcGet("tcTech").open=!tcFindProduct();tcCalculate();schedulePersist()});
tcGet("tcAddGroup").onclick=()=>{tcCapture();tcGroups.push(tcNewGroup());tcActive=tcGroups.length-1;tcClear();tcApplyState(tcGroups[tcActive]);tcGet("tcTech").open=true;tcCalculate();schedulePersist();tcGet("tcProduct").focus()};
tcGet("tcDeleteGroup").onclick=()=>{const side=tcCurSide(),idx=tcSideIndexes(side);if(idx.length<=1)return;const k=idx.indexOf(tcActive),label=tcGroupLabel(tcState(),k);snapshot();setTimeout(()=>showUndo(`Calcul « ${label} » supprimé.`),0);tcGroups.splice(tcActive,1);tcActive=tcSideIndexes(side)[Math.max(0,k-1)];tcApplyState(tcGroups[tcActive]);tcGet("tcTech").open=!tcFindProduct();tcCalculate();schedulePersist()};
