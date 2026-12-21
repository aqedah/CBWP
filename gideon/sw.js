/* 오프라인: 앱은 인터넷이 될 때마다 새로 받고(네트워크 먼저), 글꼴 · 아이콘 · 도구는 한 번 받은 것을 계속 써요.
   팀 자료는 Firestore가 따로 기기에 보관해요. */
const V="gdn-v7";
const SHELL=["./","index.html","manifest.webmanifest","icons/favicon.svg","icons/icon-192.png","icons/icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("gdn-")&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(/googleapis\.com$|firebaseio\.com$|identitytoolkit|securetoken/.test(u.hostname)&&!/fonts\.googleapis\.com/.test(u.hostname))return;
  /* 교육부 캘린더를 읽어 주는 웹 앱(Apps Script)은 보관하지 않고 늘 새로 받아요.
     아래 「한 번 받은 것을 계속 쓰기」에 걸려, 달마다 처음 받은 답이 굳어 캘린더에서 고치거나 지운 것이 영영 안 보이던 것 (2026-12-21) */
  if(/(^|\.)script\.google\.com$|(^|\.)script\.googleusercontent\.com$/.test(u.hostname))return;
  if(u.origin===location.origin&&!/\/icons\//.test(u.pathname)){
    /* 화면을 여는 요청(nav)일 때만, 인터넷이 안 되면 보관해 둔 첫 화면을 대신 줘요. 정상 응답만 보관해요 —
       전에는 서버 오류(503) 화면도 보관돼 다음 오프라인 첫 화면이 됐고, 스크립트 같은 다른 요청에도 첫 화면을 줬어요 (GPT 1차 G46 · G47, 2026-12-21).
       화면은 주소가 달라도(./ · index.html · ?c=…) 같은 앱이라, 받은 최신본을 "index.html" 이름으로도 함께 보관해요(옛 판과 새 판이 섞이지 않게) */
    const nav=r.mode==="navigate";
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>{c.put(r,nav?cp.clone():cp);if(nav)c.put("index.html",cp);});return res;}
        if(nav&&res.status>=500)return caches.match(r).then(m=>m||caches.match("index.html")).then(m=>m||res);return res;})
      .catch(()=>caches.match(r).then(m=>m||(nav?caches.match("index.html"):Response.error()))));return;}
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==="opaque"){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}return res;})));});
