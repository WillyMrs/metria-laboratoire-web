/* MÉTRIA Web — pièces, murs, ouvertures, calcul, plan coté et état de la page. Script classique : partage la portée globale avec les autres fichiers de js/ (ordre de chargement : voir index.html). */
const $=id=>document.getElementById(id);
const STORAGE_KEY="metria-lab-v18",LEGACY_ROOM_KEYS=["metria-lab-v04","metria-lab-v03"],LEGACY_TC_KEY="metria-v14-treatment";
const OPENING_TYPES=["Porte","Fenêtre","Baie","Autre"],EPS=1e-9;
// Dimensions types (largeur × hauteur en m). Elles restent signalées « à vérifier » tant qu'elles ne sont pas remplacées par une mesure.
const OPENING_PRESETS=[{type:"Porte",label:"Porte 73 × 204",width:0.73,height:2.04},{type:"Porte",label:"Porte 83 × 204",width:0.83,height:2.04},{type:"Porte",label:"Porte 93 × 204",width:0.93,height:2.04},{type:"Fenêtre",label:"Fenêtre 100 × 115",width:1.00,height:1.15},{type:"Fenêtre",label:"Fenêtre 120 × 135",width:1.20,height:1.35},{type:"Baie",label:"Porte-fenêtre 120 × 215",width:1.20,height:2.15}];
const newWall=(length=null)=>({length,startHeight:null,endHeight:null,rampant:false,turn:90});
const rectWalls=(a,b)=>[a,b,a,b].map(newWall);
const exampleRooms=()=>[{id:1,name:"Pièce 1",defaultHeight:"2.5",freeShape:false,walls:rectWalls(4.2,3.6),openings:[{wall:1,type:"Porte",width:0.83,height:2.04,offset:1.0,sill:0,preset:false},{wall:2,type:"Fenêtre",width:1.2,height:1.15,offset:1.0,sill:0.9,preset:false}]}];
let rooms=exampleRooms(),activeRoom=0,walls=rooms[0].walls,openings=rooms[0].openings,activeTab="walls";
const openWallDetails=new Set(),openOpeningDetails=new Set();
const fmt=n=>Number.isFinite(n)?n.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2}):"—";
// Lecture tolérante : accepte la virgule décimale (clavier iPhone français). Vide ou illisible => null, jamais 0.
const {readNumber,analyseRoom}=MetriaCore;
const shown=v=>v===null||v===undefined?"":String(v).replace(".",",");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const roomHeight=()=>readNumber($("defaultHeight").value);
const isFreeShape=()=>$("freeShape").checked;
function wallHasCustomHeight(w){return w.rampant||readNumber(w.startHeight)!==null}
function renderWalls(){
 $("walls").replaceChildren();const h=roomHeight(),free=isFreeShape();
 walls.forEach((w,i)=>{
  const row=document.createElement("div");row.className="wallrow";
  const open=openWallDetails.has(i)||wallHasCustomHeight(w);
  const num=(k,label,v,ph="")=>`<div class="field"><label>${label}</label><input type="text" inputmode="decimal" autocomplete="off" placeholder="${esc(ph)}" value="${esc(shown(v))}" aria-label="${label} du mur ${i+1}" data-i="${i}" data-k="${k}"></div>`;
  const hLabel=w.rampant?`Rampant ${shown(readNumber(w.startHeight)??h)||"?"} → ${shown(readNumber(w.endHeight))||"?"} m`:readNumber(w.startHeight)!==null?`Hauteur ${shown(readNumber(w.startHeight))} m`:"Hauteur";
  row.innerHTML=`<div class="wallnum">${i+1}</div><div class="wallmain">${num("length","Longueur (m)",w.length)}${free?`<div class="field"><label>Angle après (°)</label><input type="number" min="-360" max="360" step="1" value="${w.turn??""}" aria-label="Rotation après le mur ${i+1} en degrés" data-i="${i}" data-k="turn"></div>`:""}<button class="linkbtn" data-wtoggle="${i}" aria-expanded="${open}">${esc(hLabel)} ${open?"▴":"▾"}</button></div><button class="danger smallbtn" data-remove="${i}" aria-label="Supprimer le mur ${i+1}">×</button>${open?`<div class="details">${num("startHeight",w.rampant?"Hauteur début (m)":"Hauteur (m)",w.startHeight,h!==null?shown(h)+" (pièce)":"hauteur de la pièce")}<label class="check"><input type="checkbox" data-i="${i}" data-k="rampant" ${w.rampant?"checked":""}> Rampant</label>${w.rampant?num("endHeight","Hauteur fin (m)",w.endHeight):""}</div>`:""}`;
  $("walls").append(row);
 });
}
function renderPresetControls(){
 const sel=$("presetWall"),old=Number(sel.value)||1;sel.replaceChildren(...walls.map((_,j)=>{const o=document.createElement("option");o.value=String(j+1);o.textContent=String(j+1);return o}));sel.value=String(Math.min(old,Math.max(1,walls.length)));sel.disabled=!walls.length;
 const chips=$("presetChips");if(!chips.childElementCount)OPENING_PRESETS.forEach((p,k)=>{const b=document.createElement("button");b.className="chip";b.type="button";b.dataset.preset=String(k);b.textContent="+ "+p.label;chips.append(b)});
 chips.querySelectorAll("button").forEach(b=>b.disabled=!walls.length);
}
function renderOpenings(){
 $("openings").replaceChildren();renderPresetControls();
 openings.forEach((o,i)=>{
  const row=document.createElement("div");row.className="openingrow";
  const open=openOpeningDetails.has(i);
  const num=(k,label,ph)=>`<input aria-label="${label}" title="${label}" type="text" inputmode="decimal" autocomplete="off" placeholder="${ph}" value="${esc(shown(o[k]))}" data-o="${i}" data-k="${k}">`;
  const extra=[readNumber(o.reveal)!==null?"embrasure":"",o.type==="Porte"&&Number(o.paintFaces)>0?"à peindre":""].filter(Boolean),posInfo=(readNumber(o.offset)!==null||extra.length?"Détails ✓":"Détails")+(extra.length?" ("+extra.join(", ")+")":"");
  row.innerHTML=`<div class="field"><label>Type</label><select data-o="${i}" data-k="type">${OPENING_TYPES.map(t=>`<option ${o.type===t?"selected":""}>${t}</option>`).join("")}</select></div><div class="field"><label>Mur</label><select data-o="${i}" data-k="wall">${walls.map((_,j)=>`<option value="${j+1}" ${o.wall===j+1?"selected":""}>${j+1}</option>`).join("")}</select></div><div class="field"><label>L × H (m)</label><div class="pair">${num("width","Largeur","L")}${num("height","Hauteur","H")}</div></div><button class="linkbtn" data-otoggle="${i}" aria-expanded="${open}">${posInfo} ${open?"▴":"▾"}</button><button class="danger smallbtn" data-oremove="${i}" aria-label="Supprimer l’ouverture ${i+1}">×</button>${o.preset?`<div class="details"><span class="badge warn">Dimensions types — à vérifier</span></div>`:""}${open?`<div class="details"><div class="field"><label>Position depuis le début du mur (m)</label>${num("offset","Position depuis le début du mur (facultatif)","Facultatif")}</div><div class="field"><label>Hauteur d’appui (m)</label>${num("sill","Hauteur d’appui (facultatif)",o.type==="Porte"?"0 (au sol)":"Facultatif")}</div><div class="field"><label>Profondeur d’embrasure (m)</label>${num("reveal","Profondeur d’embrasure (facultatif)","Ex. 0,20")}</div>${o.type==="Porte"?`<div class="field"><label>Porte à peindre</label><select data-o="${i}" data-k="paintFaces"><option value="0" ${!(Number(o.paintFaces)>0)?"selected":""}>Non</option><option value="1" ${Number(o.paintFaces)===1?"selected":""}>Oui, 1 face</option><option value="2" ${Number(o.paintFaces)===2?"selected":""}>Oui, 2 faces</option></select></div>`:""}</div>`:""}`;
  $("openings").append(row);
 });
}
const cleanRows=(v,keys)=>Array.isArray(v)?v.slice(0,30).filter(r=>r&&typeof r==="object").map(r=>Object.fromEntries(keys.map(k=>[k,String(r[k]??"").slice(0,20)]))):[];
function safeStoredState(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new Error("Format de sauvegarde invalide.");
 const arr=(v,max)=>{if(!Array.isArray(v)||v.length>max)throw new Error("Données trop volumineuses ou invalides.");return v};
 const num=v=>{if(v===null||v===undefined||v==="")return null;const n=readNumber(v);if(n===null||Math.abs(n)>1000000)throw new Error("Une valeur numérique est invalide.");return n};
 return {...raw,walls:arr(raw.walls??[],100).map(w=>({length:num(w.length),startHeight:num(w.startHeight??w.height),endHeight:num(w.endHeight??w.height),rampant:w.rampant===undefined?undefined:!!w.rampant,turn:num(w.turn)})),openings:arr(raw.openings??[],300).map(o=>({wall:num(o.wall),type:OPENING_TYPES.includes(o.type)?o.type:"Autre",width:num(o.width),height:num(o.height),offset:num(o.offset),sill:num(o.sill),preset:!!o.preset,reveal:num(o.reveal),paintFaces:[0,1,2].includes(Number(o.paintFaces))?Number(o.paintFaces):0}))};
}
// Anciennes sauvegardes : hauteurs explicites identiques à la pièce => hauteur héritée ; hauteurs différentes => rampant.
function normalizeWalls(list,h){return list.map(w=>{if(w.rampant!==undefined)return {...w,rampant:!!w.rampant,endHeight:w.rampant?w.endHeight:null};const s=w.startHeight,e=w.endHeight;if(s!==null&&e!==null&&Math.abs(s-e)>EPS)return {...w,rampant:true};const v=s??e;return {...w,rampant:false,startHeight:v!==null&&h!==null&&Math.abs(v-h)<EPS?null:v,endHeight:null}})}
function renderResults(a){
 const partial=a.status!=="complete",suffix=partial?" (partiel)":"";
 $("grossArea").textContent=fmt(a.gross)+" m²"+suffix;$("deductions").textContent=fmt(a.deduct)+" m²"+suffix;$("wallCount").textContent=walls.length;
 $("netArea").textContent=a.status==="complete"?fmt(a.net)+" m²":a.status==="partial"?"Incomplet":"Non calculable";
 const badge=$("netBadge");badge.className="badge "+(a.status==="complete"?"ok":a.status==="partial"?"warn":"err");badge.textContent=a.status==="complete"?(a.notes.length?"Complet, à contrôler":"Complet"):a.status==="partial"?"Provisoire":"Invalide";
 if(a.walls.length){
  const rows=a.walls.map(w=>`<tr><td>${w.n}</td><td>${w.shape}</td>${w.complete?`<td>${fmt(w.gross)}</td><td>${w.count?"− "+fmt(w.deduct):"—"}</td><td>${w.net===null?'<span class="na">invalide</span>':fmt(w.net)}</td>`:'<td class="na" colspan="3">données manquantes</td>'}</tr>`).join("");
  $("wallResults").innerHTML=`<table class="restable"><thead><tr><th>Mur</th><th>Forme</th><th>Brute</th><th>Ouv.</th><th>Nette</th></tr></thead><tbody>${rows}</tbody></table><div class="muted">Surfaces en m².</div>`;
 }else $("wallResults").textContent="Aucun mur.";
 const cats=OPENING_TYPES.filter(t=>a.categories[t].count);
 $("categoryResults").innerHTML=cats.length?`<table class="restable"><thead><tr><th>Type</th><th>Nombre</th><th>Surface</th></tr></thead><tbody>${cats.map(t=>`<tr><td>${t}</td><td>${a.categories[t].count}</td><td>${fmt(a.categories[t].area)}</td></tr>`).join("")}</tbody></table><div class="muted">Surfaces unitaires cumulées, avant correction des chevauchements. Seules les ouvertures valides sont comptées.</div>`:"Aucune ouverture déduite.";
 const w=$("warnings");w.className="notice "+(a.status==="invalid"?"error":a.issues.length||a.notes.length?"":"success");
 const lines=[...a.issues,...a.notes];if(!lines.length)lines.push("Calcul complet. Vérifie l’implantation réelle de chaque ouverture.");
 w.replaceChildren(...lines.map(t=>{const d=document.createElement("div");d.textContent=t;return d}));
}
let lastAnalysis=null,tcReady=false;
function ceilingExtras(){const r=rooms[activeRoom]||{};return {manual:$("ceilingManual").value,slopes:r.ceilingSlopes||[]}}
function renderFloorCeiling(){const fc=MetriaCore.floorAndCeiling(walls,$("ceilingOpenings").value,ceilingExtras());$("floorArea").textContent=fc.floor!==null?fmt(fc.floor)+" m²":"Non calculable";$("ceilingArea").textContent=fc.ceiling!==null?fmt(fc.ceiling)+" m²":"Non calculable";const why=fc.reason||fc.ceilingReason;$("floorInfo").textContent=why?"Sol / plafond : "+why:fc.ceilingManual?"Surface de plafond saisie : elle remplace le calcul (ouvertures et pans ignorés).":fc.slopeCount?`Plafond = sol ${fc.slopeExtra>=0?"+":"−"} ${fmt(Math.abs(fc.slopeExtra))} m² de pente (${fc.slopeCount} pan(s))${fc.ceilingDeduct>0?` − ${fmt(fc.ceilingDeduct)} m² d’ouvertures de plafond`:""}.`:fc.ceilingDeduct>0?`Plafond supposé plat ; ${fmt(fc.ceilingDeduct)} m² d’ouvertures de plafond déduits. Retombées non comptées.`:"Plafond supposé plat. Trémie ou puits de lumière : à saisir dans les informations de la pièce. Retombées non comptées.";$("floorInfo").className="muted"}
function renderAnnexes(){const a=MetriaCore.linearsAndAnnexes(walls,openings),m=v=>fmt(v)+" m",p=a.partial?" (provisoire)":"";$("perimeter").textContent=a.perimeter===null?"Incomplet":m(a.perimeter);$("skirting").textContent=a.skirting===null?"Incomplet":m(a.skirting)+p;$("reveals").textContent=a.revealCount?fmt(a.reveals)+" m²"+p:"—";$("doorLeaves").textContent=a.doorCount?fmt(a.doorLeaves)+" m²"+p:"—";$("doorFrames").textContent=a.doorCount?m(a.doorFrames)+p:"—";$("annexInfo").textContent=a.notes.length?a.notes.join(" "):"Embrasures (tableaux et linteau, sans appui) et portes à peindre : à renseigner dans « Détails » de chaque ouverture. Huisseries en mètres linéaires."}
function calculate(){
 const a=analyseRoom(walls,openings,roomHeight());lastAnalysis=a;renderResults(a);renderFloorCeiling();renderAnnexes();
 updateClosure();renderFloorPlan();if(tcReady)tcCalculate();schedulePersist();
}
function closureVector(ws=walls){if(!ws.length)return null;let x=0,y=0,heading=0;for(let i=0;i<ws.length;i++){const l=readNumber(ws[i].length),t=readNumber(ws[i].turn);if(!(l>0)||t===null)return null;const r=heading*Math.PI/180;x+=l*Math.cos(r);y+=l*Math.sin(r);heading+=t}return {x,y,angle:heading}}
function updateClosure(){const v=closureVector();if(!v){$("closure").textContent="Le contrôle de fermeture se fait dès que chaque mur a une longueur.";return}const err=Math.hypot(v.x,v.y);$("closure").textContent=`Écart de fermeture indicatif : ${fmt(err*100)} cm · Somme des rotations : ${fmt(v.angle)}°. Les angles sont des rotations relatives.`}
function renderFloorPlan(){if(isIsolated()){$("floorPlan").innerHTML='<text x="400" y="225" text-anchor="middle" class="planlabel">Pas de plan pour des murs isolés</text>';$("planInfo").textContent="Les murs isolés ne forment pas une pièce : aucun plan n’est dessiné. Leurs surfaces sont dans le résultat.";return}const r=buildPlan(walls,openings);$("floorPlan").innerHTML=r.markup;$("planInfo").textContent=r.info}
// Plan coté d’une pièce (SVG 800 × 460), utilisé à l’écran et dans l’export PDF.
function buildPlan(walls,openings){
 const segments=[],issues=[];let x=0,y=0,heading=0;const points=[{x,y}];
 walls.forEach((wall,i)=>{const length=readNumber(wall.length),turn=readNumber(wall.turn);if(!(length>0)){issues.push(`Mur ${i+1} : longueur à saisir`);return}if(turn===null)issues.push(`Mur ${i+1} : rotation manquante`);const a={x,y},r=heading*Math.PI/180;x+=length*Math.cos(r);y+=length*Math.sin(r);const b={x,y};segments.push({i,length,a,b});points.push(b);if(turn!==null)heading+=turn});
 if(!segments.length)return {markup:'<text x="400" y="225" text-anchor="middle" class="planlabel">Saisis la longueur du premier mur pour commencer le plan</text>',info:issues.join(" · ")||"Ajoute un mur et saisis sa longueur.",empty:true};
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),spanX=Math.max(.1,maxX-minX),spanY=Math.max(.1,maxY-minY),pad=82,scale=Math.min((800-pad*2)/spanX,(460-pad*2)/spanY),offsetX=(800-spanX*scale)/2,offsetY=(460-spanY*scale)/2,sx=v=>offsetX+(v-minX)*scale,sy=v=>460-offsetY-(v-minY)*scale;
 const screenPoints=points.map(p=>({x:sx(p.x),y:sy(p.y)}));let area2=0;for(let i=0;i<screenPoints.length-1;i++)area2+=screenPoints[i].x*screenPoints[i+1].y-screenPoints[i+1].x*screenPoints[i].y;const interiorSide=area2?Math.sign(area2):-1;let markup="",shownOpenings=0;
 segments.forEach(({i,length,a,b})=>{
  const ax=sx(a.x),ay=sy(a.y),bx=sx(b.x),by=sy(b.y),dx=bx-ax,dy=by-ay,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n,nx=-uy*interiorSide,ny=ux*interiorSide,mx=(ax+bx)/2+uy*interiorSide*20,my=(ay+by)/2-ux*interiorSide*20;
  const attached=openings.filter(o=>Number(o.wall)===i+1).map(o=>({o,start:readNumber(o.offset),width:readNumber(o.width)})).sort((p,q)=>(p.start??Infinity)-(q.start??Infinity));const cuts=[];let lastEnd=0;
  attached.forEach(({o,start,width})=>{if(start===null||width===null||start<0||!(width>0)||start+width>length+1e-7||start<lastEnd)return;cuts.push({o,start,end:start+width});lastEnd=start+width});
  let cursor=0;cuts.forEach(({o,start,end})=>{
   const p1={x:ax+ux*start*scale,y:ay+uy*start*scale},p2={x:ax+ux*end*scale,y:ay+uy*end*scale};if(start>cursor)markup+=`<line class="planwall" x1="${ax+ux*cursor*scale}" y1="${ay+uy*cursor*scale}" x2="${p1.x}" y2="${p1.y}"/>`;
   const pxWidth=(end-start)*scale,label=OPENING_TYPES.includes(o.type)&&o.type!=="Autre"?o.type:"Ouverture";
   if(o.type==="Porte"){const leafEnd={x:p1.x+nx*pxWidth,y:p1.y+ny*pxWidth},sweep=interiorSide>0?1:0;markup+=`<path class="planopening" d="M ${p2.x} ${p2.y} A ${pxWidth} ${pxWidth} 0 0 ${sweep} ${leafEnd.x} ${leafEnd.y}"/><line class="planopening" x1="${p1.x}" y1="${p1.y}" x2="${leafEnd.x}" y2="${leafEnd.y}"/>`}
   else if(o.type==="Fenêtre"||o.type==="Baie"){[-4,4].forEach(off=>markup+=`<line class="planopening-window" x1="${p1.x+nx*off}" y1="${p1.y+ny*off}" x2="${p2.x+nx*off}" y2="${p2.y+ny*off}"/>`);markup+=`<line class="planopening-window" x1="${p1.x+nx*7}" y1="${p1.y+ny*7}" x2="${p1.x-nx*7}" y2="${p1.y-ny*7}"/><line class="planopening-window" x1="${p2.x+nx*7}" y1="${p2.y+ny*7}" x2="${p2.x-nx*7}" y2="${p2.y-ny*7}"/>`}
   else markup+=`<line class="planopening" x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke-dasharray="4 3"/>`;
   markup+=`<text class="planopening-label" x="${(p1.x+p2.x)/2+nx*30}" y="${(p1.y+p2.y)/2+ny*30}" text-anchor="middle">${label} · ${fmt(end-start)} m</text>`;shownOpenings++;cursor=end
  });
  if(cursor<length)markup+=`<line class="planwall" x1="${ax+ux*cursor*scale}" y1="${ay+uy*cursor*scale}" x2="${bx}" y2="${by}"/>`;markup+=`<text class="planlabel" x="${mx}" y="${my}" text-anchor="middle">Mur ${i+1} · ${fmt(length)} m</text><circle class="planstart" cx="${ax}" cy="${ay}" r="4"/>`;
 });
 const last=segments[segments.length-1].b,first=segments[0].a,closure=Math.hypot(last.x-first.x,last.y-first.y);if(closure>.03)markup+=`<line class="plan-end" x1="${sx(last.x)}" y1="${sy(last.y)}" x2="${sx(first.x)}" y2="${sy(first.y)}"/>`;
 const vector=closureVector(walls),closureText=vector?`Fermeture : ${fmt(Math.hypot(vector.x,vector.y))} m d’écart.`:"Plan partiel : complète les rotations et longueurs manquantes.";const missingOpenings=Math.max(0,openings.length-shownOpenings);return {markup,info:[`${segments.length} mur(s) coté(s).`,`${shownOpenings} ouverture(s) affichée(s) sur le plan.`,missingOpenings?`${missingOpenings} ouverture(s) non affichée(s) : position non saisie, invalide ou chevauchante.`:"",closureText,...issues].filter(Boolean).join(" ")};
}
function captureRoom(){if(!rooms[activeRoom])return;rooms[activeRoom].name=$("roomName").value.trim()||`Pièce ${activeRoom+1}`;rooms[activeRoom].defaultHeight=$("defaultHeight").value;rooms[activeRoom].freeShape=isFreeShape();rooms[activeRoom].ceilingOpenings=$("ceilingOpenings").value;rooms[activeRoom].ceilingManual=$("ceilingManual").value;rooms[activeRoom].walls=walls;rooms[activeRoom].openings=openings}
// La liste ne montre que les pièces (onglets « Saisie des mesures » et « Plan ») ou que les groupes de murs isolés (onglet « Murs isolés »).
function renderRoomSelect(){const sel=$("roomSelect"),list=rooms.map((room,i)=>({room,i})).filter(x=>!!x.room.isolated===isIsolated());sel.replaceChildren(...list.map(({room,i})=>{const option=document.createElement("option");option.value=String(i);option.textContent=room.name||`Pièce ${i+1}`;return option}));sel.value=String(activeRoom);$("deleteRoom").disabled=!isIsolated()&&list.length<=1;const ps=$("planRoomSelect");ps.replaceChildren(...rooms.map((room,i)=>({room,i})).filter(x=>!x.room.isolated).map(({room,i})=>Object.assign(document.createElement("option"),{value:String(i),textContent:room.name||`Pièce ${i+1}`})));if(!rooms[activeRoom]?.isolated)ps.value=String(activeRoom);if(tcReady){tcRefreshScopeOptions();tcRefreshGroupSelect()}}
function showActiveRoom(){const room=rooms[activeRoom];if(!room)return;if(activeTab!=="areas"&&!!room.isolated!==isIsolated())setTabUI(room.isolated?"isolated":"walls");walls=room.walls;openings=room.openings;openWallDetails.clear();openOpeningDetails.clear();$("roomName").value=room.name;$("defaultHeight").value=shown(readNumber(room.defaultHeight));$("ceilingOpenings").value=shown(readNumber(room.ceilingOpenings));$("ceilingManual").value=room.ceilingManual??"";renderCeilingExtra(true);$("freeShape").checked=!!room.freeShape;applyIsolatedMode();$("activeRoomHeading").textContent=`${roomHeadingLabel()} — ${room.name}`;$("openingsHeading").textContent=`Ouvertures — ${room.name}`;$("resultHeading").textContent=`Résultat — ${room.name}`;renderRoomSelect();renderWalls();renderOpenings();calculate()}
const hasData=()=>walls.some(w=>readNumber(w.length)!==null)||openings.length>0;
$("roomName").addEventListener("input",()=>{captureRoom();renderRoomSelect();["activeRoomHeading","openingsHeading","resultHeading"].forEach((id,k)=>$(id).textContent=[roomHeadingLabel(),"Ouvertures","Résultat"][k]+" — "+rooms[activeRoom].name);schedulePersist()});
$("roomSelect").addEventListener("change",e=>{captureRoom();activeRoom=Math.max(0,Math.min(rooms.length-1,Number(e.target.value)||0));showActiveRoom()});
$("addRoom").onclick=()=>{captureRoom();if(isIsolated()){rooms.push(newIsolatedGroup());activeRoom=rooms.length-1;showActiveRoom();$("roomName").focus();return}rooms.push({id:Date.now()+Math.random(),name:`Pièce ${rooms.length+1}`,defaultHeight:$("defaultHeight").value,freeShape:false,walls:rectWalls(null,null),openings:[]});activeRoom=rooms.length-1;showActiveRoom()};
// Onglet « Murs isolés » : groupes de murs indépendants (room.isolated), sans sol, plafond, contour ni plan ; mêmes éditeurs de murs et d'ouvertures.
const isIsolated=()=>activeTab==="isolated";
const roomHeadingLabel=()=>isIsolated()?"Murs isolés":"Informations de la pièce";
const newIsolatedGroup=()=>{const n=rooms.filter(r=>r.isolated).length+1;return {id:Date.now()+Math.random(),name:`Murs isolés ${n}`,isolated:true,defaultHeight:"",freeShape:false,walls:[newWall()],openings:[]}};
function applyIsolatedMode(){const on=isIsolated();document.body.classList.toggle("isolated-mode",on);
 const txt={defaultHeightLabel:["Hauteur sous plafond (m)","Hauteur des murs (m)"],roomSelectLabel:["Pièce active","Groupe de murs"],roomNameLabel:["Nom de la pièce","Nom du groupe"],addRoom:["+ Ajouter une pièce","+ Nouveau groupe"],deleteRoom:["Supprimer la pièce","Supprimer le groupe"],resetRoom:["Réinitialiser la pièce","Réinitialiser le groupe"],wallHint:["Chaque mur prend la hauteur sous plafond de la pièce. Utilise « Hauteur » pour un mur plus bas, plus haut ou en rampant.","Murs indépendants, de pièces différentes si besoin. Chaque mur prend la hauteur ci-dessus ; utilise « Hauteur » pour un mur différent ou en rampant."]};
 for(const [id,v] of Object.entries(txt))$(id).textContent=v[on?1:0];
 $("roomSelect").setAttribute("aria-label",on?"Groupe de murs":"Pièce active");$("roomName").placeholder=on?"Ex. Mur bordeaux":"Ex. Séjour"}
