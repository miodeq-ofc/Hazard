// ==UserScript==
// @name         Progi i przejścia wielopasmowe – warstwa WME
// @namespace    https://github.com/miodeq-ofc/Hazard
// @version      3.2.0
// @description  Dwie warstwy na mapie WME: progi zwalniające (data/progi.json) i przejścia dla pieszych na drogach wielopasmowych (data/przejscia.json) z OSM, zsynchronizowane ze stroną index.html. Alt+klik = „dodane”, Alt+Shift+klik = „błędne”. Menu w Layers.
// @author       miodeq
// @match        *://*.waze.com/*editor*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @connect      api.github.com
// @connect      raw.githubusercontent.com
// @connect      api.openstreetmap.org
// @run-at       document-end
// @updateURL    https://raw.githubusercontent.com/miodeq-ofc/Hazard/main/progi.user.js
// @downloadURL  https://raw.githubusercontent.com/miodeq-ofc/Hazard/main/progi.user.js
// @supportURL   https://github.com/miodeq-ofc/Hazard
// ==/UserScript==
!function() {
"use strict";
function t(t) {
const e = t.version, n = {
owner: "miodeq-ofc",
repo: "Hazard",
branch: "main",
path: t.path,
token: "",
dash: "",
interval: 20,
visible: !0,
collapsed: !1,
filters: {
todo: !0,
new: !0,
done: !0,
bad: !0,
gone: !1
}
}, o = t.pre + "-group", a = {
todo: "#f59e0b",
new: "#2563eb",
done: "#16a34a",
bad: "#7c3aed",
gone: "#dc2626"
}, r = {
todo: "do dodania",
new: "nowe",
done: "dodane",
bad: "błędne",
gone: "zniknęły z OSM"
}, i = [ "todo", "new", "done", "bad", "gone" ], s = t.types;
let c = {
...n
};
const p = new Map, u = {
todo: !0,
new: !0,
done: !0,
bad: !0,
gone: !1
};
let d = null, l = !1, f = !1, m = null, y = !1, h = "—", b = 0, g = null, w = new Map, z = [], x = "", k = null, v = null, S = 0, j = null;
const E = {};
let M = null;
function T(t) {
try {
const e = localStorage.getItem(t);
if (e) return e;
} catch (t) {}
try {
if ("function" == typeof GM_getValue) {
const e = GM_getValue(t, null);
if (null != e) return "string" == typeof e ? e : JSON.stringify(e);
}
} catch (t) {}
return null;
}
function C(t, e) {
try {
localStorage.setItem(t, e);
} catch (t) {}
try {
"function" == typeof GM_setValue && GM_setValue(t, e);
} catch (t) {}
}
function I() {
try {
C(t.store + ".cfg", JSON.stringify(c));
} catch (t) {}
}
function O() {
M || (M = setTimeout(() => {
M = null;
try {
C(t.store + ".osm", JSON.stringify(E));
} catch (t) {}
}, 4e3));
}
const q = t => String(t ?? "").replace(/[&<>"]/g, t => ({
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;"
}[t])), L = t => new Promise(e => setTimeout(e, t));
function N(t) {
if (!t) return "";
const e = new Date(t);
return isNaN(e.getTime()) ? "" : e.toLocaleDateString("pl-PL");
}
function P(t, e, n, o) {
const a = Math.PI / 180, r = (n - t) * a, i = (o - e) * a, s = Math.sin(r / 2) ** 2 + Math.cos(t * a) * Math.cos(n * a) * Math.sin(i / 2) ** 2;
return 12742e3 * Math.asin(Math.sqrt(s));
}
function A(t) {
const e = (new TextEncoder).encode(t);
let n = "";
for (let t = 0; t < e.length; t += 32768) n += String.fromCharCode.apply(null, e.subarray(t, t + 32768));
return btoa(n);
}
function G(t, e) {
const n = {
version: 2,
updated: (new Date).toISOString(),
synced: {},
items: {}
};
for (const o of [ t, e ]) if (o) {
for (const t of Object.keys(o.synced || {})) n.synced[t] = Math.max(n.synced[t] || 0, o.synced[t] || 0);
for (const t of Object.keys(o.items || {})) {
const e = o.items[t], a = n.items[t];
(!a || (e.ts || 0) >= (a.ts || 0)) && (n.items[t] = e);
}
}
return n;
}
const D = t => {
const {_d: e, ...n} = t;
return n;
}, H = () => ({
version: 2,
updated: (new Date).toISOString(),
synced: {},
items: Object.fromEntries([ ...p ].map(([t, e]) => [ t, D(e) ]))
}), W = t => t.gone ? "gone" : t.done ? "done" : t.bad ? "bad" : "baseline" !== t.fs ? "new" : "todo";
function B(t) {
const e = [];
if (!t) return e;
for (const n of Object.keys(t.items || {})) {
const o = t.items[n];
if (!o || !o.id) continue;
const a = p.get(n);
(!a || (o.ts || 0) > (a.ts || 0)) && (p.set(n, o), e.push(o));
}
return e;
}
async function _(t, e, n, o) {
if ("function" == typeof GM_xmlhttpRequest) {
const a = await function(t, e, n, o) {
return new Promise((a, r) => {
GM_xmlhttpRequest({
method: t,
url: e,
headers: n,
data: o,
timeout: 25e3,
onload: t => a({
status: t.status,
text: t.responseText
}),
onerror: () => r(new Error("nie udało się połączyć (sieć / firewall / VPN)")),
ontimeout: () => r(new Error("przekroczony czas połączenia"))
});
});
}(t, e, n, o);
return {
status: a.status,
json: () => {
try {
return JSON.parse(a.text);
} catch (t) {
throw new Error("odpowiedź to nie JSON");
}
}
};
}
const a = await fetch(e, {
method: t,
headers: n,
body: o,
cache: "no-store"
});
return {
status: a.status,
json: () => a.json()
};
}
const J = () => "https://api.github.com/repos/" + c.owner + "/" + c.repo + "/contents/" + c.path;
async function F() {
if (!c.owner || !c.repo || !c.path) throw new Error("brak konfiguracji repo");
if (c.token) {
const t = await _("GET", J() + "?ref=" + encodeURIComponent(c.branch || "main"), {
Authorization: "Bearer " + c.token,
Accept: "application/vnd.github+json"
});
if (404 === t.status) return {
sha: null,
doc: H()
};
if (t.status < 200 || t.status >= 300) throw new Error("GitHub odczyt: HTTP " + t.status + (401 === t.status ? " (zły token)" : 403 === t.status ? " (brak uprawnień / limit)" : ""));
const e = await t.json();
let n, o = "";
if (e && e.content && "none" !== e.encoding) try {
o = function(t) {
const e = String(t || "").replace(/[^A-Za-z0-9+/=]/g, ""), n = atob(e), o = new Uint8Array(n.length);
for (let t = 0; t < n.length; t++) o[t] = n.charCodeAt(t);
return (new TextDecoder).decode(o);
}(e.content);
} catch (t) {
o = "";
}
if (!o) {
const t = (e && e.download_url ? e.download_url : "https://raw.githubusercontent.com/" + c.owner + "/" + c.repo + "/" + encodeURIComponent(c.branch || "main") + "/" + c.path) + "?t=" + Date.now(), n = await _("GET", t, {
Accept: "application/json"
});
if (n.status >= 200 && n.status < 300) return {
sha: e.sha,
doc: await n.json()
};
throw new Error("plik bazy jest duży (> 1 MB) i GitHub nie zwrócił treści; surowy odczyt: HTTP " + n.status);
}
try {
n = JSON.parse(o);
} catch (t) {
throw new Error("Plik w repo nie jest poprawnym JSON-em");
}
return {
sha: e.sha,
doc: n
};
}
const t = "https://raw.githubusercontent.com/" + c.owner + "/" + c.repo + "/" + encodeURIComponent(c.branch || "main") + "/" + c.path + "?t=" + Date.now(), e = await _("GET", t, {
Accept: "application/json"
});
if (404 === e.status) return {
sha: null,
doc: H()
};
if (e.status < 200 || e.status >= 300) throw new Error("GitHub odczyt (raw): HTTP " + e.status);
return {
sha: null,
doc: await e.json()
};
}
async function R() {
const e = ("undefined" != typeof unsafeWindow && unsafeWindow ? unsafeWindow : window).getWmeSdk || window.getWmeSdk;
if ("function" != typeof e) return !1;
try {
return d = await e({
scriptId: t.sdkId || "progi-wme-dots",
scriptName: t.sdkName || "Progi"
}), !(!d || !d.Map);
} catch (e) {
return console.warn("[" + t.menu + "] SDK:", e), !1;
}
}
function U() {
try {
const t = d.Map.getMapCenter();
if (t && "number" == typeof t.lat && "number" == typeof t.lon) return [ t.lat, t.lon ];
} catch (t) {}
return null;
}
function K() {
try {
const t = d.Map.getZoomLevel();
return "number" == typeof t ? t : 0;
} catch (t) {
return 0;
}
}
function V() {
try {
const t = d.Map.getMapExtent();
if (Array.isArray(t) && 4 === t.length) return t;
} catch (t) {}
return null;
}
function Z(t) {
try {
const e = d.Map.getMapPixelFromLonLat({
lonLat: {
lat: t.lat,
lon: t.lon
}
});
if (e && "number" == typeof e.x && "number" == typeof e.y) return e;
} catch (t) {}
try {
const e = d.Map.getPixelFromLonLat({
lonLat: {
lat: t.lat,
lon: t.lon
}
});
if (e && "number" == typeof e.x && "number" == typeof e.y) return e;
} catch (t) {}
return null;
}
function X() {
if (g && g.isConnected) return g;
let e = null;
try {
e = d.Map.getMapViewportElement();
} catch (t) {
return null;
}
if (!e) return null;
try {
const t = window.getComputedStyle(e).position;
"static" !== t && t || (e.style.position = "relative");
} catch (t) {}
return g = document.createElement("div"), g.id = t.pre + "-overlay", g.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:9000", 
e.appendChild(g), w = new Map, et = 0, g;
}
function Q() {
const t = K();
return t ? t <= 15 ? 24 : t >= 17 ? 20 : 22 : 20;
}
function Y(t) {
return t >= 28 ? 4 : t >= 20 ? 3 : 2;
}
function iconSvg() {
return "przejscia" === t.store ? '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:66%;height:66%;display:block;pointer-events:none;filter:drop-shadow(0 1px 0 rgba(0,0,0,.35))"><g fill="#fff"><circle cx="12" cy="3.7" r="2.2"/><path d="M10.5 6.6 7 9.6l1.2 1.6 2.4-2 .9 2.8-2.3 3-2.4 3 1.6 1.2 2.3-2.8 2-2.3 2 4.7 1.8-.7-2.3-6 1.3-2.4 1.9 2.2 1.6-1.1-2.4-2.9-1.9-1.3z"/><rect x="3" y="19.2" width="4" height="2.3" rx=".6"/><rect x="10" y="19.2" width="4" height="2.3" rx=".6"/><rect x="17" y="19.2" width="4" height="2.3" rx=".6"/></g></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:68%;height:68%;display:block;pointer-events:none;filter:drop-shadow(0 1px 0 rgba(0,0,0,.35))"><g fill="#fff"><rect x="2" y="18.2" width="20" height="2.4" rx="1.2"/><path d="M4.6 18.2c.8-6.1 3.2-10.4 7.4-10.4s6.6 4.3 7.4 10.4z"/></g></svg>';
}
function $(e) {
const n = document.createElement("div");
return n.className = "pz-dot", n.dataset.id = e, n.style.cssText = function() {
const e = Q();
return "position:absolute;width:" + e + "px;height:" + e + "px;border-radius:" + t.radius + ";box-sizing:border-box;transform:translate(-50%,-50%);pointer-events:auto;cursor:pointer;border:" + Y(e) + "px solid #ffffff;box-shadow:0 0 0 2px rgba(0,0,0,.65), 0 3px 8px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;overflow:hidden";
}(), n.innerHTML = iconSvg(), n.addEventListener("mousedown", t => {
t.stopPropagation();
}, !0), n.addEventListener("click", t => {
t.preventDefault(), t.stopPropagation();
const n = p.get(e);
n && (t.altKey && t.shiftKey ? function(t) {
const e = p.get(t);
if (!e) return;
const n = !e.bad;
it(t, {
bad: n ? 1 : 0,
done: 0,
da: ""
}, (s[e.type] || e.type) + " · " + (n ? "błędne (nie ma w OSM)" : "z powrotem do dodania"));
}(e) : t.altKey ? function(t) {
const e = p.get(t);
if (!e) return;
const n = !e.done;
it(t, {
done: n ? 1 : 0,
bad: 0,
da: n ? (new Date).toLocaleDateString("sv-SE") : ""
}, (s[e.type] || e.type) + " · " + (n ? "dodane" : "do dodania"));
}(e) : at(n, 6e3));
}, !0), n.addEventListener("mouseenter", () => {
const t = p.get(e);
t && at(t, 0);
}), n.addEventListener("mouseleave", () => {
v || rt();
}), n;
}
function tt() {
if (!d || !l) return;
const t = X();
if (!t) return;
if (!1 === c.visible) return t.style.display = "none", void (z = []);
t.style.display = "block";
const e = V(), n = U();
let o = [];
for (const t of p.values()) u[W(t)] && (e && (t.lon < e[0] || t.lon > e[2] || t.lat < e[1] || t.lat > e[3]) || o.push(t));
o.length > 900 && n && (o.sort((t, e) => P(n[0], n[1], t.lat, t.lon) - P(n[0], n[1], e.lat, e.lon)), 
o = o.slice(0, 900));
const r = new Set;
for (const e of o) {
r.add(e.id);
let n = w.get(e.id);
n || (n = $(e.id), t.appendChild(n), w.set(e.id, n)), n.style.background = a[W(e)];
}
for (const [t, e] of w) r.has(t) || (e.remove(), w.delete(t));
z = o.map(t => t.id), (j ? j.querySelectorAll("[data-pz-counts]") : []).forEach(t => {
const e = {
todo: 0,
new: 0,
done: 0,
bad: 0,
gone: 0
};
for (const t of p.values()) e[W(t)]++;
t.textContent = e.todo + " do dodania · " + e.done + " dodane · " + e.bad + " błędne · " + e.new + " nowe · " + p.size + " razem";
}), f || ft("na mapie: " + o.length + " z " + p.size);
}
let et = 0;
function nt() {
if (!g || !g.isConnected) return;
const t = Q();
if (t !== et) {
et = t;
const e = Y(t);
for (const n of w.values()) n.style.width = t + "px", n.style.height = t + "px", 
n.style.borderWidth = e + "px";
}
for (const [t, e] of w) {
const n = p.get(t);
if (!n) continue;
const o = Z(n);
o ? (e.style.display = "", e.style.left = o.x + "px", e.style.top = o.y + "px") : e.style.display = "none";
}
}
function ot(e, n) {
const o = function() {
let t = document.getElementById("pz-hover");
return t || (t = document.createElement("div"), t.id = "pz-hover", document.body.appendChild(t)), 
t;
}();
o.innerHTML = function(e, n) {
const o = W(e), i = [];
return n && n.t ? i.push("w OSM od " + N(n.t) + (n.v > 1 ? " (v" + n.v + ")" : "")) : e.ot ? i.push("w OSM od " + N(e.ot)) : e.id && i.push("sprawdzam datę w OSM…"), 
t.extra && t.extra(e, i), e.da && i.push("dodane w Waze: " + e.da), e.note && i.push("„" + e.note + "”"), 
'<i style="background:' + a[o] + '"></i><b>' + q(s[e.type] || e.type) + "</b><span>" + q(r[o]) + "</span>" + (i.length ? "<em>" + q(i.join(" · ")) + "</em>" : "") + "<u>" + e.lat.toFixed(5) + ", " + e.lon.toFixed(5) + "</u>";
}(e, n), o.style.display = "flex";
}
function at(t, e) {
if (!t) return void rt();
k = t.id, v = e > 0 ? t.id : null, clearTimeout(v);
const n = ++S;
ot(t, null), t.ot || E[t.id] || async function(t) {
if (t.ot) return {
t: t.ot,
v: t.ov || 0
};
const e = E[t.id];
if (e) return e.miss ? null : e;
const n = (o = t.id, String(o).replace(/[^0-9]/g, ""));
var o;
if (!n) return null;
try {
const e = await _("GET", "https://api.openstreetmap.org/api/0.6/" + function(t) {
const e = String(t).charAt(0);
return "w" === e ? "way" : "r" === e ? "relation" : "node";
}(t.id) + "/" + n + "/1.json", {
Accept: "application/json"
});
if (e.status >= 200 && e.status < 300) {
const n = ((await e.json()).elements || [])[0];
if (n && n.timestamp) return E[t.id] = {
t: n.timestamp,
v: n.version || 1
}, O(), E[t.id];
}
return E[t.id] = {
miss: !0
}, O(), null;
} catch (t) {
return null;
}
}(t).then(e => {
n === S && k === t.id && ot(p.get(t.id) || t, e);
}), e > 0 && (v = setTimeout(() => {
v = null, rt();
}, e));
}
function rt() {
const t = document.getElementById("pz-hover");
t && (t.style.display = "none"), k = null;
}
function it(t, e, n) {
const o = p.get(t);
if (!o) return;
Object.assign(o, e, {
ts: Date.now()
}), b = Date.now();
const r = w.get(t);
r && (r.style.background = a[W(o)]), tt(), k === t && at(o, 0), n && mt(n), st();
}
function st() {
b = Date.now(), c.token ? (ft("zmiany czekają – auto-zapis co " + Math.round(5) + " min"), 
m || (m = setTimeout(() => {
m = null, async function() {
if (b && !f) try {
await ct("Aktualizacja bazy " + t.gen + " (WME)");
} catch (t) {}
}();
}, 3e5))) : ft("auto-zapis wstrzymany – wpisz token w Ustawieniach bazy");
}
async function ct(e) {
if (!c.token) throw new Error("brak tokenu");
if (f) return null;
f = !0, ft("auto-zapis: wysyłam…");
try {
const n = await async function(e, n) {
if (!c.token) throw new Error("zapis wymaga tokenu GitHub (Ustawienia bazy w menu Layers)");
let o = e;
for (let e = 0; e < 3; e++) {
const a = await F(), r = G(a.doc, o), i = {
message: n || "Aktualizacja bazy " + t.gen + " (WME)",
branch: c.branch || "main",
content: A(JSON.stringify(r))
};
a.sha && (i.sha = a.sha);
const s = await _("PUT", J(), {
Authorization: "Bearer " + c.token,
Accept: "application/vnd.github+json",
"Content-Type": "application/json"
}, JSON.stringify(i));
if (409 !== s.status && 412 !== s.status && 422 !== s.status) {
if (s.status < 200 || s.status >= 300) throw new Error("GitHub zapis: HTTP " + s.status);
return r;
}
await L(500 + 900 * e), o = r;
}
throw new Error("konflikt zapisu – spróbuj ponownie");
}(H(), e);
B(n), b = 0;
const o = (new Date).toLocaleTimeString("pl-PL");
return tt(), setTimeout(() => ft("auto-zapis ✓ " + o), 60), n;
} catch (t) {
throw ft("auto-zapis: błąd (" + t.message + ") – ponawiam co 15 s"), t;
} finally {
f = !1;
}
}
async function pt(e) {
if (!y) {
y = !0;
try {
const {doc: n} = await F(), o = B(n);
(o.length || e) && tt(), f || ft("baza: " + p.size + " " + t.gen + (o.length ? " · nowe z GitHuba: " + o.length : ""));
} catch (t) {
const e = c.token ? " – sprawdź token (Contents: read/write) i połączenie" : " – sprawdź internet; bez tokenu czytamy raw.githubusercontent.com";
ft("błąd odczytu: " + t.message + e);
} finally {
y = !1;
}
}
}
function ut() {
return '<div class="pz-h" data-pz-min><button type="button">' + (c.collapsed ? "▸" : "▾") + "</button><b>" + t.title + "</b><span>v" + e + '</span></div><div class="pz-body"' + (c.collapsed ? ' style="display:none"' : "") + '><div class="pz-counts" data-pz-counts></div>' + i.map(t => '<label class="pz-f"><input type="checkbox" data-f="' + t + '"' + (u[t] ? " checked" : "") + '><i style="background:' + a[t] + '"></i>' + r[t] + "</label>").join("") + '<div class="pz-row"><label class="pz-f"><input type="checkbox" data-vis' + (!1 === c.visible ? "" : " checked") + '><i style="background:#9ca3af"></i>kropki</label><button class="pz-b" data-refresh type="button">Odśwież</button><button class="pz-b" data-push type="button">Wyślij</button><button class="pz-b" data-dash type="button">Strona</button></div><details class="pz-set"><summary>Ustawienia bazy</summary><input type="text" data-cfg="repo" value="' + q(c.owner + "/" + c.repo) + '" placeholder="użytkownik/repo"><input type="text" data-cfg="branch" value="' + q(c.branch) + '" placeholder="gałąź"><input type="text" data-cfg="path" value="' + q(c.path) + '" placeholder="' + t.path + '"><input type="password" data-cfg="token" value="' + q(c.token) + '" placeholder="token GitHub (zapis)"><input type="text" data-cfg="dash" value="' + q(c.dash) + '" placeholder="adres strony (opcjonalnie)"><div class="pz-row"><button class="pz-b" data-save type="button">Zapisz i połącz</button></div></details><div class="pz-st" data-pz-status></div></div>';
}
function dt(e) {
j = e;
const n = e.querySelector("[data-pz-min]");
n && (n.onclick = () => {
const t = e.querySelector(".pz-body"), o = "none" !== t.style.display;
t.style.display = o ? "none" : "block";
const a = n.querySelector("button");
a && (a.textContent = o ? "▸" : "▾"), c.collapsed = o, I();
}), e.querySelectorAll("[data-f]").forEach(t => {
t.onchange = () => {
u[t.dataset.f] = t.checked, c.filters = {
...u
}, I(), tt(), nt();
};
});
const o = e.querySelector("[data-vis]");
o && (o.onchange = t => {
c.visible = t.target.checked, I(), tt(), nt();
});
const a = e.querySelector("[data-refresh]");
a && (a.onclick = () => pt(!0));
const r = e.querySelector("[data-push]");
r && (r.onclick = () => {
clearTimeout(m), m = null, ct("Ręczna aktualizacja bazy " + t.gen + " (WME)").catch(t => mt(t.message));
});
const i = e.querySelector("[data-dash]");
i && (i.onclick = () => {
try {
window.open(function() {
if (c.dash) return c.dash;
const t = c.repo || "";
return t.toLowerCase() === String(c.owner || "").toLowerCase() + ".github.io" ? "https://" + t + "/" : "https://" + c.owner + ".github.io/" + t + "/";
}(), t.win);
} catch (t) {
mt("Nie udało się otworzyć strony");
}
});
const s = e.querySelector("[data-save]");
s && (s.onclick = async () => {
const n = t => (e.querySelector('[data-cfg="' + t + '"]').value || "").trim();
let o = n("repo");
if (o = o.split("github.com/").pop().split("?")[0], o.endsWith(".git") && (o = o.slice(0, -4)), 
o && o.indexOf("/") > 0) {
const t = o.split("/");
c.owner = t[0], c.repo = t[1];
} else if (o) return void mt("Podaj repo jako użytkownik/repo");
c.branch = n("branch") || "main", c.path = n("path") || t.path, c.token = n("token"), 
c.dash = n("dash"), I(), mt("Zapisano ustawienia"), await pt(!0);
}), ft(h), function() {
const t = {
todo: 0,
new: 0,
done: 0,
bad: 0,
gone: 0
};
for (const e of p.values()) t[W(e)]++;
const e = t.todo + " do dodania · " + t.done + " dodane · " + t.bad + " błędne · " + t.new + " nowe · " + p.size + " razem";
(j ? j.querySelectorAll("[data-pz-counts]") : []).forEach(t => {
t.textContent = e;
});
}();
}
function lt() {
if (document.getElementById(o)) return !0;
const e = document.querySelector('#layer-switcher-region [class*="scrollable"] > ul') || document.querySelector("#layer-switcher-region ul.togglers--RNmLJ") || document.querySelector("#layer-switcher-region .scrollable ul") || document.querySelector("#layer-switcher-region ul") || document.querySelector(".layer-switcher .menu .scrollable ul");
if (!e) return !1;
const n = document.createElement("li");
n.id = o, n.className = "group--Ba0d7 pz-menu", n.style.listStyle = "none", n.innerHTML = ut(), 
e.appendChild(n), dt(n);
const a = document.getElementById(t.pre + "-fallback");
return a && a.remove(), !0;
}
function ft(t) {
h = t, (j ? j.querySelectorAll("[data-pz-status]") : []).forEach(e => {
e.textContent = t;
});
}
function mt(t) {
let e = document.getElementById("pz-toast");
e || (e = document.createElement("div"), e.id = "pz-toast", document.body.appendChild(e)), 
e.textContent = t, e.classList.add("on"), clearTimeout(mt._t), mt._t = setTimeout(() => e.classList.remove("on"), 2400);
}
function yt() {
if (d && l && !1 !== c.visible) {
const t = function() {
const t = U(), e = V(), n = g && g.parentElement ? g.parentElement.clientWidth + "x" + g.parentElement.clientHeight : "";
return [ K(), t ? t[0].toFixed(5) : "", t ? t[1].toFixed(5) : "", e ? e.map(t => Number(t).toFixed(4)).join(",") : "", n ].join("|");
}();
t !== x && (x = t, tt()), nt();
}
requestAnimationFrame(yt);
}
async function ht() {
const e = function() {
try {
const e = T(t.store + ".cfg");
if (e) return JSON.parse(e);
} catch (t) {}
return null;
}();
if (e && (c = {
...n,
...e
}), t.inherit && !c.token) try {
const e = T(t.inherit);
if (e) {
const t = JSON.parse(e);
t && t.token && (c.token = t.token, t.owner && (c.owner = t.owner), t.repo && (c.repo = t.repo), 
t.branch && (c.branch = t.branch));
}
} catch (t) {}
Object.assign(u, n.filters, e && e.filters || {}), function() {
try {
const e = T(t.store + ".osm");
e && Object.assign(E, JSON.parse(e));
} catch (t) {}
}(), function() {
if (document.getElementById("pz-style")) return;
const t = document.createElement("style");
t.id = "pz-style", t.textContent = [ ".pz-menu{font:12px/1.45 system-ui,Segoe UI,Roboto,sans-serif}",
".pz-menu .pz-h,.pz-menu .pz-h{display:flex;align-items:center;gap:6px;padding:4px 6px;cursor:pointer;font-weight:600}",
".pz-menu .pz-h span,.pz-menu .pz-h span{font-weight:400;opacity:.6;font-size:10px}",
".pz-menu .pz-h button,.pz-menu .pz-h button{background:none;border:0;color:inherit;cursor:pointer;font-size:12px;padding:0 2px}",
".pz-menu .pz-body,.pz-menu .pz-body{padding:2px 6px 8px}",
".pz-menu .pz-counts,.pz-menu .pz-counts{opacity:.75;font-size:11px;margin-bottom:4px}",
".pz-menu label.pz-f,.pz-menu label.pz-f{display:flex;align-items:center;gap:6px;padding:2px 0;cursor:pointer;font-size:12px}",
".pz-menu label.pz-f i,.pz-menu label.pz-f i{width:11px;height:11px;border-radius:50%;display:inline-block;flex:0 0 auto}",
".pz-menu .pz-row,.pz-menu .pz-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}",
".pz-menu button.pz-b,.pz-menu button.pz-b{background:rgba(127,127,127,.18);border:1px solid rgba(127,127,127,.45);color:inherit;border-radius:5px;padding:2px 8px;cursor:pointer;font:inherit}",
".pz-menu details.pz-set,.pz-menu details.pz-set{margin-top:6px;border-top:1px solid rgba(127,127,127,.3);padding-top:5px}",
".pz-menu details.pz-set summary,.pz-menu details.pz-set summary{cursor:pointer;opacity:.8;font-size:11px}",
".pz-menu input[type=text],.pz-menu input[type=password],.pz-menu input[type=text],.pz-menu input[type=password]{width:100%;box-sizing:border-box;margin-top:4px;background:rgba(127,127,127,.12);border:1px solid rgba(127,127,127,.45);border-radius:4px;color:inherit;padding:2px 5px;font:inherit}",
".pz-menu .pz-st,.pz-menu .pz-st{font-size:10px;opacity:.7;margin-top:5px;min-height:13px}",
"#pz-fallback,#prz-fallback{position:fixed;right:14px;bottom:14px;z-index:100000;width:255px;padding:2px;border-radius:8px;background:#1b2029;color:#e6e9ef;border:1px solid #2d3442;box-shadow:0 8px 24px rgba(0,0,0,.4)}",
"#prz-fallback{bottom:170px}",
"#pz-hover{position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:100002;display:none;align-items:center;gap:8px;",
"background:rgba(17,24,39,.95);color:#fff;border:1px solid #374151;border-radius:9px;padding:7px 13px;font:13px system-ui,sans-serif;",
"box-shadow:0 6px 20px rgba(0,0,0,.35);pointer-events:none;max-width:92vw;white-space:nowrap;overflow:hidden}",
"#pz-hover i{width:12px;height:12px;border-radius:50%;display:inline-block;flex:0 0 auto}",
"#pz-hover em{font-style:normal;opacity:.85}",
"#pz-hover u{text-decoration:none;opacity:.55;font-size:11px}",
"#pz-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:100003;background:#111827;color:#fff;",
"border:1px solid #374151;border-radius:8px;padding:7px 13px;font:13px system-ui,sans-serif;opacity:0;transition:opacity .25s;pointer-events:none}",
"#pz-toast.on{opacity:1}" ].join("\n"), 
document.head.appendChild(t);
}();
let a = 0;
const r = setInterval(() => {
a++, lt() ? clearInterval(r) : a > 40 && (clearInterval(r), function() {
if (document.getElementById(o) || document.getElementById(t.pre + "-fallback")) return;
const e = document.createElement("div");
e.id = t.pre + "-fallback", e.className = "pz-menu", e.innerHTML = ut(), document.body.appendChild(e), 
dt(e);
}());
}, 1e3);
lt(), setInterval(() => {
document.getElementById(o) || lt();
}, 4e3), ft("czekam na WME SDK…");
for (let t = 0; t < 90 && !l; t++) {
if (await R()) {
l = !0;
break;
}
await L(1e3);
}
l ? (X(), x = "", requestAnimationFrame(yt), await pt(!0), setInterval(() => {
"visible" !== document.visibilityState || f || pt(!1);
}, 1e3 * Math.max(10, c.interval || 20)), setInterval(() => {
b && !f && c.token && !m && st();
}, 3e4)) : ft("brak WME SDK – odśwież edytor (F5)");
}
"function" == typeof GM_registerMenuCommand && (GM_registerMenuCommand(t.menu + ": odśwież bazę", () => pt(!0)), 
GM_registerMenuCommand(t.menu + ": wyślij zmiany teraz", () => {
clearTimeout(m), m = null, ct("Ręczna aktualizacja bazy " + t.gen + " (WME)").catch(t => mt(t.message));
}), GM_registerMenuCommand(t.menu + ": pokaż/ukryj menu", () => {
const e = document.getElementById(o) || document.getElementById(t.pre + "-fallback");
if (!e) return;
const n = e.querySelector(".pz-body");
n.style.display = "none" === n.style.display ? "block" : "none";
})), "loading" === document.readyState ? document.addEventListener("DOMContentLoaded", ht) : ht();
}
[ {
pre: "pz",
store: "progi",
path: "data/progi.json",
title: "Progi by Miodeq",
version: "3.2.0",
gen: "progów",
menu: "Progi",
win: "progi-wme",
sdkId: "progi-wme-dots",
sdkName: "Progi zwalniające",
radius: "50%",
types: {
bump: "bump (próg)",
hump: "hump (garb)",
table: "table (płaski)",
cushion: "cushion (poduszka)"
}
}, {
pre: "prz",
store: "przejscia",
path: "data/przejscia.json",
title: "Przejścia by Miodeq",
version: "1.2.0",
gen: "przejść",
menu: "Przejścia",
win: "przejscia-wme",
sdkId: "przejscia-wme-dots",
sdkName: "Przejścia wielopasmowe",
radius: "4px",
inherit: "progi.cfg",
types: {
crossing: "przejście (droga wielopasmowa)"
},
extra: function(t, e) {
t.r && e.push(t.r + (t.ln ? " · " + t.ln : "")), "" !== t.jd && null != t.jd && e.push(t.jd > 900 ? "skrzyżowanie daleko" : "skrzyżowanie " + t.jd + " m" + (t.jc ? " · przejść przy skrzyżowaniu: " + t.jc : "")), 
t.fl && e.push("światła ostrzegawcze");
}
} ].forEach(function(e) {
t(e);
});
}();
