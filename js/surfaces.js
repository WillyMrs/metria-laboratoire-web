/* MÉTRIA Web — onglet « Surfaces en m² » : pièces dont les surfaces sont connues (plan, métré existant, devis)
 * et saisies directement en m² (murs nets, plafond, sol). Données, calculs de consommation et liste d'achat
 * à part des autres onglets ; les surfaces ne sont pas recalculées et ne comptent pas dans le logement. */
let areaRooms=[],activeArea=0;
const newAreaRoom=()=>({id:Date.now()+Math.random(),name:`Pièce ${areaRooms.length+1}`,areas:true,wallsArea:null,ceilingArea:null,floorArea:null});
const AREA_FIELDS=[["areaWalls","wallsArea"],["areaCeiling","ceilingArea"],["areaFloor","floorArea"]];
function areaRoomState(){return areaRooms.map(r=>({id:r.id,name:r.name,areas:true,wallsArea:r.wallsArea,ceilingArea:r.ceilingArea,floorArea:r.floorArea}))}
function areasApply(input){
 const raw=Array.isArray(input?.areaRooms)?input.areaRooms.slice(0,50):[],num=v=>{const n=readNumber(v);return n!==null&&Math.abs(n)<=1e6?n:null};
 areaRooms=raw.filter(r=>r&&typeof r==="object").map((r,i)=>({id:r.id??Date.now()+i,name:String(r.name??`Pièce ${i+1}`).slice(0,120)||`Pièce ${i+1}`,areas:true,wallsArea:num(r.wallsArea),ceilingArea:num(r.ceilingArea),floorArea:num(r.floorArea)}));
 if(!areaRooms.length)areaRooms=[newAreaRoom()];
 activeArea=Math.max(0,Math.min(areaRooms.length-1,Number(input?.activeArea)||0));renderAreas()}
function renderAreaSelect(){const sel=$("areaSelect");sel.replaceChildren(...areaRooms.map((x,i)=>Object.assign(document.createElement("option"),{value:String(i),textContent:x.name})));sel.value=String(activeArea);$("deleteArea").disabled=areaRooms.length<=1}
function renderAreaSummary(){const r=areaRooms[activeArea];if(!r)return;const f=v=>v===null?"non saisi":fmt(v)+" m²",neg=AREA_FIELDS.some(([,k])=>r[k]!==null&&r[k]<0);
 $("areaSummary").className="notice"+(neg?" error":"");$("areaSummary").textContent=neg?"Une surface est négative : corrige la saisie.":`${r.name} : murs ${f(r.wallsArea)} · plafond ${f(r.ceilingArea)} · sol ${f(r.floorArea)}. Surfaces reprises telles quelles (non recalculées) : vérifie-les avant achat.`}
function renderAreas(){const r=areaRooms[activeArea];if(!r)return;renderAreaSelect();$("areaName").value=r.name;AREA_FIELDS.forEach(([id,k])=>$(id).value=shown(r[k]));renderAreaSummary()}
function areasChanged(){renderAreaSummary();if(tcReady){tcRefreshScopeOptions();tcCalculate()}schedulePersist()}
(function areasInit(){
 $("areaName").addEventListener("input",e=>{const r=areaRooms[activeArea];if(!r)return;r.name=e.target.value.trim()||`Pièce ${activeArea+1}`;renderAreaSelect();areasChanged()});
 AREA_FIELDS.forEach(([id,k])=>$(id).addEventListener("input",e=>{const r=areaRooms[activeArea];if(!r)return;r[k]=readNumber(e.target.value);areasChanged()}));
 $("areaSelect").addEventListener("change",e=>{activeArea=Math.max(0,Math.min(areaRooms.length-1,Number(e.target.value)||0));renderAreas();schedulePersist()});
 $("addArea").onclick=()=>{areaRooms.push(newAreaRoom());activeArea=areaRooms.length-1;renderAreas();areasChanged();$("areaName").focus()};
 $("duplicateArea").onclick=()=>{const src=areaRooms[activeArea];if(!src)return;areaRooms.splice(activeArea+1,0,{...src,id:Date.now()+Math.random(),name:`${src.name} (copie)`});activeArea++;renderAreas();areasChanged()};
 $("deleteArea").onclick=()=>{if(areaRooms.length<=1)return;const name=areaRooms[activeArea].name;snapshot();areaRooms.splice(activeArea,1);activeArea=Math.max(0,activeArea-1);renderAreas();areasChanged();showUndo(`Pièce « ${name} » supprimée.`)};
 areaRooms=[newAreaRoom()];renderAreas();
})();
