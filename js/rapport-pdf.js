/* MÉTRIA Web — rapport (HTML et PDF vectoriel jsPDF). Script classique : partage la portée globale avec les autres fichiers de js/ (ordre de chargement : voir index.html). */
// ---- Sauvegarde : export / import d'un fichier ----
// ---- Export PDF : document imprimable (relevé, plans, calculs, liste d'achat) ----
// ---- Rapport : modèle unique, rendu HTML (impression) et PDF vectoriel (jsPDF) ----
function reportModel(){
 captureRoom();tcCapture();
 const title=$("reportTitle").value.trim()||"Relevé MÉTRIA",now=new Date();
 const date=now.toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});
 const m2=v=>v===null||v===undefined?"—":fmt(v)+" m²",h=v=>v===null||v===undefined?"—":fmt(v)+" m",ml=v=>v===null||v===undefined?"—":fmt(v)+" m";
 const statusLabel={complete:"Complet",partial:"Provisoire (données manquantes)",invalid:"Invalide (données incohérentes)"};
 const blocks=[];const B=b=>blocks.push(b);
 B({type:"warn",text:"Surfaces et quantités indicatives, calculées à partir des mesures saisies, sans coefficient de perte"+(tcGroups.some(g=>tcComputeGroup(g).result.loss)?" sauf les pertes choisies et indiquées par calcul":"")+". À vérifier sur place avant tout achat ou devis."});
 const per=rooms.filter(r=>!(r.isolated&&!r.walls.some(w=>readNumber(w.length)!==null)&&!r.openings.length)).map(r=>({r,s:MetriaCore.roomSurfaces(r)}));
 const sumOf=get=>{const vals=per.map(get);return {v:vals.reduce((a,b)=>a+(b??0),0),partial:vals.some(v=>v===null)}};
 const tot=(x,u)=>x.partial?(x.v?fmt(x.v)+" "+u+" (partiel)":"—"):fmt(x.v)+" "+u;
 B({type:"h2",text:"Synthèse du logement"});
 B({type:"table",head:["Pièce","Murs (nets)","Sol","Plafond","Plinthes","Statut"],align:["l","r","r","r","r","l"],widths:[3,2,1.6,1.6,1.6,2.6],
  rows:per.map(({r,s})=>[r.name+(s.isolated?" (murs isolés)":""),s.walls.status==="complete"?m2(s.walls.net):"—",s.isolated?"—":m2(s.floor),s.isolated?"—":m2(s.ceiling),ml(s.annexes.skirting),statusLabel[s.walls.status]]),
  total:[per.some(x=>x.s.isolated)?"Total logement (hors murs isolés)":"Total",tot(sumOf(x=>x.s.isolated?undefined:x.s.walls.status==="complete"?x.s.walls.net:null),"m²"),tot(sumOf(x=>x.s.isolated?undefined:x.s.floor),"m²"),tot(sumOf(x=>x.s.isolated?undefined:x.s.ceiling),"m²"),tot(sumOf(x=>x.s.isolated?undefined:x.s.annexes.skirting),"m"),""]});
 per.forEach(({r,s})=>{
  const roomH=readNumber(r.defaultHeight),plan=r.isolated?{empty:true}:buildPlan(r.walls,r.openings);
  B({type:"h2",text:r.name,newRoom:true});
  B({type:"sub",text:`${r.isolated?"Murs isolés (sans sol, plafond ni plan) · Hauteur des murs":"Hauteur sous plafond"} : ${h(roomH)} · ${r.walls.length} mur(s) · ${r.openings.length} ouverture(s)`});
  if(!plan.empty)B({type:"plan",markup:plan.markup,info:plan.info});
  B({type:"table",head:["Mur","Longueur","Hauteur","Forme","Brute","Ouvertures","Nette"],align:["l","r","r","l","r","r","r"],widths:[1,1.6,1.9,2.2,1.6,1.7,1.6],
   rows:s.walls.walls.map(w=>[String(w.n),h(w.L),w.h0===null?"—":Math.abs((w.h1??w.h0)-w.h0)<1e-9?h(w.h0):fmt(w.h0)+" → "+h(w.h1),w.shape,m2(w.gross),w.count?"− "+m2(w.deduct):"—",m2(w.net)]),
   total:["Total murs","","","",m2(s.walls.gross),"− "+m2(s.walls.deduct),s.walls.status==="complete"?m2(s.walls.net):"Incomplet"]});
  if(r.openings.length)B({type:"table",head:["N°","Type","Mur","L × H","Position / appui","Remarque"],align:["l","l","l","r","r","l"],widths:[0.8,1.6,0.9,2.2,2.2,4],
   rows:r.openings.map((o,i)=>{const issue=s.walls.issues.find(t=>t.startsWith(`Ouverture ${i+1} :`));const extra=[readNumber(o.reveal)!==null?"embrasure "+fmt(readNumber(o.reveal))+" m":"",o.type==="Porte"&&Number(o.paintFaces)>0?`à peindre (${o.paintFaces} face${Number(o.paintFaces)>1?"s":""})`:""].filter(Boolean).join(", ");return [String(i+1),o.type,String(o.wall),o.width===null||o.height===null?"—":fmt(o.width)+" × "+fmt(o.height)+" m",`${o.offset===null||o.offset===undefined?"—":h(o.offset)} / ${o.sill===null||o.sill===undefined?"—":h(o.sill)}`,[issue?issue.replace(/^Ouverture \d+ : /,""):o.preset?"Dimensions types, à vérifier":"",extra].filter(Boolean).join(" ; ")]})});
  const ax=s.annexes;
  if(!r.isolated)B({type:"sub",text:`Sol : ${s.floor!==null?m2(s.floor):"non calculable"} · Plafond : ${s.ceiling!==null?m2(s.ceiling):"non calculable"}${s.ceilingReason||s.floorReason?" — "+(s.ceilingReason||s.floorReason):""}`});
  const cd=s.ceilingDetail,pans=(r.ceilingSlopes||[]).filter(q=>Object.values(q).some(v=>String(v??"").trim()!==""));
  if(r.isolated){}else if(cd.manual)B({type:"sub",text:"Plafond : surface saisie, elle remplace le calcul (ouvertures et pans ignorés)."});
  else{
   if(pans.length)B({type:"table",head:["Pan","Largeur","Projection","Hauteurs basse / haute","Surface inclinée"],align:["l","r","r","r","r"],widths:[1,1.8,1.8,3.4,2.4],
    rows:pans.map((q,i)=>{const w=readNumber(q.width),ru=readNumber(q.run),lo=readNumber(q.low),hi=readNumber(q.high),ok=[w,ru,lo,hi].every(v=>v!==null)&&w>0&&ru>0&&lo>=0&&hi>=0;return [String(i+1),h(w),h(ru),`${h(lo)} / ${h(hi)}`,ok?m2(w*Math.hypot(ru,hi-lo)):"incomplet"]})});
   if(cd.slopeCount&&cd.slopeExtra!==null)B({type:"sub",text:`Plafond = sol ${cd.slopeExtra>=0?"+":"−"} ${m2(Math.abs(cd.slopeExtra))} de pente (${cd.slopeCount} pan${cd.slopeCount>1?"s":""} : surface inclinée à la place de la projection au sol)${cd.deduct>0?" − "+m2(cd.deduct)+" d’ouvertures de plafond":""}.`});
   else if(cd.deduct>0&&s.ceiling!==null)B({type:"sub",text:`Plafond = sol − ${m2(cd.deduct)} d’ouvertures de plafond.`});
  }
  B({type:"sub",text:`Périmètre : ${ax.perimeter===null?"incomplet":ml(ax.perimeter)} · Plinthes : ${ml(ax.skirting)}${ax.revealCount?" · Embrasures : "+m2(ax.reveals):""}${ax.doorCount?" · Portes à peindre : "+m2(ax.doorLeaves)+" · Huisseries : "+ml(ax.doorFrames):""}${ax.partial?" (provisoire)":""}`});
  const alerts=[...s.walls.issues,...s.walls.notes,...ax.notes];
  if(alerts.length)B({type:"alerts",items:alerts});
 });
 const areaList=areaRooms.filter(r=>["wallsArea","ceilingArea","floorArea"].some(k=>r[k]!==null));
 if(areaList.length){B({type:"h2",text:"Pièces saisies en m²"});B({type:"sub",text:"Surfaces saisies directement (plan, métré existant), non recalculées ; hors total du logement."});B({type:"table",head:["Pièce","Murs (nets)","Plafond","Sol"],align:["l","r","r","r"],widths:[3,2,2,2],rows:areaList.map(r=>[r.name,r.wallsArea===null?"—":m2(r.wallsArea),r.ceilingArea===null?"—":m2(r.ceilingArea),r.floorArea===null?"—":m2(r.floorArea)])})}
 const computed=tcGroups.map((g,i)=>{const {product,result}=tcComputeGroup(g);return {g,i,product,result}});
 B({type:"h2",text:"Calculs de consommation"});
 B({type:"table",head:["Calcul","Produit","Surface","Consommation","Fiabilité"],align:["l","l","l","r","l"],widths:[0.9,3.2,2.6,3,2.6],
  rows:computed.map(({g,i,product,result:r})=>[String(i+1),(product?product.name+" — "+product.manufacturer:"Saisie manuelle")+(g.tcSupport?"\nSupport : "+g.tcSupport:""),r.state==="ok"?m2(r.area)+"\n"+r.areaLabel:"—",r.state==="ok"?fmt(r.required)+" "+r.unit+"\n"+r.formula:"—",r.state==="ok"?(r.reliable?"Sourcée et datée ("+g.tcSourceDate+")":"Donnée de test : "+r.reasons.join(", ")):(r.state==="waiting"?"Non renseigné":"Non calculé : "+r.message)])});
 const list=MetriaCore.shoppingList(computed.map(({g,i,product,result})=>({group:{...g,label:tcGroupLabel(g,i),product:g.tcProduct||null,packs:g.tcPacks,prices:g.tcPrices},result,productName:product?product.name:"Saisie manuelle"})));
 B({type:"h2",text:"Liste d’achat"});
 if(list.lines.length)B({type:"table",head:["Produit","Besoin","À acheter","Reliquat","Coût TTC"],align:["l","r","l","r","r"],widths:[3.4,1.7,3.6,1.6,1.8],
  rows:list.lines.map(l=>{const plan=l.plan&&!l.plan.tooLarge?l.plan:null;return [l.productName+(l.groups.length>1?` (${l.groups.length} calculs)`:"")+(l.reliable?"":" — donnée de test")+(l.parts.length>1?"\nDétail : "+l.parts.map(x=>`${fmt(x.required)} ${l.unit} (${x.label})`).join(" + "):""),`${fmt(l.required)} ${l.unit}`,plan?plan.lines.map(x=>`${x.count} × ${x.p.label}`).join(" + "):"formats à renseigner",plan?fmt(plan.surplus)+" "+l.unit:"—",plan&&plan.ttc!==null?fmt(plan.ttc)+" €":"—"]}),
  total:["Total matière indicatif (TTC, non ferme)"+(list.total.complete?"":" — partiel"),"","","",list.total.pricedLines?fmt(list.total.ttc)+" €":"—"]});
 else B({type:"p",text:"Aucun calcul abouti."});
 const notes=[];
 if(list.total.pricedLines<list.total.lines)notes.push(`${list.total.lines-list.total.pricedLines} produit(s) sans prix TTC complet, non compté(s) dans le total.`);
 list.skipped.forEach(x=>notes.push(`${x.group.label} : non calculé (${x.message})`));
 if(notes.length)B({type:"alerts",items:notes});
 const used=[...new Set(tcGroups.map(g=>g.tcProduct).filter(Boolean))].map(id=>tcCatalog.find(p=>p.id===id)).filter(Boolean);
 if(used.length){B({type:"h2",text:"Sources des données produits"});B({type:"sources",items:used.map(p=>{const pr=tcPriceCatalog[p.id];return {name:p.name,text:` (${p.manufacturer}) : fiche ${p.source}${p.checkedAt?", contrôlée le "+p.checkedAt:""}.${pr?" Prix relevés le "+pr.date+" : "+pr.sources.map(s=>s.label).join(" ; ")+".":""}`}})})}
 return {title,date,generated:`Document généré par MÉTRIA Web V56 le ${now.toLocaleString("fr-FR")}. Prix variables selon le vendeur ; hors main-d’œuvre.`,blocks};
}
function renderReportHtml(m){
 const cell=t=>esc(t).replace(/\n/g,"<br><span class=r-small>").replace(/(<br><span class=r-small>[^<]*)/g,"$1</span>");
 let html=`<div class="r-head"><div class="r-brand">MÉTRIA</div><div><h1>${esc(m.title)}</h1><p>Relevé et liste d’achat — ${esc(m.date)}</p></div></div>`;
 for(const b of m.blocks){
  if(b.type==="warn")html+=`<p class="r-warn">${esc(b.text)}</p>`;
  else if(b.type==="h2")html+=`<h2>${esc(b.text)}</h2>`;
  else if(b.type==="sub"||b.type==="p")html+=`<p class="r-sub">${esc(b.text)}</p>`;
  else if(b.type==="plan")html+=`<div class="r-plan"><svg viewBox="0 0 800 460" xmlns="http://www.w3.org/2000/svg">${b.markup}</svg><p class="r-small">${esc(b.info)}</p></div>`;
  else if(b.type==="table"){const td=(t,k)=>`<td${b.align[k]==="r"?' class="n"':""}>${cell(t)}</td>`;html+=`<table><thead><tr>${b.head.map((t,k)=>`<th${b.align[k]==="r"?' class="n"':""}>${esc(t)}</th>`).join("")}</tr></thead><tbody>${b.rows.map(r=>`<tr>${r.map(td).join("")}</tr>`).join("")}${b.total?`<tr class="r-total">${b.total.map(td).join("")}</tr>`:""}</tbody></table>`}
  else if(b.type==="alerts")html+=`<ul class="r-alerts">${b.items.map(a=>`<li>${esc(a)}</li>`).join("")}</ul>`;
  else if(b.type==="sources")html+=`<ul class="r-sources">${b.items.map(s=>`<li><b>${esc(s.name)}</b>${esc(s.text)}</li>`).join("")}</ul>`;
 }
 return html+`<p class="r-foot">${esc(m.generated)}</p>`;
}
function buildReport(){const m=reportModel();$("report").innerHTML=renderReportHtml(m);return m.title}
const loadScript=src=>new Promise((ok,ko)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>ko(new Error("module "+src+" indisponible"));document.head.append(s)});
// Texte compatible avec les polices standard du PDF (WinAnsi).
const pdfText=t=>String(t??"").replace(/[  ]/g," ").replace(/−/g,"-").replace(/→/g,"->").replace(/[✓✔]/g,"").replace(/[⚠]/g,"!").replace(/[^\x00-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g,"?");
function drawPlan(pdf,markup,x0,y0,w){
 const k=w/800,doc=new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`,"image/svg+xml");
 const P=(x,y)=>[x0+Number(x)*k,y0+Number(y)*k];
 const style=cls=>cls==="planwall"?{c:[118,85,184],w:0.75}:cls==="plan-end"?{c:[183,165,218],w:0.25,dash:[1.2,1.2]}:cls==="planopening-window"?{c:[22,133,107],w:0.45}:{c:[22,133,107],w:0.7};
 const els=[...doc.documentElement.children];els.sort((p,q)=>(p.tagName==="text")-(q.tagName==="text"));
 for(const el of els){
  const cls=el.getAttribute("class")||"";
  if(el.tagName==="line"){const st=style(cls);pdf.setDrawColor(...st.c);pdf.setLineWidth(st.w);pdf.setLineDashPattern(st.dash||(el.getAttribute("stroke-dasharray")?[1,0.8]:[]),0);const [a,b]=P(el.getAttribute("x1"),el.getAttribute("y1")),[c,d]=P(el.getAttribute("x2"),el.getAttribute("y2"));pdf.line(a,b,c,d)}
  else if(el.tagName==="path"){
   const n=(el.getAttribute("d")||"").match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/gi)?.map(Number)||[];if(n.length<9)continue;
   const [x1,y1,r,,,fA,fS,x2,y2]=n,hx=(x1-x2)/2,hy=(y1-y2)/2,sign=fA!==fS?1:-1,num=Math.max(0,r*r*r*r-r*r*hy*hy-r*r*hx*hx),den=r*r*hy*hy+r*r*hx*hx||1,coef=sign*Math.sqrt(num/den);
   const cx=coef*hy+(x1+x2)/2,cy=-coef*hx+(y1+y2)/2;let t1=Math.atan2(y1-cy,x1-cx),dt=Math.atan2(y2-cy,x2-cx)-t1;if(!fS&&dt>0)dt-=2*Math.PI;if(fS&&dt<0)dt+=2*Math.PI;
   const st=style(cls);pdf.setDrawColor(...st.c);pdf.setLineWidth(st.w);pdf.setLineDashPattern([],0);
   let prev=P(x1,y1);for(let s=1;s<=20;s++){const a=t1+dt*s/20,pt=P(cx+r*Math.cos(a),cy+r*Math.sin(a));pdf.line(prev[0],prev[1],pt[0],pt[1]);prev=pt}
  }
  else if(el.tagName==="circle"){const [a,b]=P(el.getAttribute("cx"),el.getAttribute("cy"));pdf.setFillColor(48,32,79);pdf.circle(a,b,0.7,"F")}
  else if(el.tagName==="text"){const [a,b]=P(el.getAttribute("x"),el.getAttribute("y"));pdf.setFont("helvetica","bold");pdf.setFontSize(cls==="planopening-label"?6.5:7.5);pdf.setTextColor(...(cls==="planopening-label"?[18,107,86]:[48,32,79]));const txt=pdfText(el.textContent),tw=pdf.getTextWidth(txt),mid=el.getAttribute("text-anchor")==="middle",fsz=pdf.getFontSize()*0.353;pdf.setFillColor(255,255,255);pdf.rect((mid?a-tw/2:a)-0.6,b-fsz*0.85,tw+1.2,fsz*1.1,"F");pdf.text(txt,a,b,{align:mid?"center":"left"})}
 }
 pdf.setLineDashPattern([],0);
}
async function makeVectorPdf(m){
 await loadScript("vendor/jspdf-2.5.1.umd.min.js");
 const {jsPDF}=window.jspdf,pdf=new jsPDF({unit:"mm",format:"a4",compress:true});
 const L=14,R=196,W=R-L,BOTTOM=282,PURPLE=[48,32,79],ACCENT=[118,85,184];let y=14;
 const ensure=hgt=>{if(y+hgt>BOTTOM){pdf.addPage();y=16;return true}return false};
 const para=(t,{size=8.5,color=[60,60,60],bold=false,indent=0,gap=1.2}={})=>{pdf.setFont("helvetica",bold?"bold":"normal");pdf.setFontSize(size);pdf.setTextColor(...color);const lines=pdf.splitTextToSize(pdfText(t),W-indent),lh=size*0.42;ensure(lines.length*lh);lines.forEach(line=>{ensure(lh);pdf.text(line,L+indent,y+lh*0.8);y+=lh});y+=gap};
 // En-tête
 pdf.setFillColor(...PURPLE);pdf.roundedRect(L,y,26,10,1.5,1.5,"F");pdf.setFont("helvetica","bold");pdf.setFontSize(9);pdf.setTextColor(255);pdf.text("MÉTRIA",L+13,y+6.4,{align:"center"});
 pdf.setTextColor(...PURPLE);pdf.setFontSize(15);pdf.text(pdfText(m.title),L+31,y+5);pdf.setFont("helvetica","normal");pdf.setFontSize(8.5);pdf.setTextColor(110);pdf.text(pdfText("Relevé et liste d’achat — "+m.date),L+31,y+9.5);
 y+=13;pdf.setDrawColor(...PURPLE);pdf.setLineWidth(0.8);pdf.line(L,y,R,y);y+=4;
 for(const b of m.blocks){
  if(b.type==="warn"){pdf.setFont("helvetica","normal");pdf.setFontSize(8.5);const lines=pdf.splitTextToSize(pdfText(b.text),W-6),hh=lines.length*3.6+3;ensure(hh);pdf.setFillColor(255,247,232);pdf.rect(L,y,W,hh,"F");pdf.setFillColor(192,138,30);pdf.rect(L,y,0.9,hh,"F");pdf.setTextColor(118,82,13);lines.forEach((l,i)=>pdf.text(l,L+4,y+4+i*3.6));y+=hh+3}
  else if(b.type==="h2"){if(ensure(b.newRoom?60:16)===false)y+=2;pdf.setFont("helvetica","bold");pdf.setFontSize(12);pdf.setTextColor(...PURPLE);pdf.text(pdfText(b.text),L,y+4);y+=7}
  else if(b.type==="sub"||b.type==="p")para(b.text,{size:8.3,color:[85,85,85]});
  else if(b.type==="plan"){const ph=W*460/800;ensure(ph+8);pdf.setDrawColor(225,221,233);pdf.setLineWidth(0.3);pdf.roundedRect(L,y,W,ph,1.5,1.5,"S");drawPlan(pdf,b.markup,L,y,W);y+=ph+1.5;para(b.info,{size:7,color:[110,110,110]})}
  else if(b.type==="alerts"||b.type==="sources"){for(const it of b.items){const text=typeof it==="string"?it:it.name+it.text;pdf.setFont("helvetica","normal");pdf.setFontSize(7.8);const lines=pdf.splitTextToSize(pdfText(text),W-5),lh=3.3;ensure(lines.length*lh+1);pdf.setTextColor(...(b.type==="alerts"?[118,82,13]:[70,70,70]));pdf.text("•",L+1,y+2.6);lines.forEach((l,i)=>pdf.text(l,L+4,y+2.6+i*lh));y+=lines.length*lh+1}y+=2}
  else if(b.type==="table"){
   const tw=b.widths.reduce((a,c)=>a+c,0),cw=b.widths.map(c=>c/tw*W),pad=1.3,fs=7.6,lh=3.2;
   // Cellules : texte principal, puis précisions (après un saut de ligne) en plus petit et en gris ; cellules vides d'un total fusionnées.
   const layout=(r,bold)=>{const cells=[];r.forEach((t,k)=>{if(bold&&k>0&&t===""&&cells.length&&cells[cells.length-1].mergeable){cells[cells.length-1].w+=cw[k];return}cells.push({t,k,w:cw[k],mergeable:bold&&k===0})});
    return cells.map(c=>{const parts=String(c.t??"").split("\n");const lines=[];parts.forEach((part,pi)=>{pdf.setFont("helvetica",bold&&pi===0?"bold":"normal");pdf.setFontSize(pi?fs-0.8:fs);pdf.splitTextToSize(pdfText(part),c.w-2*pad).forEach(l=>lines.push({l,sec:pi>0}))});return {...c,lines}})};
   const height=(r,bold)=>Math.max(...layout(r,bold).map(c=>c.lines.length))*lh+2*pad-0.6;
   const drawRow=(r,{head=false,total=false,keep=0}={})=>{const bold=head||total,cells=layout(r,bold),hh=Math.max(...cells.map(c=>c.lines.length))*lh+2*pad-0.6;
    if(y+hh+keep>BOTTOM){pdf.addPage();y=16;if(!head)drawRow(b.head,{head:true})}
    if(bold){pdf.setFillColor(...(head?[241,238,247]:[250,249,252]));pdf.rect(L,y,W,hh,"F")}
    let x=L;cells.forEach(c=>{const right=b.align[c.k]==="r"&&!(total&&c.mergeable);c.lines.forEach((ln,j)=>{pdf.setFont("helvetica",bold&&!ln.sec?"bold":"normal");pdf.setFontSize(ln.sec?fs-0.8:fs);pdf.setTextColor(...(head?PURPLE:ln.sec?[110,110,110]:[34,34,34]));pdf.text(ln.l,right?x+c.w-pad:x+pad,y+pad+lh*0.75+j*lh,{align:right?"right":"left"})});
     pdf.setDrawColor(207,202,217);pdf.setLineWidth(0.2);pdf.rect(x,y,c.w,hh,"S");x+=c.w});y+=hh};
   ensure(14);drawRow(b.head,{head:true});
   b.rows.forEach((r,ri)=>drawRow(r,{keep:ri===b.rows.length-1&&b.total?height(b.total,true):0}));
   if(b.total)drawRow(b.total,{total:true});y+=3;
  }
 }
 para(m.generated,{size:7,color:[130,130,130]});
 const n=pdf.getNumberOfPages();for(let i=1;i<=n;i++){pdf.setPage(i);pdf.setFont("helvetica","normal");pdf.setFontSize(7);pdf.setTextColor(150);pdf.text(pdfText(`${m.title} — page ${i} / ${n}`),105,291,{align:"center"})}
 const name=`METRIA - ${m.title.normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^\w .,()'-]/g," ").replace(/\s+/g," ").trim()||"Releve"} - ${new Date().toISOString().slice(0,10)}.pdf`;
 return {file:new File([pdf.output("blob")],name,{type:"application/pdf"}),pages:n};
}
async function makePdfFile(){return makeVectorPdf(reportModel())}
let pendingPdf=null;
async function sharePdf(file){await navigator.share({files:[file],title:file.name})}
$("exportPdf").onclick=async()=>{
 const btn=$("exportPdf"),msg=$("pdfMsg");btn.disabled=true;$("sharePdf").classList.add("hidden");pendingPdf=null;msg.textContent="Préparation du PDF…";
 try{
  const {file,pages}=await makePdfFile();
  if(navigator.canShare&&navigator.canShare({files:[file]})){
   try{await sharePdf(file);msg.textContent=`PDF prêt (${pages} page(s)).`}
   catch(e){
    if(e&&e.name==="AbortError")msg.textContent="Partage annulé.";
    else{pendingPdf=file;$("sharePdf").classList.remove("hidden");msg.textContent=`PDF prêt (${pages} page(s)) : touche « Partager / enregistrer le PDF ».`}
   }
  }else{
   const a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
   msg.textContent=`PDF téléchargé : ${file.name} (${pages} page(s)).`;
  }
 }catch(e){msg.textContent="Export impossible : "+(e?.message||"erreur inconnue")+". Sur PC, tu peux aussi utiliser l’impression du navigateur (Ctrl+P)."}
 finally{btn.disabled=false;$("report").replaceChildren()}
};
$("sharePdf").onclick=async()=>{if(!pendingPdf)return;try{await sharePdf(pendingPdf);$("pdfMsg").textContent="PDF partagé.";$("sharePdf").classList.add("hidden");pendingPdf=null}catch(e){$("pdfMsg").textContent=e&&e.name==="AbortError"?"Partage annulé.":"Partage impossible : "+(e?.message||"erreur inconnue")}};
window.addEventListener("beforeprint",()=>{if(!$("report").childElementCount)buildReport()});
window.addEventListener("afterprint",()=>{$("report").replaceChildren()});
