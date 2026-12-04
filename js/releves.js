/* MÉTRIA Web — relevés multiples, export / import, rappel de sauvegarde et annulation. Script classique : partage la portée globale avec les autres fichiers de js/ (ordre de chargement : voir index.html). */
// ---- Plusieurs relevés (un logement ou un chantier par relevé), sauvegarde et rappel d'export ----
const PROJECTS_KEY="metria-releves-v1",projectKey=id=>"metria-releve-"+id;
let projects={current:null,list:[]},lastExportAt=null;
const newProjectId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const emptyState=name=>({reportTitle:name,rooms:[{id:1,name:"Pièce 1",defaultHeight:"2.5",freeShape:false,walls:rectWalls(null,null),openings:[]}],activeRoom:0,tc:null,lastExportAt:null});
function fullState(){tcCapture();return {app:"metria-web",format:3,version:22,savedAt:new Date().toISOString(),reportTitle:$("reportTitle").value,lastExportAt,...roomState(),tc:{groups:tcGroups,active:tcActive}}}
function saveIndex(){localStorage.setItem(PROJECTS_KEY,JSON.stringify(projects))}
function persist(){
 if(!projects.current)return;
 try{
  const state=fullState();localStorage.setItem(projectKey(projects.current),JSON.stringify(state));
  const entry=projects.list.find(p=>p.id===projects.current);if(entry){entry.name=state.reportTitle.trim()||"Relevé sans nom";entry.updatedAt=state.savedAt}
  saveIndex();renderProjectSelect();updateBackupStatus();
  $("autosave").textContent="Enregistré automatiquement sur cet appareil à "+new Date().toLocaleTimeString("fr-FR")+".";
 }catch{$("saveMsg").textContent="Enregistrement local impossible (navigation privée ou espace saturé) : exporte une sauvegarde pour ne pas perdre tes données."}
}
function flushPersist(){clearTimeout(persistTimer);if(persistReady)persist()}
function renderProjectSelect(){
 const sel=$("projectSelect");sel.replaceChildren(...projects.list.map(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=p.name||"Relevé sans nom";return o}));
 sel.value=projects.current||"";$("deleteProject").disabled=false;
}
function applyProjectState(data){applyState(data);tcLoadGroups(data.tc);lastExportAt=typeof data.lastExportAt==="string"?data.lastExportAt:null;tcCalculate()}
function loadProject(id){
 const raw=storageGet(projectKey(id));let msg="";
 persistReady=false;
 try{applyProjectState(raw?JSON.parse(raw):emptyState(projects.list.find(p=>p.id===id)?.name||"Relevé"))}
 catch(e){applyProjectState(emptyState("Relevé récupéré"));msg="Relevé illisible ("+(e?.message||"format inconnu")+") : il a été réinitialisé."}
 projects.current=id;persistReady=true;persist();if(msg)$("saveMsg").textContent=msg;
}
function addProject(state,name){const id=newProjectId();state.reportTitle=name;projects.list.push({id,name,updatedAt:new Date().toISOString()});localStorage.setItem(projectKey(id),JSON.stringify(state));saveIndex();return id}
function nextProjectName(base="Relevé"){let n=projects.list.length+1;while(projects.list.some(p=>p.name===`${base} ${n}`))n++;return `${base} ${n}`}
$("projectSelect").addEventListener("change",e=>{const id=e.target.value;flushPersist();loadProject(id);$("saveMsg").textContent=`Relevé « ${currentName()} » ouvert.`});
const currentName=()=>$("reportTitle").value.trim()||"Relevé sans nom";
$("newProject").onclick=()=>{flushPersist();try{const id=addProject(emptyState(""),nextProjectName());loadProject(id);$("reportTitle").focus();$("reportTitle").select();$("saveMsg").textContent="Nouveau relevé créé : donne-lui un nom."}catch{$("saveMsg").textContent="Création impossible : stockage local indisponible."}};
$("duplicateProject").onclick=()=>{flushPersist();try{const st=fullState();st.lastExportAt=null;const id=addProject(st,currentName()+" (copie)");loadProject(id);$("saveMsg").textContent="Relevé dupliqué."}catch{$("saveMsg").textContent="Duplication impossible : stockage local indisponible."}};
$("deleteProject").onclick=()=>{if(!confirm(`Supprimer le relevé « ${currentName()} » de cet appareil ?`))return;const id=projects.current;flushPersist();undoSnap={project:{...projects.list.find(p=>p.id===id)},state:JSON.parse(JSON.stringify(fullState()))};try{localStorage.removeItem(projectKey(id))}catch{}projects.list=projects.list.filter(p=>p.id!==id);if(!projects.list.length)addProject(emptyState(""),"Relevé 1");loadProject(projects.list[0].id);$("saveMsg").textContent="Relevé supprimé.";showUndo(`Relevé « ${undoSnap.project?.name||""} » supprimé.`,true)};
$("reportTitle").addEventListener("input",schedulePersist);
// Rappel d'export : la sauvegarde exportée est la seule protection si l'appareil est perdu ou réinitialisé.
function updateBackupStatus(){
 const el=$("backupStatus"),hasData=rooms.some(r=>r.walls.some(w=>readNumber(w.length)!==null));
 const days=lastExportAt?Math.floor((Date.now()-new Date(lastExportAt).getTime())/864e5):null;
 el.textContent=lastExportAt?`Dernière sauvegarde exportée de ce relevé : le ${new Date(lastExportAt).toLocaleDateString("fr-FR")} (${days===0?"aujourd’hui":days===1?"hier":"il y a "+days+" jours"}).`:"Ce relevé n’a encore jamais été exporté.";
 el.className=hasData&&(days===null||days>=14)?"notice":"muted";
 if(hasData&&(days===null||days>=14))el.textContent+=" Pense à exporter une sauvegarde : si l’appareil est perdu ou réinitialisé, les données le sont aussi.";
}
$("exportData").onclick=()=>{try{lastExportAt=new Date().toISOString();const state=fullState(),data=JSON.stringify(state,null,1),blob=new Blob([data],{type:"application/json"}),a=document.createElement("a"),slug=currentName().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^\w-]+/g,"-").replace(/^-|-$/g,"").toLowerCase()||"releve";a.href=URL.createObjectURL(blob);a.download=`metria-${slug}-${lastExportAt.slice(0,10)}.json`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);persist();$("saveMsg").textContent="Sauvegarde exportée. Conserve le fichier hors du navigateur (Fichiers, iCloud, e-mail…)."}catch(e){$("saveMsg").textContent="Export impossible : "+(e?.message||"erreur inconnue")}};
$("importData").onclick=()=>$("importFile").click();
$("importFile").addEventListener("change",async e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;
 flushPersist();const before=projects.current;let created=null;
 try{
  if(file.size>5e6)throw new Error("fichier trop volumineux");
  let data=JSON.parse(await file.text()),scanWarnings=[];
  if(data&&data.app==="metria-scan"){const sc=MetriaCore.scanToState(data);data=sc.state;scanWarnings=sc.warnings}
  if(!data||typeof data!=="object"||(!Array.isArray(data.rooms)&&!Array.isArray(data.walls)))throw new Error("ce fichier n’est pas une sauvegarde MÉTRIA");
  let name=(typeof data.reportTitle==="string"&&data.reportTitle.trim())||file.name.replace(/\.json$/i,"");
  if(projects.list.some(p=>p.name===name))name+=" (importé)";
  created=addProject({...data,lastExportAt:data.lastExportAt??null},name);
  persistReady=false;applyProjectState({...data,reportTitle:name});projects.current=created;persistReady=true;persist();
  $("saveMsg").textContent=`Sauvegarde importée comme nouveau relevé « ${name} » (${rooms.length} pièce(s), ${tcGroups.length} calcul(s)).`+(scanWarnings.length?" À vérifier : "+scanWarnings.join(" "):"");
 }catch(err){
  if(created){try{localStorage.removeItem(projectKey(created))}catch{}projects.list=projects.list.filter(p=>p.id!==created);try{saveIndex()}catch{}}
  if(before)loadProject(before);
  $("saveMsg").textContent="Import impossible : "+(err?.message||"fichier illisible")+". Les relevés existants sont conservés.";
 }});