function setTabUI(tab){activeTab=tab;document.querySelectorAll(".tab").forEach(item=>item.classList.toggle("active",item.dataset.tab===tab));$("wallPanel").classList.toggle("hidden",tab==="plan"||tab==="areas");$("planPanel").classList.toggle("hidden",tab!=="plan");$("areasPanel").classList.toggle("hidden",tab!=="areas");document.body.classList.toggle("areas-mode",tab==="areas")}
let lastRoomIndex=0,lastIsolatedIndex=null;
$("planRoomSelect").addEventListener("change",e=>{const i=Number(e.target.value);if(!rooms[i]||rooms[i].isolated)return;captureRoom();activeRoom=i;lastRoomIndex=i;showActiveRoom();renderFloorPlan()});
// Change d'onglet ; passer des pièces aux murs isolés (ou l'inverse) change l'élément actif.
// « Surfaces en m² » : onglet à part, il ne change ni la pièce ni le groupe de murs actifs.
function switchTab(tab){
 if(tab==="areas"){if(activeTab!=="areas"){captureRoom();setTabUI("areas");renderAreas()}}
 else{if(activeTab==="areas"){activeTab=rooms[activeRoom]?.isolated?"isolated":"walls"}switchMeasureTab(tab)}
 if(tcReady){tcRefreshScopeOptions();tcRefreshGroupSelect()}}
