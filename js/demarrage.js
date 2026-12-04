/* MÉTRIA Web — restauration au démarrage et mode hors ligne. Chargé en dernier. Script classique : partage la portée globale avec les autres fichiers de js/ (ordre de chargement : voir index.html). */
tcReady=true;
(function restore(){
 let msg="";
 try{
  const idx=JSON.parse(storageGet(PROJECTS_KEY)||"null");
  if(idx&&Array.isArray(idx.list)&&idx.list.length){
   projects={current:idx.current,list:idx.list.filter(p=>p&&typeof p.id==="string").map(p=>({id:p.id,name:String(p.name||"Relevé").slice(0,120),updatedAt:p.updatedAt}))};
   const id=projects.list.some(p=>p.id===projects.current)?projects.current:projects.list[0].id;
   loadProject(id);msg=`Relevé « ${currentName()} » restauré (${projects.list.length} relevé(s) sur cet appareil).`;
  }else{
   // Première ouverture en V22 : reprise de la sauvegarde unique des versions précédentes.
   const raw=storageGet(STORAGE_KEY),legacy=LEGACY_ROOM_KEYS.map(storageGet).find(Boolean),legacyTc=storageGet(LEGACY_TC_KEY);
   let state=null;
   if(raw)state=JSON.parse(raw);
   else if(legacy||legacyTc){state=legacy?JSON.parse(legacy):emptyState("");state.tc=legacyTc?JSON.parse(legacyTc):null}
   if(state){applyProjectState(state);const st=fullState();const name=(st.reportTitle||"").trim()||"Relevé 1";const id=addProject(st,name);projects.current=id;persistReady=true;persist();msg="Données de la version précédente reprises dans le relevé « "+name+" »."}
   else{const ex={...emptyState("Exemple"),rooms:exampleRooms()};const id=addProject(ex,"Exemple");loadProject(id);msg="Aucune sauvegarde sur cet appareil : relevé d’exemple chargé."}
  }
 }catch(e){
  try{applyProjectState({...emptyState("Exemple"),rooms:exampleRooms()});const id=addProject(fullState(),"Exemple");projects.current=id}catch{}
  msg="Sauvegarde locale illisible ("+(e?.message||"format inconnu")+") : relevé d’exemple chargé.";
 }
 persistReady=true;loadUndoStack();renderProjectSelect();updateBackupStatus();showActiveRoom();tcCalculate();$("saveMsg").textContent=msg;
 try{localStorage.setItem("metria-lab-probe","1");localStorage.removeItem("metria-lab-probe")}catch{$("saveMsg").textContent=msg+" Attention : le stockage local est indisponible dans ce navigateur (navigation privée ?) ; rien ne sera conservé. Exporte une sauvegarde."}
})();
// ---- Application installable et hors ligne ----
(function setupOffline(){
 const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1),standalone=window.navigator.standalone===true||matchMedia("(display-mode: standalone)").matches;
 if(ios&&!standalone)$("installHint").classList.remove("hidden");
 if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
 if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"))navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