$("reset").onclick=()=>{if(!confirm("Effacer définitivement tous les relevés de cet appareil (pièces, ouvertures, calculs) ? Pense à exporter une sauvegarde avant si besoin."))return;
 try{projects.list.forEach(p=>localStorage.removeItem(projectKey(p.id)));[PROJECTS_KEY,STORAGE_KEY,UNDO_KEY,...LEGACY_ROOM_KEYS,LEGACY_TC_KEY].forEach(k=>localStorage.removeItem(k))}catch{}undoStack=[];renderUndoPanel();
 projects={current:null,list:[]};try{loadProject(addProject(emptyState(""),"Relevé 1"))}catch{applyProjectState(emptyState("Relevé 1"))}
 $("saveMsg").textContent="Toutes les données ont été effacées de cet appareil."};
// ---- Annulation de la dernière suppression (pièce, mur, ouverture, calcul, relevé) ----
let undoSnap=null,undoTimer=null,undoStack=[];
const UNDO_KEY="metria-annuler-v1",UNDO_MAX=8;
function saveUndoStack(){try{const s=undoStack.slice();let j=JSON.stringify(s);while(j.length>2e6&&s.length>1){s.shift();j=JSON.stringify(s)}if(s.length)localStorage.setItem(UNDO_KEY,j);else localStorage.removeItem(UNDO_KEY)}catch{}}
function renderUndoPanel(){const n=undoStack.length,b=$("undoLast");b.classList.toggle("hidden",!n);if(n)b.textContent=`Annuler : ${undoStack[n-1].label.replace(/\.$/,"")} (${n} annulation${n>1?"s":""} possible${n>1?"s":""})`}
function loadUndoStack(){try{const raw=storageGet(UNDO_KEY);const list=raw?JSON.parse(raw):[];undoStack=(Array.isArray(list)?list:[]).filter(u=>u&&typeof u==="object"&&u.state&&typeof u.label==="string"&&(u.project||projects.list.some(p=>p.id===u.projectId))).slice(-UNDO_MAX)}catch{undoStack=[]}renderUndoPanel()}
function snapshot(){try{flushPersist();undoSnap={projectId:projects.current,state:JSON.parse(JSON.stringify(fullState()))}}catch{undoSnap=null}}
function showUndo(msg,keep){if(undoSnap){undoStack.push({...undoSnap,label:msg});undoSnap=null;while(undoStack.length>UNDO_MAX)undoStack.shift();saveUndoStack();renderUndoPanel()}clearTimeout(undoTimer);$("toastMsg").textContent=msg;$("toast").classList.remove("hidden");undoTimer=setTimeout(hideUndo,keep?15000:10000)}
function hideUndo(){$("toast").classList.add("hidden")}
function doUndo(){const u=undoStack.pop();saveUndoStack();renderUndoPanel();hideUndo();if(!u)return;
 try{
  if(u.project){projects.list.push(u.project);localStorage.setItem(projectKey(u.project.id),JSON.stringify(u.state));saveIndex();flushPersist();loadProject(u.project.id)}
  else{if(u.projectId!==projects.current){flushPersist();loadProject(u.projectId)}persistReady=false;const keepRoom=u.state.activeRoom;applyProjectState(u.state);activeRoom=Math.max(0,Math.min(rooms.length-1,keepRoom??0));showActiveRoom();persistReady=true;persist()}
  $("saveMsg").textContent=`Annulé : ${u.label}`;
 }catch(e){$("saveMsg").textContent="Annulation impossible : "+(e?.message||"erreur inconnue")}}
$("toastUndo").onclick=doUndo;$("undoLast").onclick=doUndo;