function switchMeasureTab(tab){
 const wasIso=isIsolated(),toIso=tab==="isolated";
 if(wasIso===toIso){setTabUI(tab);if(tab==="plan")renderFloorPlan();return}
 captureRoom();if(wasIso)lastIsolatedIndex=activeRoom;else lastRoomIndex=activeRoom;
 const want=toIso?lastIsolatedIndex:lastRoomIndex,ok=i=>i!==null&&rooms[i]&&!!rooms[i].isolated===toIso;
 let idx=ok(want)?want:rooms.findIndex(r=>!!r.isolated===toIso);
 if(idx<0){rooms.push(toIso?newIsolatedGroup():{id:Date.now()+Math.random(),name:`Pièce ${rooms.filter(r=>!r.isolated).length+1}`,defaultHeight:"",freeShape:false,walls:rectWalls(null,null),openings:[]});idx=rooms.length-1}
 setTabUI(tab);activeRoom=idx;showActiveRoom();if(tab==="plan")renderFloorPlan()}
$("duplicateRoom").onclick=()=>{captureRoom();const src=rooms[activeRoom];if(!src)return;const copy=JSON.parse(JSON.stringify(src));copy.id=Date.now()+Math.random();copy.name=`${src.name} (copie)`;rooms.splice(activeRoom+1,0,copy);activeRoom++;showActiveRoom();$("saveMsg").textContent=`Pièce « ${src.name} » dupliquée.`};
$("deleteRoom").onclick=()=>{const iso=isIsolated(),same=rooms.filter(r=>!!r.isolated===iso).length;if(!iso&&same<=1)return;const name=rooms[activeRoom].name;snapshot();rooms.splice(activeRoom,1);
 // reste sur le même onglet : élément voisin du même type, sinon nouveau groupe vide
 let idx=-1;for(let k=activeRoom-1;k>=0&&idx<0;k--)if(!!rooms[k].isolated===iso)idx=k;if(idx<0)idx=rooms.findIndex(r=>!!r.isolated===iso);if(idx<0){rooms.push(newIsolatedGroup());idx=rooms.length-1}
 activeRoom=idx;showActiveRoom();showUndo(`${iso?"Groupe":"Pièce"} « ${name} » supprimé${iso?"":"e"}.`)};
