/* 오프라인: 앱은 인터넷이 될 때마다 새로 받고(네트워크 먼저), 글꼴 · 아이콘 · 도구는 한 번 받은 것을 계속 써요.
   팀 자료는 Firestore가 따로 기기에 보관해요. */
const V="gdn-v4";
const SHELL=["./","index.html","manifest.webmanifest","icons/favicon.svg","icons/icon-192.png","icons/icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("gdn-")&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(/googleapis\.com$|firebaseio\.com$|identitytoolkit|securetoken/.test(u.hostname)&&!/fonts\.googleapis\.com/.test(u.hostname))return;
  if(u.origin===location.origin&&!/\/icons\//.test(u.pathname)){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res;}).catch(()=>caches.match(r).then(m=>m||caches.match("index.html"))));return;}
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==="opaque"){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}return res;})));});
