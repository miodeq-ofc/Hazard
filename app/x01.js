const TYPES={crossing:"przejście (droga wielopasmowa)"},ENDPOINTS=["https://overpass-api.de/api/interpreter","https://overpass.osm.ch/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"],PAGE=100,PENDING_MS=5e3,$=s=>__pxQ(s);
window.addEventListener("error",e=>{
$("#status").textContent="Błąd skryptu: "+e.message}),window.addEventListener("unhandledrejection",e=>{$("#status").textContent="Błąd: "+(e.reason&&e.reason.message||e.reason)});
let db,items=new Map,page=0,view=[],center=null;
const pending=new Map();
let synced={},selected=[],cfg={owner:"miodeq-ofc",repo:"Hazard",branch:"main",path:"data/przejscia.json",token:""},pushTimer=null,pushing=!1
;
const r7=v=>Math.round(1e7*v)/1e7;
function dist(a,b,c,d){const r=Math.PI/180,dl=(c-a)*r,dn=(d-b)*r,x=Math.sin(dl/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(dn/2)**2;return 12742e3*Math.asin(Math.sqrt(x))}
const samePt=(a,b)=>Math.abs(a[0]-b[0])<1e-7&&Math.abs(a[1]-b[1])<1e-7;
function stitch(segs){const pool=segs.slice(),rings=[];for(;pool.length;){let ring=pool.shift(),again=!0;for(;again;){
again=!1;for(let k=0;k<pool.length;k++){const s=pool[k],end=ring[ring.length-1];if(samePt(end,s[0])){ring=ring.concat(s.slice(1)),pool.splice(k,1),again=!0;break}if(samePt(end,s[s.length-1])){ring=ring.concat(s.slice(0,-1).reverse()),pool.splice(k,1),again=!0;break}}}ring.length>3&&rings.push(ring)}return rings}
function pointInRing(lat,lon,ring){let inside=!1
;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const yi=ring[i][0],xi=ring[i][1],yj=ring[j][0],xj=ring[j][1];yi>lat!=yj>lat&&lon<(xj-xi)*(lat-yi)/(yj-yi)+xi&&(inside=!inside)}return inside}
function buildGminaIndex(els){const out=[];for(const e of els||[]){if(!e||"relation"!==e.type||!e.tags||"administrative"!==e.tags.boundary)continue;const nm=e.tags.name;if(!nm)continue
;const lvl=parseInt(e.tags.admin_level,10);if(7!==lvl&&8!==lvl)continue;const outer=[],inner=[];for(const m of e.members||[]){if("way"!==m.type||!m.geometry||!m.geometry.length)continue;const pts=m.geometry.map(p=>[p.lat,p.lon]);("inner"===m.role?inner:outer).push(pts)}const oR=stitch(outer),iR=stitch(inner);if(!oR.length)continue;let a=90,b=180,c=-90,d=-180
;for(const r of oR)for(const p of r)p[0]<a&&(a=p[0]),p[1]<b&&(b=p[1]),p[0]>c&&(c=p[0]),p[1]>d&&(d=p[1]);out.push({name:nm,lvl:lvl,bb:[a,b,c,d],outer:oR,inner:iR})}return out}
function gminaFor(lat,lon,idx){let best=null;for(const g of idx){const bb=g.bb;if(lat<bb[0]||lon<bb[1]||lat>bb[2]||lon>bb[3])continue;let hit=!1;for(const r of g.outer)if(pointInRing(lat,lon,r)){hit=!0;break}if(!hit)continue
;let inHole=!1;for(const r of g.inner)if(pointInRing(lat,lon,r)){inHole=!0;break}inHole||(!best||g.lvl>best.lvl)&&(best=g)}return best?best.name:""}
function mergeDocs(a,b){const out={version:2,updated:(new Date).toISOString(),synced:{},items:{}};for(const src of[a,b])if(src){for(const k of Object.keys(src.synced||{}))out.synced[k]=Math.max(out.synced[k]||0,src.synced[k]||0)
;for(const id of Object.keys(src.items||{})){const it=src.items[id],cur=out.items[id];(!cur||(it.ts||0)>=(cur.ts||0))&&(out.items[id]=it)}}return out}
function b64e(str){const bytes=(new TextEncoder).encode(str);let out="";for(let i=0;i<bytes.length;i+=32768)out+=String.fromCharCode.apply(null,bytes.subarray(i,i+32768));return btoa(out)}
function b64d(b64){
const bin=atob(String(b64||"").replace(/\s/g,"")),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return(new TextDecoder).decode(u)}
function stripItem(it){const{_d:_d,...rest}=it;return rest}
function openDb(){return new Promise((res,rej)=>{const r=indexedDB.open("przejscia-wme",1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore("items",{keyPath:"id"}),
d.createObjectStore("kv")},r.onsuccess=()=>res(r.result),r.onerror=()=>rej(r.error)})}
const tx=(st,mode="readonly")=>db.transaction(st,mode).objectStore(st),reqP=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result),r.onerror=()=>rej(r.error)});
let mem=!1
;
const memKv={},kvGet=k=>mem?Promise.resolve(memKv[k]):reqP(tx("kv").get(k)),kvSet=(k,v)=>mem?Promise.resolve(memKv[k]=v):reqP(tx("kv","readwrite").put(v,k)),saveItem=i=>mem?Promise.resolve():reqP(tx("items","readwrite").put(stripItem(i)));
function saveMany(arr){return!mem&&arr&&arr.length?new Promise((res,rej)=>{const t=db.transaction("items","readwrite"),s=t.objectStore("items")
;arr.forEach(i=>s.put(stripItem(i))),t.oncomplete=res,t.onerror=()=>rej(t.error)}):Promise.resolve()}
const today=()=>(new Date).toLocaleDateString("sv-SE"),wme=i=>`https://www.waze.com/editor?env=row&lat=${i.lat.toFixed(7)}&lon=${i.lon.toFixed(7)}&zoomLevel=21&marker=true`,osm=i=>`https://www.openstreetmap.org/${"n"===i.id[0]?"node":"w"===i.id[0]?"way":"relation"}/${i.id.slice(1)}`,osmLive=new Map,datePL=iso=>{const d=new Date(iso)
;return isNaN(d)?"":`${String(d.getDate()).padStart(2,"0")}.${String(d.getMonth()+1).padStart(2,"0")}.${d.getFullYear()}`};
async function osmDates(id){const it=items.get(id);if(!it)return;if("loading"===osmLive.get(id)?.state)return;const m=/^([nwr])(\d+)$/.exec(id);if(!m)return osmLive.set(id,{state:"err"}),void refreshPopup(id);const kind={n:"node",w:"way",r:"relation"}[m[1]];osmLive.set(id,{
state:"loading"}),refreshPopup(id);try{const r=await fetch(`https://api.openstreetmap.org/api/0.6/${kind}/${m[2]}/history.json`);if(!r.ok)throw new Error("HTTP "+r.status);const d=await r.json(),ts=(d.elements||[]).map(e=>e.timestamp).filter(Boolean).sort();if(!ts.length)throw new Error("brak wersji");it.oc=ts[0],it.ot=ts[ts.length-1],it.ov=(d.elements||[]).length,it.ts=Date.now(),
await saveItem(it),broadcastItems([it]),schedulePush(),osmLive.delete(id)}catch(e){osmLive.set(id,{state:"err"})}refreshPopup(id)}
function osmLine(i){const l=osmLive.get(i.id),ver=i.ov?` (v${i.ov})`:"";let t=i.oc?`w OSM od <b>${datePL(i.oc)}</b>`:i.ot?`ostatnia zmiana w OSM: ${datePL(i.ot)}`:"",link=""
;return l&&"loading"===l.state?link=" <span>pobieram…</span>":l&&"err"===l.state?link=' <span style="color:#b42318">nie udało się pobrać historii</span>':i.oc||(link=` <a href="#" data-osmdate="${i.id}" style="color:#2563eb;text-decoration:none">kiedy dodano?</a>`),t||link?`<div class="small" style="color:#667085;margin-top:4px">${t}${t?ver:""}${link}</div>`:""}
function refreshPopup(id){
const m=markers.get(id);if(!m||"function"!=typeof m.setPopupContent)return;if("function"==typeof m.isPopupOpen&&!m.isPopupOpen())return;const it=items.get(id);it&&m.setPopupContent(popupHtml(it))}
const sv=i=>`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${i.lat.toFixed(7)},${i.lon.toFixed(7)}`,esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",
'"':"&quot;"}[c])),wait=ms=>new Promise(r=>setTimeout(r,ms));
function setStatus(s){$("#status").textContent=s}
const REGIONS=[["PL-DS","dolnośląskie","PL-02"],["PL-KP","kujawsko-pomorskie","PL-04"],["PL-LU","lubelskie","PL-06"],["PL-LB","lubuskie","PL-08"],["PL-LD","łódzkie","PL-10"],["PL-MA","małopolskie","PL-12"],["PL-MZ","mazowieckie","PL-14"],["PL-OP","opolskie","PL-16"],["PL-PK","podkarpackie","PL-18"],["PL-PD","podlaskie","PL-20"],["PL-PM","pomorskie","PL-22"],["PL-SL","śląskie","PL-24"],["PL-SK","świętokrzyskie","PL-26"],["PL-WN","warmińsko-mazurskie","PL-28"],["PL-WP","wielkopolskie","PL-30"],["PL-ZP","zachodniopomorskie","PL-32"]],RNAME=Object.fromEntries(REGIONS.map(r=>[r[0],r[1]])),RISO=Object.fromEntries(REGIONS.map(r=>[r[0],r[2]]))
;
function setBusy(b){__pxQA(".busy").forEach(x=>x.disabled=b)}
const RETRY_HTTP=[429,500,502,503,504];
