$("#btnMapGo").onclick=findPlace,$("#mapQ").addEventListener("keydown",e=>{"Enter"===e.key&&(e.preventDefault(),findPlace())});
let selRect=null,selIds=[],selPrev=null,selDrag=!1,selStart=null;
function progi(n){const d=n%10,h=n%100;return 1===n?"1 przejście":d>=2&&d<=4&&!(h>=12&&h<=14)?n+" przejścia":n+" przejść"}
function showSelBar(mode,text){
$("#selBar").hidden=!1,$("#selInfo").textContent=text||"",$("#selDone").hidden="pick"!==mode,$("#selClear").hidden="pick"!==mode,$("#selUndo").hidden="undo"!==mode}
function hideSelBar(){$("#selBar").hidden=!0,$("#selInfo").textContent=""}
function clearSelection(){selRect&&map&&map.removeLayer(selRect),selRect=null,selIds=[],hideSelBar(),map&&renderMap()}
function applySelection(a,b){if(!map)return
;const bounds=L.latLngBounds(a,b);selIds=[];for(const[id,m]of markers){const it=items.get(id);!it||it.done||it.bad||pending.has(id)||bounds.contains(m.getLatLng())&&selIds.push(id)}for(const[id,m]of markers){const on=selIds.includes(id);m.setStyle({weight:on?2.5:1,color:on?"#111827":"#fff",radius:on?6:5})}if(!selIds.length)return selRect&&map&&map.removeLayer(selRect),selRect=null,
void showSelBar("none","Ramka nie objęła żadnego progu do oznaczenia (te już dodane, błędne i poza ramką są pomijane).");showSelBar("pick",`Zaznaczono ${progi(selIds.length)} (nieoznaczonych jako dodane)`)}
function startPending(id,tr){if(pending.has(id))return;const until=Date.now()+5e3,timer=setTimeout(()=>commitDone(id),5e3);pending.set(id,{until:until,timer:timer}),ensureLayerVisible("done"),
tr&&(tr.classList.add("pending"),tr.style.setProperty("--wait","5000ms")),paintMarker(id)}
function cancelPending(id,tr){const p=pending.get(id);if(p&&clearTimeout(p.timer),pending.delete(id),tr){tr.classList.remove("pending"),tr.style.removeProperty("--wait");const cb=tr.querySelector(".chk");cb&&(cb.checked=!1)}paintMarker(id)}
async function commitDone(id){const p=pending.get(id)
;p&&clearTimeout(p.timer),pending.delete(id);const it=items.get(id);if(!it)return;it.done=1,it.da=today(),it.ts=Date.now(),ensureLayerVisible("done"),await saveItem(it),broadcastItems([it]),schedulePush();const tr=document.querySelector(`#tbody tr[data-id="${window.CSS&&CSS.escape?CSS.escape(id):id}"]`);tr?(tr.classList.remove("pending"),tr.classList.add("leaving"),
setTimeout(()=>render(),340)):render()}
async function toggleBad(id){const it=items.get(id);it&&(it.bad?it.bad=0:(it.bad=1,it.done=0,it.da=""),it.ts=Date.now(),await saveItem(it),broadcastItems([it]),schedulePush(),ensureLayerVisible(it.bad?"bad":"todo"),render())}
async function toggleDone(id){const it=items.get(id)
;it&&(pending.has(id)?cancelPending(id,document.querySelector(`#tbody tr[data-id="${window.CSS&&CSS.escape?CSS.escape(id):id}"]`)):(it.done=it.done?0:1,it.da=it.done?today():"",it.ts=Date.now(),it.done&&(it.bad=0,ensureLayerVisible("done")),await saveItem(it),broadcastItems([it]),schedulePush(),render()))}
function dl(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob),
a.download=name,a.click(),setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}
function fillCloudUi(){$("#ghRepo").value=cfg.owner&&cfg.repo?`${cfg.owner}/${cfg.repo}`:"",$("#ghBranch").value=cfg.branch||"main",$("#ghPath").value=cfg.path||"data/przejscia.json",$("#ghToken").value=cfg.token||"",$("#pathPreview").textContent=cfg.path||"data/przejscia.json",
cloudInfo(cfg.owner&&cfg.repo?cfg.token?"Połączono z repozytorium — zmiany wysyłane są automatycznie ~1,5 s po kliknięciu.":"Repozytorium jest prywatne — podaj token GitHub (Contents: read and write), żeby czytać i zapisywać bazę.":"Wpisz repozytorium (np. miodeq-ofc/Hazard), żeby trzymać bazę na serwerze.")}