$("resetRoom").onclick=()=>{const name=rooms[activeRoom].name;snapshot();setTimeout(()=>showUndo(`Pièce « ${name} » réinitialisée.`),0);walls=isIsolated()?[newWall()]:rectWalls(null,null);openings=[];$("freeShape").checked=false;captureRoom();showActiveRoom()};
$("applyRect").onclick=()=>{const a=readNumber($("rectLength").value),b=readNumber($("rectWidth").value);if(!(a>0)||!(b>0)){alert("Saisis une longueur et une largeur positives.");return}const had=hasData();if(had){snapshot();setTimeout(()=>showUndo("Murs remplacés par une pièce rectangulaire."),0)}walls=rectWalls(a,b);openings=openings.filter(o=>o.wall>=1&&o.wall<=4);$("freeShape").checked=false;openWallDetails.clear();captureRoom();renderWalls();renderOpenings();calculate()};
function onWallEdit(e){const i=Number(e.target.dataset.i),key=e.target.dataset.k;if(!walls[i])return;
 if(key==="rampant"){walls[i].rampant=e.target.checked;if(!walls[i].rampant)walls[i].endHeight=null;openWallDetails.add(i);captureRoom();renderWalls();calculate();return}
 if(["length","startHeight","endHeight","turn"].includes(key)){walls[i][key]=readNumber(e.target.value);captureRoom();calculate()}}
