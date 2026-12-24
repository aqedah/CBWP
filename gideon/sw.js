/* 오프라인: 앱은 인터넷이 될 때마다 새로 받고(네트워크 먼저), 글꼴 · 아이콘 · 도구는 한 번 받은 것을 계속 써요.
   팀 자료는 Firestore가 따로 기기에 보관해요. */
const V="gdn-v13";
const SHELL=["./","index.html","manifest.webmanifest","icons/favicon.svg","icons/icon-192.png","icons/icon-512.png"];
/* 저장소 도구(Firebase): 처음 설치할 때 함께 받아 둬요. 전에는 설치 전에 읽은 도구가 보관되지 않아, 설치 직후 인터넷이 끊기면 앱이 안 열렸어요 (GPT 2차 G47) */
const EXT=["app","auth","firestore"].map(x=>"https://www.gstatic.com/firebasejs/10.14.1/firebase-"+x+"-compat.js");
const ROOT=new URL(self.registration.scope).pathname;
/* 도구는 「제대로 받았는지 확인할 수 있는 방식」(cors)으로 받아, 정상(200)일 때만 보관해요. v8 에서는 확인할 수 없는 방식(no-cors)으로 받아
   그대로 보관해서, 설치하는 순간에만 서버가 오류(503)를 주면 그 오류가 굳어 인터넷이 돌아와도 앱이 안 열렸어요 (GPT 3차 G113).
   보관함 이름을 v9 로 올려 예전에 잘못 보관된 것도 비워요 */
const okGet=u=>fetch(u,{mode:"cors",credentials:"omit"});
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL).then(()=>Promise.all(EXT.map(u=>okGet(u).then(res=>res.ok?c.put(u,res):null).catch(()=>{}))))).then(()=>self.skipWaiting()));});
/* 공지 휴대폰 알림: 도착하면 띄우고, 누르면 앱의 홈(공지)으로 */
self.addEventListener("push",e=>{let d={};try{d=e.data?e.data.json():{};}catch(_){}
  /* 열려 있는 앱에 「도착했다」고 알려요(시험 알림이 어디서 막히는지 가려내려고) */
  const tell=()=>self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>cs.forEach(c=>c.postMessage({got:d.id||"bare"}))).catch(()=>{});
  e.waitUntil(tell().then(()=>self.registration.showNotification(d.t||"기드온 공지",{body:d.b||"새 공지가 있어요. 눌러서 확인해 주세요.",tag:"notice-"+(d.id||"n"),icon:"icons/icon-192.png",lang:"ko",vibrate:[200,100,200]}))
    /* 아이콘 숫자(아이폰 · PC에 설치한 앱): 앱을 닫은 동안 온 공지 알림을 세어 올려요. 시험 알림은 세지 않아요. 앱을 열면 앱이 「확인하지 않은 공지」 수로 다시 맞춰요.
       여기서 getNotifications() 를 부르면 안 돼요: 띄우는 중인 알림이 사라져요 (2026-12-24 — gdn-v12 에서 공지 알림이 안 오던 까닭. 두 개가 잇달아 오면 하나가 없어지는 것을 시험으로 확인) */
    .then(()=>{if(!d.id||/^test-/.test(d.id)||!self.navigator||!self.navigator.setAppBadge)return;
      return caches.open("badge-gdn").then(c=>c.match("n").then(r=>r?r.text():"0").then(t=>{const n=(parseInt(t,10)||0)+1;return c.put("n",new Response(String(n))).then(()=>self.navigator.setAppBadge(n));})).catch(()=>{});}));});
self.addEventListener("notificationclick",e=>{e.notification.close();const root=self.registration.scope;
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{const c=cs.find(c=>c.url.startsWith(root)&&!/[?&]demo=/.test(c.url));if(c){c.postMessage({go:"home"});return c.focus();}return self.clients.openWindow(root+"#home");}));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("gdn-")&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(/googleapis\.com$|firebaseio\.com$|identitytoolkit|securetoken/.test(u.hostname)&&!/fonts\.googleapis\.com/.test(u.hostname))return;
  /* 교육부 캘린더를 읽어 주는 웹 앱(Apps Script)은 보관하지 않고 늘 새로 받아요.
     아래 「한 번 받은 것을 계속 쓰기」에 걸려, 달마다 처음 받은 답이 굳어 캘린더에서 고치거나 지운 것이 영영 안 보이던 것 (2026-12-21) */
  if(/(^|\.)script\.google\.com$|(^|\.)script\.googleusercontent\.com$/.test(u.hostname))return;
  if(u.origin===location.origin&&!/\/icons\//.test(u.pathname)){
    /* 앱 화면을 여는 요청(주소가 앱 첫 주소이거나 index.html, 뒤에 ?c=… · ?demo=1 이 붙어도 같은 앱)은 보관본을 하나만 둬요("index.html").
       전에는 주소마다 따로 보관해서, 예전에 열어 본 공유 주소 · 체험판은 오프라인에서 옛 판이 떴어요 (GPT 2차 G46).
       정상으로 받은 HTML 만 보관해요 — 같은 폴더의 다른 파일(sw.js)을 주소창에서 열어도 그 글이 첫 화면으로 보관되지 않게 (GPT 2차 G90) */
    const nav=r.mode==="navigate";const app=nav&&(u.pathname===ROOT||u.pathname===ROOT+"index.html");
    const html=res=>/text\/html/i.test(res.headers.get("content-type")||"");
    if(app){e.respondWith(fetch(r).then(res=>{if(res.ok&&html(res)){const cp=res.clone();caches.open(V).then(c=>c.put("index.html",cp));return res;}
          if(res.status>=500)return caches.match("index.html").then(m=>m||res);return res;})
        .catch(()=>caches.match("index.html").then(m=>m||caches.match("./")).then(m=>m||Response.error())));return;}
    /* 그 밖의 같은 곳 파일(manifest 등): 새로 받고, 안 되면 보관본. 화면이 아닌 요청에는 첫 화면을 주지 않아요 */
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}return res;})
      .catch(()=>caches.match(r).then(m=>m||Response.error())));return;}
  /* 다른 곳의 파일(글꼴 · 도구): 보관본이 있으면 그것, 없으면 받아서 「정상인 것만」 보관해요. 확인할 수 없는 응답(opaque)은 보관하지 않고 그때그때 받아요 (G113) */
  const keep=res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}return res;};
  e.respondWith(caches.match(r).then(m=>m||(r.mode==="no-cors"?okGet(r.url).then(res=>res.ok?keep(res):fetch(r)).catch(()=>fetch(r)):fetch(r).then(keep))));});
