function kindOf(i){
return i.gone?"gone":i.bad?"bad":i.done||pending.has(i.id)?"done":"baseline"!==i.fs?"new":"todo"}
function initMap(){if(map||!window.L)return;const el=$("#map");el.classList.remove("placeholder"),el.innerHTML="",map=L.map(el,{preferCanvas:!0}).setView([52.1,19.4],6),L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"&copy; OpenStreetMap"}).addTo(map),groups={}
;for(const k of Object.keys(MAPSTYLE))groups[k]=L.layerGroup().addTo(map);L.control.layers(null,Object.fromEntries(Object.keys(MAPSTYLE).map(k=>[MAPSTYLE[k].n,groups[k]])),{collapsed:!1}).addTo(map),map.on("moveend zoomend",()=>{clearTimeout(mapTimer),mapTimer=setTimeout(renderMap,180)}),document.addEventListener("mousedown",e=>{
map&&0===e.button&&(e=>map.getContainer().contains(e.target)&&!(!e.shiftKey||!e.ctrlKey&&!e.metaKey))(e)&&(e.preventDefault(),e.stopPropagation(),selDrag=!0,selStart=map.mouseEventToLatLng(e),map.dragging&&map.dragging.disable(),map.boxZoom&&map.boxZoom.disable(),selRect&&map.removeLayer(selRect),selRect=L.rectangle(L.latLngBounds(selStart,selStart),{color:"#2563eb",weight:1,fillOpacity:.14,
interactive:!1}).addTo(map),map.closePopup())},!0),document.addEventListener("mousemove",e=>{if(!selDrag||!map)return;e.preventDefault();const cur=map.mouseEventToLatLng(e);selRect.setBounds(L.latLngBounds(selStart,cur))},!0),document.addEventListener("mouseup",e=>{selDrag&&map&&(selDrag=!1,map.dragging&&map.dragging.enable(),map.boxZoom&&map.boxZoom.enable(),
applySelection(selStart,map.mouseEventToLatLng(e)))},!0),el.addEventListener("click",async e=>{const dbtn=e.target.closest("[data-osmdate]");if(dbtn)return e.preventDefault(),void await osmDates(dbtn.dataset.osmdate);const badBtn=e.target.closest("[data-bad]");if(badBtn)return e.preventDefault(),items.get(badBtn.dataset.bad)&&await toggleBad(badBtn.dataset.bad),void map.closePopup()
;const btn=e.target.closest("[data-toggle]");if(!btn)return;e.preventDefault();const id=btn.dataset.toggle,it=items.get(id);it&&(pending.has(id)?cancelPending(id,rowFor(id)):it.done?await toggleDone(id):startPending(id,rowFor(id))),map.closePopup()})}
function renderMap(){if(!map)return;const z=map.getZoom(),b=map.getBounds();if(Object.values(groups).forEach(g=>g.clearLayers()),markers.clear(),
z<12)return void($("#mapInfo").textContent="Przybliż mapę (zoom ≥ 12), żeby zobaczyć kropki.");let n=0,skipped=0;const list=filtered(!0);for(const i of list){if(!b.contains([i.lat,i.lon]))continue;if(n>=3e3){skipped++;continue}n++;const k=kindOf(i),m=L.circleMarker([i.lat,i.lon],{radius:5,weight:1,color:"#fff",fillColor:MAPSTYLE[k].c,fillOpacity:.92});m.bindPopup(popupHtml(i)),m.addTo(groups[k]),
markers.set(i.id,m)}$("#mapInfo").textContent=`${n} kropek w widoku`+(skipped?` (${skipped} pominiętych – przybliż lub zawęź filtry)`:"")}
function popupHtml(i){
return`<div style="min-width:190px"><b>${esc(TYPES[i.type]||i.type)}</b><br>\n    ${i.lat.toFixed(6)}, ${i.lon.toFixed(6)}\n    <div class="small" style="color:#667085">${RNAME[i.w]||""}${i.c?" · "+esc(i.c):""}${"baseline"!==i.fs?" · wykryty "+i.fs:""}</div>\n    ${osmLine(i)}\n    <div style="margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">\n      <button data-toggle="${i.id}" style="border:1px solid #dfe3ea;border-radius:6px;padding:3px 8px;cursor:pointer">${pending.has(i.id)?"Cofnij":i.done?"Cofnij „dodane”":"Oznacz jako dodane"}</button>\n      <button data-bad="${i.id}" title="Baza OSM nie jest kompletna – próg był w terenie, ale nie ma go w OSM" style="border:1px solid ${i.bad?"#c4b5fd":"#dfe3ea"};background:${i.bad?"#ede9fe":"#fff"};color:${i.bad?"#6d28d9":"#111"};border-radius:6px;padding:3px 8px;cursor:pointer">${i.bad?"Cofnij „błędne”":"Oznacz jako błędne"}</button>\n      <a href="${wme(i)}" target="_blank" rel="noopener" style="color:#2563eb">WME</a>\n      <a href="${osm(i)}" target="_blank" rel="noopener" style="color:#2563eb">OSM</a>\n    </div></div>`
}
function paintMarker(id){const m=markers.get(id),it=items.get(id);if(!m||!it)return;const k=kindOf(it);m.setStyle({fillColor:MAPSTYLE[k].c})}
function ensureLayerVisible(k){map&&groups[k]&&(map.hasLayer(groups[k])||map.addLayer(groups[k]))}
const rowFor=id=>__pzQ(`#tbody tr[data-id="${window.CSS&&CSS.escape?CSS.escape(id):id}"]`);
async function findPlace(){
const q=$("#mapQ").value.trim(),out=$("#mapFind");if(q){initMap(),out.textContent=`Szukam „${q}”…`;try{const url="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=pl&countrycodes=pl&q="+encodeURIComponent(q),r=await fetch(url,{headers:{Accept:"application/json"}});if(!r.ok)throw new Error("HTTP "+r.status);const arr=await r.json()
;if(!arr||!arr.length)return void(out.textContent=`Nie znalazłem „${q}”.`);const p=arr[0],lat=parseFloat(p.lat),lon=parseFloat(p.lon);if(isNaN(lat)||isNaN(lon))return void(out.textContent=`Brak współrzędnych dla „${q}”.`);map.setView([lat,lon],13),out.textContent="→ "+(p.display_name||q)}catch(e){out.textContent="Wyszukiwanie nie działa: "+e.message}
}else out.textContent="Wpisz nazwę miejscowości."}
$("#btnMapGo").onclick=findPlace,$("#mapQ").addEventListener("keydown",e=>{"Enter"===e.key&&(e.preventDefault(),findPlace())});
let selRect=null,selIds=[],selPrev=null,selDrag=!1,selStart=null;
function progi(n){const d=n%10,h=n%100;return 1===n?"1 próg":d>=2&&d<=4&&!(h>=12&&h<=14)?n+" progi":n+" progów"}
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
;p&&clearTimeout(p.timer),pending.delete(id);const it=items.get(id);if(!it)return;it.done=1,it.da=today(),it.ts=Date.now(),ensureLayerVisible("done"),await saveItem(it),broadcastItems([it]),schedulePush();const tr=__pzQ(`#tbody tr[data-id="${window.CSS&&CSS.escape?CSS.escape(id):id}"]`);tr?(tr.classList.remove("pending"),tr.classList.add("leaving"),setTimeout(()=>render(),340)):render()}
async function toggleBad(id){const it=items.get(id);it&&(it.bad?it.bad=0:(it.bad=1,it.done=0,it.da=""),it.ts=Date.now(),await saveItem(it),broadcastItems([it]),schedulePush(),ensureLayerVisible(it.bad?"bad":"todo"),render())}
async function toggleDone(id){const it=items.get(id)
;it&&(pending.has(id)?cancelPending(id,__pzQ(`#tbody tr[data-id="${window.CSS&&CSS.escape?CSS.escape(id):id}"]`)):(it.done=it.done?0:1,it.da=it.done?today():"",it.ts=Date.now(),it.done&&(it.bad=0,ensureLayerVisible("done")),await saveItem(it),broadcastItems([it]),schedulePush(),render()))}
function dl(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob),a.download=name,
a.click(),setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}