$("walls").addEventListener("input",onWallEdit);$("walls").addEventListener("change",e=>{if(e.target.dataset.k==="rampant")return;onWallEdit(e);if(["startHeight","endHeight"].includes(e.target.dataset.k))renderWalls()});
$("walls").addEventListener("click",e=>{
 const t=e.target.closest("[data-wtoggle]");if(t){const i=Number(t.dataset.wtoggle);if(openWallDetails.has(i)&&!wallHasCustomHeight(walls[i]))openWallDetails.delete(i);else openWallDetails.add(i);renderWalls();return}
 const raw=e.target.dataset.remove;if(raw===undefined)return;const i=Number(raw),wallNumber=i+1,attached=openings.filter(o=>o.wall===wallNumber).length;snapshot();setTimeout(()=>showUndo(`Mur ${wallNumber}${attached?` et ${attached} ouverture(s)`:""} supprimé${attached?"s":""}.`),0);walls.splice(i,1);openWallDetails.clear();openings=openings.filter(o=>o.wall!==wallNumber).map(o=>({...o,wall:o.wall>wallNumber?o.wall-1:o.wall}));captureRoom();renderWalls();renderOpenings();calculate()});
$("addWall").onclick=()=>{walls.push(newWall());captureRoom();renderWalls();renderOpenings();calculate();const inputs=$("walls").querySelectorAll('[data-k="length"]');inputs[inputs.length-1]?.focus()};
$("ceilingOpenings").addEventListener("input",()=>{captureRoom();calculate()});
$("ceilingManual").addEventListener("input",()=>{captureRoom();calculate();schedulePersist()});
const CEIL_ROWS={slopes:{key:"ceilingSlopes",box:"ceilingSlopes",fields:[["width","Largeur (m)"],["run","Projection (m)"],["low","Hauteur basse (m)"],["high","Hauteur haute (m)"]]}};
function renderCeilingExtra(autoOpen){const room=rooms[activeRoom];if(!room)return;
 for(const kind of Object.keys(CEIL_ROWS)){const cfg=CEIL_ROWS[kind],list=room[cfg.key]||(room[cfg.key]=[]),box=$(cfg.box);box.replaceChildren();
  list.forEach((row,i)=>{const el=document.createElement("div");el.className="ceilrow";
   cfg.fields.forEach(([k,label])=>{const f=document.createElement("div");f.className="field";const l=document.createElement("label");l.textContent=label;const inp=document.createElement("input");inp.type="text";inp.inputMode="decimal";inp.autocomplete="off";inp.value=row[k]??"";inp.setAttribute("aria-label",`${label} — ${"pan"} ${i+1}`);inp.addEventListener("input",()=>{row[k]=inp.value;calculate();schedulePersist()});l.append(inp);f.append(l);el.append(f)});
   const rm=document.createElement("button");rm.type="button";rm.className="smallbtn danger";rm.textContent="Retirer";rm.setAttribute("aria-label",`Retirer ${"le pan"} ${i+1}`);rm.onclick=()=>{list.splice(i,1);renderCeilingExtra();calculate();schedulePersist()};el.append(rm);box.append(el)})}
 if(autoOpen)$("ceilingExtra").open=!!(room.ceilingManual||(room.ceilingSlopes||[]).length)}
$("addSlope").onclick=()=>{const r=rooms[activeRoom];(r.ceilingSlopes||(r.ceilingSlopes=[])).push({width:"",run:"",low:"",high:""});renderCeilingExtra();calculate();schedulePersist()};
$("freeShape").addEventListener("change",()=>{captureRoom();renderWalls();calculate()});
function onOpeningEdit(e){const i=Number(e.target.dataset.o),key=e.target.dataset.k;if(!openings[i]||!key)return;openings[i][key]=key==="type"?e.target.value:key==="wall"?Number(e.target.value):readNumber(e.target.value);
 if((key==="width"||key==="height")&&openings[i].preset&&e.type==="input"){openings[i].preset=false;captureRoom();calculate();const row=e.target.closest(".openingrow");row?.querySelector(".badge")?.closest(".details")?.remove();return}
 captureRoom();calculate()}
$("openings").addEventListener("input",onOpeningEdit);$("openings").addEventListener("change",onOpeningEdit);
$("openings").addEventListener("click",e=>{const t=e.target.closest("[data-otoggle]");if(t){const i=Number(t.dataset.otoggle);openOpeningDetails.has(i)?openOpeningDetails.delete(i):openOpeningDetails.add(i);renderOpenings();return}const i=e.target.dataset.oremove;if(i!==undefined){snapshot();setTimeout(()=>showUndo(`Ouverture ${Number(i)+1} supprimée.`),0);openings.splice(Number(i),1);openOpeningDetails.clear();captureRoom();renderOpenings();calculate()}});
$("presetChips").addEventListener("click",e=>{const b=e.target.closest("[data-preset]");if(!b||!walls.length)return;const p=OPENING_PRESETS[Number(b.dataset.preset)],wall=Math.min(walls.length,Math.max(1,Number($("presetWall").value)||1));openings.push({wall,type:p.type,width:p.width,height:p.height,offset:null,sill:null,preset:true});captureRoom();renderOpenings();calculate()});
$("addOpening").onclick=()=>{if(!walls.length){$("warnings").className="notice";$("warnings").textContent="Ajoute un mur avant de créer une ouverture.";return}openings.push({wall:Math.min(walls.length,Math.max(1,Number($("presetWall").value)||1)),type:"Porte",width:null,height:null,offset:null,sill:null,preset:false});captureRoom();renderOpenings();calculate();const inputs=$("openings").querySelectorAll('[data-k="width"]');inputs[inputs.length-1]?.focus()};
$("defaultHeight").addEventListener("input",()=>{captureRoom();renderWalls();calculate()});
document.querySelectorAll(".tab").forEach(button=>button.onclick=()=>switchTab(button.dataset.tab));
function roomState(){captureRoom();return {rooms:rooms.map(room=>({id:room.id,name:room.name,defaultHeight:room.defaultHeight,ceilingOpenings:room.ceilingOpenings??"",ceilingManual:room.ceilingManual??"",ceilingSlopes:room.ceilingSlopes??[],freeShape:!!room.freeShape,isolated:!!room.isolated,walls:room.walls,openings:room.openings})),activeRoom,areaRooms:areaRoomState(),activeArea}}
function applyState(input){if(input&&typeof input==="object")$("reportTitle").value=typeof input.reportTitle==="string"?input.reportTitle.slice(0,120):"";let list;const build=(raw,i,name,dh,free)=>{const clean=safeStoredState(raw),h=readNumber(dh);const w=normalizeWalls(clean.walls,h);return {id:raw.id??i+1,name:String(name??`Pièce ${i+1}`).slice(0,120)||`Pièce ${i+1}`,defaultHeight:String(dh??""),ceilingOpenings:String(raw.ceilingOpenings??"").slice(0,20),ceilingManual:String(raw.ceilingManual??"").slice(0,20),ceilingSlopes:cleanRows(raw.ceilingSlopes,["width","run","low","high"]),freeShape:free??w.some(x=>x.turn!==null&&Math.abs(x.turn-90)>EPS),isolated:!!raw.isolated,walls:w,openings:clean.openings}};
 if(Array.isArray(input?.rooms)){list=input.rooms.slice(0,50).map((room,i)=>{if(!room||typeof room!=="object")throw new Error("Pièce enregistrée invalide.");return build(room,i,room.name,room.defaultHeight,room.freeShape)})}
 else list=[build(input,0,input.roomName??"Pièce 1",input.defaultHeight,undefined)];
 if(!list.length)throw new Error("La sauvegarde ne contient aucune pièce.");rooms=list;activeRoom=Math.max(0,Math.min(rooms.length-1,Number(input.activeRoom)||0));showActiveRoom();areasApply(input)}
