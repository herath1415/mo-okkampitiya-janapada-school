import {GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET,AUTH_SECRET,isAdminEmail,roleForEmail} from "./lib/auth-config.js";
const TYPES={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",json:"application/json",txt:"text/plain; charset=utf-8",webp:"image/webp",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",svg:"image/svg+xml",ico:"image/x-icon",woff2:"font/woff2",webmanifest:"application/manifest+json"};
const ALLOWED=new Set(["api.papermaster.lk","www.paceinstitute.lk","paceinstitute.lk"]);
const PAPER_CACHE="public, max-age=2592000, stale-while-revalidate=604800, stale-if-error=604800";
function paperHeaders(src,download,name){
  const h=new Headers();
  h.set("Content-Type","application/pdf");
  h.set("Cache-Control",PAPER_CACHE);
  h.set("Accept-Ranges","bytes");
  for(const k of ["content-length","content-range","etag","last-modified"]){const v=src&&src.get(k);if(v)h.set(k,v)}
  if(download){const safe=String(name||"paper.pdf").replace(/[\r\n"\\/]+/g," ").slice(0,180)||"paper.pdf";h.set("Content-Disposition","attachment; filename*=UTF-8''"+encodeURIComponent(safe))}else h.set("Content-Disposition","inline");
  return h;
}
async function fetchOrigin(target,range){
  const headers={"User-Agent":"Mozilla/5.0 (compatible; JanapadaSchool/1.0)","Accept":"application/pdf,*/*","Accept-Encoding":"identity"};
  if(range)headers["Range"]=range;
  return fetch(target,{headers,redirect:"follow",cf:{cacheEverything:true,cacheTtl:2592000}});
}
async function paperProxy(req,url,ctx){
  const target=url.searchParams.get("u")||"";
  let t; try{t=new URL(target)}catch(e){return new Response("Bad request",{status:400})}
  if(t.protocol!=="https:"||!ALLOWED.has(t.hostname))return new Response("Forbidden",{status:403});
  const download=!!url.searchParams.get("download");const dlName=url.searchParams.get("name")||"";
  const range=req.headers.get("range");
  const cache=caches.default;
  const cacheKey=new Request(url.origin+"/api/paper?u="+encodeURIComponent(target));
  // Full copy already at the edge: answer range requests by slicing it (fast, no origin).
  const cached=await cache.match(cacheKey).catch(()=>null);
  if(cached){
    if(range){
      const m=/bytes=(\d*)-(\d*)/.exec(range);
      const buf=await cached.arrayBuffer();const total=buf.byteLength;
      let start=m&&m[1]?parseInt(m[1],10):0;
      let end=m&&m[2]?parseInt(m[2],10):total-1;
      if(m&&!m[1]&&m[2]){start=Math.max(0,total-parseInt(m[2],10));end=total-1}
      end=Math.min(end,total-1);
      if(start>end)return new Response("Range not satisfiable",{status:416,headers:{"Content-Range":`bytes */${total}`}});
      const h=paperHeaders(null,download,dlName);
      h.set("Content-Range",`bytes ${start}-${end}/${total}`);
      h.set("Content-Length",String(end-start+1));
      h.set("X-Paper-Cache","HIT");
      return new Response(buf.slice(start,end+1),{status:206,headers:h});
    }
    const h=paperHeaders(cached.headers,download,dlName);h.set("X-Paper-Cache","HIT");
    return new Response(cached.body,{status:200,headers:h});
  }
  const res=await fetchOrigin(t.toString(),range);
  if(!res.ok&&res.status!==206)return new Response("Paper unavailable",{status:502});
  if(range&&res.status===206){
    // Warm the edge cache with the full file in the background for next time.
    if(ctx&&ctx.waitUntil)ctx.waitUntil((async()=>{
      try{const full=await fetchOrigin(t.toString(),null);
        if(full.ok)await cache.put(cacheKey,new Response(full.body,{status:200,headers:paperHeaders(full.headers,false)}));
      }catch(e){}
    })());
    const h=paperHeaders(res.headers,download,dlName);h.set("X-Paper-Cache","MISS-RANGE");
    return new Response(res.body,{status:206,headers:h});
  }
  // Origin ignored the range and sent the whole file: buffer it, cache the
  // full copy at the edge, and answer with just the requested slice so
  // pdf.js gets page 1 fast instead of waiting for the entire PDF.
  const buf=await res.arrayBuffer();const total=buf.byteLength;
  if(ctx&&ctx.waitUntil)ctx.waitUntil(cache.put(cacheKey,new Response(buf.slice(0),{status:200,headers:paperHeaders(null,false)})).catch(()=>{}));
  if(range){
    const m=/bytes=(\d*)-(\d*)/.exec(range);
    let start=m&&m[1]?parseInt(m[1],10):0;
    let end=m&&m[2]?parseInt(m[2],10):total-1;
    if(m&&!m[1]&&m[2]){start=Math.max(0,total-parseInt(m[2],10));end=total-1}
    end=Math.min(end,total-1);
    if(start>end)return new Response("Range not satisfiable",{status:416,headers:{"Content-Range":`bytes */${total}`}});
    const h=paperHeaders(null,download,dlName);
    h.set("Content-Range",`bytes ${start}-${end}/${total}`);
    h.set("Content-Length",String(end-start+1));
    h.set("X-Paper-Cache","MISS-SLICED");
    return new Response(buf.slice(start,end+1),{status:206,headers:h});
  }
  const h=paperHeaders(null,download,dlName);h.set("Content-Length",String(total));h.set("X-Paper-Cache","MISS");
  return new Response(buf,{status:200,headers:h});
}

// Feedback (adapted from Website-N-TECH feedback actions): rating,
// reactions, replies, reply likes, own edit/delete within 6h, pinned first.
// Storage is the FeedbackStore Durable Object's SQLite database: one row
// per feedback/reaction/reply (indexed), so there is no list-size cap and
// nothing is dropped as posts grow (100k+ rows is fine). Listing is
// keyset-paginated (cursor), so a page load only reads ~10 rows.
const FB_EMOJI=["👍","❤️","🙏","😲","😢","😡"];
async function fbHash(x){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("janapada-feedback:"+x));return[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,"0")).join("")}
const fbClean=(v,max)=>typeof v==="string"?v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").trim().slice(0,max):"";

// Google login (NextAuth-style OAuth code flow, implemented in the Worker
// because this site is a static export + Worker, so NextAuth server routes
// cannot run here). Client id/secret, session secret and the admin list
// come from lib/auth-config.js (not Worker env); redirect URI per domain:
//   https://<domain>/api/auth/callback/google
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const b64uEnc=o=>b64u(new TextEncoder().encode(JSON.stringify(o)));
function b64uDec(x){try{return JSON.parse(atob(String(x).replace(/-/g,"+").replace(/_/g,"/")))}catch(e){return null}}
async function hmac(secret,data){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return b64u(await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(data)))}
function cookies(req){const o={};for(const part of (req.headers.get("cookie")||"").split(";")){const i=part.indexOf("=");if(i>0)o[part.slice(0,i).trim()]=decodeURIComponent(part.slice(i+1).trim())}return o}
const googleConfigured=()=>!!(GOOGLE_CLIENT_ID&&GOOGLE_CLIENT_SECRET&&AUTH_SECRET);
async function makeSession(env,user){const payload=b64uEnc({...user,exp:Date.now()+30*24*3600*1000});return payload+"."+await hmac(AUTH_SECRET,payload)}
async function readSession(req,env){if(!AUTH_SECRET)return null;const v=cookies(req).janapada_session;if(!v)return null;const[payload,sig]=v.split(".");if(!payload||!sig)return null;
 const expect=await hmac(AUTH_SECRET,payload);if(expect.length!==sig.length)return null;let diff=0;for(let i=0;i<sig.length;i++)diff|=expect.charCodeAt(i)^sig.charCodeAt(i);if(diff)return null;
 const u=b64uDec(payload);return u&&u.sub&&u.exp>Date.now()?u:null}
const safeReturn=v=>(typeof v==="string"&&v.startsWith("/")&&!v.startsWith("//"))?v.slice(0,200):"/feedback";
async function authRoutes(req,env,url){
 const json=o=>new Response(JSON.stringify(o),{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
 if(url.pathname==="/api/auth/config")return json({ok:true,google:googleConfigured(env)});
 if(url.pathname==="/api/auth/me"){const u=await readSession(req,env);return json({ok:true,user:u?{name:u.name,email:u.email,picture:roleForEmail(u.email)==="school"?"/logo.webp":u.picture,isAdmin:isAdminEmail(u.email),role:roleForEmail(u.email)}:null,google:googleConfigured(env)})}
 if(url.pathname==="/api/auth/logout"){const to=safeReturn(url.searchParams.get("return_to"));
  return new Response(null,{status:302,headers:{Location:to,"Set-Cookie":"janapada_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"}})}
 if(url.pathname==="/api/auth/google/login"){
  if(!googleConfigured(env))return new Response("Google login is not configured yet.",{status:503});
  const state=crypto.randomUUID(),to=safeReturn(url.searchParams.get("return_to"));
  const q=new URLSearchParams({client_id:GOOGLE_CLIENT_ID,redirect_uri:url.origin+"/api/auth/callback/google",response_type:"code",scope:"openid email profile",prompt:"select_account",state});
  return new Response(null,{status:302,headers:{Location:"https://accounts.google.com/o/oauth2/v2/auth?"+q,
   "Set-Cookie":`janapada_oauth=${state}|${encodeURIComponent(to)}; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=600`}})}
 if(url.pathname==="/api/auth/callback/google"){
  if(!googleConfigured(env))return new Response("Google login is not configured yet.",{status:503});
  const saved=cookies(req).janapada_oauth||"",[state,toEnc]=saved.split("|");
  if(!state||state!==url.searchParams.get("state"))return new Response("Login failed (state). Please try again.",{status:400});
  const code=url.searchParams.get("code");if(!code)return new Response("Login failed. Please try again.",{status:400});
  const tr=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},
   body:new URLSearchParams({code,client_id:GOOGLE_CLIENT_ID,client_secret:GOOGLE_CLIENT_SECRET,redirect_uri:url.origin+"/api/auth/callback/google",grant_type:"authorization_code"})});
  const tok=await tr.json().catch(()=>({}));if(!tr.ok||!tok.id_token)return new Response("Login failed. Please try again.",{status:502});
  const vr=await fetch("https://oauth2.googleapis.com/tokeninfo?id_token="+encodeURIComponent(tok.id_token));
  const info=await vr.json().catch(()=>({}));
  if(!vr.ok||info.aud!==GOOGLE_CLIENT_ID||!info.sub)return new Response("Login failed. Please try again.",{status:502});
  const user={sub:String(info.sub),name:fbClean(info.name||info.email||"Google user",60),email:fbClean(info.email||"",120),picture:fbClean(info.picture||"",500)};
  const session=await makeSession(env,user);
  const headers=new Headers({Location:safeReturn(decodeURIComponent(toEnc||""))});
  headers.append("Set-Cookie",`janapada_session=${session}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30*24*3600}`);
  headers.append("Set-Cookie","janapada_oauth=; Path=/api/auth; HttpOnly; Secure; SameSite=Lax; Max-Age=0");
  return new Response(null,{status:302,headers})}
 return null;
}

async function feedbackApi(req,env){try{return await feedbackApiInner(req,env)}catch(e){return new Response(JSON.stringify({ok:false,error:String(e&&e.message||e)}),{status:500,headers:{"Content-Type":"application/json"}})}}
async function feedbackApiInner(req,env){
 const json=o=>new Response(JSON.stringify(o),{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
 if(req.method!=="POST")return json({ok:false,items:[],total:0,nextCursor:null,hasMore:false,viewer:{loggedIn:false,name:"",postCount:0}});
 let body={};try{body=await req.json()}catch(e){}
 const session=await readSession(req,env);
 let name,hash,picture="",email="",isAdmin=false,role=null;
 if(session){name=session.name;hash=await fbHash("google:"+session.sub);picture=session.picture||"";email=session.email||"";
  isAdmin=isAdminEmail(email);role=roleForEmail(email);if(role==="school")picture="/logo.webp";}
 else if(googleConfigured(env)){name="";hash="";}
 else{name=fbClean(body.name,60);const device=fbClean(body.deviceId,100);hash=device?await fbHash(device):"";}
 const loggedIn=!!(hash&&name.length>=2);
 const stub=env.FEEDBACK_DO.get(env.FEEDBACK_DO.idFromName("main"));
 return stub.fetch("https://do/api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
  action:String(body.action||""),id:String(body.id||""),replyId:String(body.replyId||""),
  emoji:String(body.emoji||""),rating:body.rating,message:fbClean(body.message,1000),text:fbClean(body.text,500),
  sort:body.sort==="top"?"top":"newest",limit:body.limit,cursor:typeof body.cursor==="string"?body.cursor.slice(0,500):null,
  name,hash,loggedIn,picture,email,isAdmin,role,google:googleConfigured(env)})});
}

// Announcements / ads shown in the home horizontal rail. Managed only by
// admin mails (lib list) from /admin; stored in the same Durable Object
// SQLite database so both workers share one list.
const adUrl=v=>{v=fbClean(v,600);return (/^https?:\/\//i.test(v)||(v.startsWith("/")&&!v.startsWith("//")))?v:""};
function cleanAd(a){a=a&&typeof a==="object"?a:{};
 return{id:fbClean(a.id,80),titleEn:fbClean(a.titleEn,140),titleSi:fbClean(a.titleSi,140),
 textEn:fbClean(a.textEn,500),textSi:fbClean(a.textSi,500),imageUrl:adUrl(a.imageUrl),linkUrl:adUrl(a.linkUrl),
 active:a.active?1:0,sortOrder:Math.max(-9999,Math.min(9999,Math.floor(Number(a.sortOrder))||0))}}
async function adsApi(req,env,url){
 const json=(o,st=200)=>new Response(JSON.stringify(o),{status:st,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
 const admin=url.pathname==="/api/admin/ads";
 if(!env.FEEDBACK_DO){
  const b=req.method==="POST"?await req.text():undefined;
  return env.FEEDBACK_SVC.fetch("https://janapada-school"+url.pathname,{method:req.method,headers:{"Content-Type":"application/json",Cookie:req.headers.get("cookie")||""},body:b});
 }
 if(admin){
  const u=await readSession(req,env);
  if(!u)return json({ok:false,error:"Please sign in with an admin account."},401);
  if(!isAdminEmail(u.email))return json({ok:false,error:"Access denied. This account is not an admin."},403);
 }
 let payload={kind:"ads",action:admin?"adminList":"public"};
 if(admin&&req.method==="POST"){
  let body={};try{body=await req.json()}catch(e){}
  const action=String(body.action||"");
  if(!["create","update","delete"].includes(action))return json({ok:false,error:"Unknown action."},400);
  const ad=cleanAd(body.ad);
  if(action!=="delete"&&!ad.titleEn&&!ad.titleSi)return json({ok:false,error:"A title is required (English or Sinhala)."},400);
  if(action!=="create"&&!ad.id&&!fbClean(body.id,80))return json({ok:false,error:"Missing announcement id."},400);
  payload={kind:"ads",action,ad,id:ad.id||fbClean(body.id,80)};
 }else if(req.method!=="GET")return json({ok:false,error:"Method not allowed."},405);
 const stub=env.FEEDBACK_DO.get(env.FEEDBACK_DO.idFromName("main"));
 return stub.fetch("https://do/ads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
}
export default { async fetch(req,env,ctx){
  const url=new URL(req.url);
  if(url.pathname==="/api/theme"){const t=url.searchParams.get("t")==="dark"?"dark":"light";return new Response(null,{status:204,headers:{"Set-Cookie":`school-theme=${t}:${Date.now()}; Path=/; Max-Age=31536000; SameSite=Lax; Secure`,"Cache-Control":"no-store"}})}
  if(url.pathname==="/api/paper")return paperProxy(req,url,ctx);
  if(url.pathname.startsWith("/api/auth/")){const r=await authRoutes(req,env,url);if(r)return r}
  if(url.pathname==="/api/ads"||url.pathname==="/api/admin/ads")return adsApi(req,env,url);
  if(url.pathname==="/api/feedback"){if(!env.FEEDBACK_DO){const b=req.method==="POST"?await req.text():undefined;return env.FEEDBACK_SVC.fetch("https://janapada-school/api/feedback",{method:req.method,headers:{"Content-Type":"application/json",Cookie:req.headers.get("cookie")||""},body:b})}return feedbackApi(req,env)}
  const res=await env.ASSETS.fetch(req);
  const ext=(url.pathname.split(".").pop()||"").toLowerCase();
  const isHtml=url.pathname.endsWith("/")||!url.pathname.includes(".")||ext==="html";
  const headers=new Headers(res.headers);
  headers.set("Content-Type",isHtml?TYPES.html:(TYPES[ext]||headers.get("content-type")||"application/octet-stream"));
  headers.delete("Content-Disposition");
  // HTML is revalidated on every refresh (no-cache): it is theme-personalised
  // from the cookie, and serving a cached copy painted the wrong mode after
  // toggling dark. Assets/data stay long-cached; hashed assets immutable.
  if(isHtml){headers.set("Cache-Control","private, no-store, no-cache, must-revalidate, max-age=0");headers.set("CDN-Cache-Control","no-store");headers.set("Cloudflare-CDN-Cache-Control","no-store");headers.set("Pragma","no-cache");headers.set("Expires","0");headers.set("Vary","Cookie")}
  else if(ext==="txt")headers.set("Cache-Control","public, max-age=60, stale-while-revalidate=604800, stale-if-error=604800");
  else if(url.pathname.startsWith("/data/"))headers.set("Cache-Control","public, max-age=604800, stale-while-revalidate=2592000, stale-if-error=2592000");
  else if(url.pathname==="/sw.js"){headers.set("Cache-Control","no-store, no-cache, must-revalidate, max-age=0");headers.set("Service-Worker-Allowed","/")}
  else if(url.pathname.startsWith("/_next/static/")||url.pathname==="/pdf.worker.min.mjs")headers.set("Cache-Control","public, max-age=31536000, immutable");
  else if(url.pathname.startsWith("/images/")&&/-tie-v\d+/.test(url.pathname))headers.set("Cache-Control","public, max-age=31536000, immutable");else if(["webp","png","jpg","jpeg","svg","ico","woff2"].includes(ext))headers.set("Cache-Control","public, max-age=604800, stale-while-revalidate=2592000, stale-if-error=2592000");
  else headers.set("Cache-Control","public, max-age=86400, stale-while-revalidate=604800");
  // Serve HTML already in the visitor's saved theme (cookie set by the theme
  // toggle) so a refresh paints in the right mode from the first frame —
  // no light/dark flash, no mode flip.
  if(isHtml&&res.status===200){
   const m=(req.headers.get("cookie")||"").match(/(?:^|;\s*)school-theme=(dark|light)/);
   const th=m?m[1]:"light";
   const bg=th==="dark"?"#0a1626":"#f4f9ff";
   // Critical theme paint FIRST in <head>, before the stylesheet: theme-color
   // + color-scheme + inline background + a tiny script that re-checks
   // localStorage/cookie. Without this the browser painted its default
   // white/light canvas on refresh, then flipped dark (FOUC).
   const crit=`<meta name="theme-color" content="${bg}"><meta name="color-scheme" content="${th}"><style>html{background:${bg}!important;color-scheme:${th}}html[data-theme="dark"],html[data-theme="dark"] body{background:#0a1626!important;color-scheme:dark}html[data-theme="light"],html[data-theme="light"] body{background:#f4f9ff!important;color-scheme:light}body{margin:0;min-height:100vh;background:${bg}!important}</style><script>try{var d=document.documentElement;function P(v){var m=/^(dark|light)(?::(\\d+))?$/.exec(v||'');return m?{t:m[1],ts:+m[2]||0}:null}var a=null,b=null;try{a=P(localStorage.getItem('school-theme'))}catch(e){}var c=document.cookie.match(/(?:^|; )school-theme=([^;]+)/);if(c)b=P(decodeURIComponent(c[1]));var w=a&&b?(a.ts===b.ts?(a.t==='dark'?a:b):(a.ts>b.ts?a:b)):(a||b);var t=w?w.t:d.dataset.theme;if(t==='dark'||t==='light'){d.dataset.theme=t;d.style.setProperty('background',t==='dark'?'#0a1626':'#f4f9ff','important');d.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.content=t==='dark'?'#0a1626':'#f4f9ff'}}catch(e){}<\/script>`;
   const html=(await res.text()).replace('<html lang="en">',`<html lang="en" data-theme="${th}" style="background:${bg};color-scheme:${th}">`).replace("<head>","<head>"+crit);
   headers.delete("Content-Length");
   return new Response(html,{status:res.status,statusText:res.statusText,headers});
  }
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers});
}};

export class FeedbackStore{
 constructor(state){this.state=state;this.sql=state.storage.sql;this.ready=this.init()}
 async init(){
  this.sql.exec(`CREATE TABLE IF NOT EXISTS feedbacks(id TEXT PRIMARY KEY,author_hash TEXT NOT NULL,name TEXT NOT NULL,rating INTEGER NOT NULL DEFAULT 0,message TEXT NOT NULL,created_at INTEGER NOT NULL,pinned INTEGER NOT NULL DEFAULT 0,reaction_total INTEGER NOT NULL DEFAULT 0);
   CREATE INDEX IF NOT EXISTS idx_fb_newest ON feedbacks(pinned DESC,created_at DESC,id DESC);
   CREATE INDEX IF NOT EXISTS idx_fb_top ON feedbacks(pinned DESC,reaction_total DESC,created_at DESC,id DESC);
   CREATE INDEX IF NOT EXISTS idx_fb_author ON feedbacks(author_hash);
   CREATE TABLE IF NOT EXISTS reactions(feedback_id TEXT NOT NULL,user_hash TEXT NOT NULL,emoji TEXT NOT NULL,PRIMARY KEY(feedback_id,user_hash));
   CREATE TABLE IF NOT EXISTS replies(id TEXT PRIMARY KEY,feedback_id TEXT NOT NULL,author_hash TEXT NOT NULL,name TEXT NOT NULL,text TEXT NOT NULL,created_at INTEGER NOT NULL);
   CREATE INDEX IF NOT EXISTS idx_replies_fb ON replies(feedback_id,created_at ASC);
   CREATE TABLE IF NOT EXISTS reply_likes(reply_id TEXT NOT NULL,user_hash TEXT NOT NULL,PRIMARY KEY(reply_id,user_hash));
   CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT);
   CREATE TABLE IF NOT EXISTS ads(id TEXT PRIMARY KEY,title_en TEXT NOT NULL DEFAULT '',title_si TEXT NOT NULL DEFAULT '',text_en TEXT NOT NULL DEFAULT '',text_si TEXT NOT NULL DEFAULT '',image_url TEXT NOT NULL DEFAULT '',link_url TEXT NOT NULL DEFAULT '',active INTEGER NOT NULL DEFAULT 1,sort_order INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
   CREATE INDEX IF NOT EXISTS idx_ads_home ON ads(active,sort_order,created_at)`);
  for(const t of ["feedbacks","replies"]){const cols=this.sql.exec(`PRAGMA table_info(${t})`).toArray().map(r=>r.name);
   if(!cols.includes("picture"))this.sql.exec(`ALTER TABLE ${t} ADD COLUMN picture TEXT NOT NULL DEFAULT ''`);
   if(!cols.includes("is_admin"))this.sql.exec(`ALTER TABLE ${t} ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0`);
   if(!cols.includes("author_role"))this.sql.exec(`ALTER TABLE ${t} ADD COLUMN author_role TEXT NOT NULL DEFAULT ''`)}

  this.sql.exec("UPDATE ads SET image_url=REPLACE(image_url,'tie-v5','tie-v6') WHERE image_url LIKE '%tie-v5%'");
  this.sql.exec("UPDATE ads SET image_url='/images/festival-tie-v7-640.webp' WHERE image_url LIKE '%festival-tie-v6%'");
  if(!this.sql.exec("SELECT v FROM meta WHERE k='ads_seeded_v1'").toArray().length){
   const now=Date.now();
   const seed=[
    ["seed-festival","Janapada Prathibha Arts Festival 2027","ජනපද ප්‍රතිභා කලා මංගල්‍යය 2027","11–13 January 2027 · Celebrating 75 years","2027 ජනවාරි 11–13 · වසර 75ක සැමරුම","/images/festival-tie-v7-640.webp","/news",1],
    ["seed-admissions","Admissions — new students welcome","නව සිසුන් බඳවා ගැනීම","Visit the school office during school hours","පාසල් වේලාවන් තුළ පාසල් කාර්යාලයට පැමිණෙන්න","/images/admissions-tie-v6-640.webp","/admissions",2],
    ["seed-papers","Pass Papers for revision","පුනරීක්ෂණයට Pass Papers","Grades 6–11 · O/L 2015 to latest","6–11 ශ්‍රේණි · සා.පෙළ 2015 සිට","/images/library-tie-v6-640.webp","/pass-papers",3]];
   for(const a of seed)this.sql.exec("INSERT OR IGNORE INTO ads(id,title_en,title_si,text_en,text_si,image_url,link_url,active,sort_order,created_at,updated_at) VALUES(?,?,?,?,?,?,?,1,?,?,?)",a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7],now,now);
   this.sql.exec("INSERT OR REPLACE INTO meta(k,v) VALUES('ads_seeded_v1','1')");
  }
  const done=this.sql.exec("SELECT v FROM meta WHERE k='migrated_v2'").toArray().length;
  if(!done){
   // One-time migration from the old single-JSON-list value (was capped at
   // 300). Rows are INSERT OR IGNOREd and the old value kept as a backup,
   // so no existing feedback is lost.
   let docs=[];try{docs=JSON.parse((await this.state.storage.get("feedbacks"))||"[]")}catch(e){docs=[]}
   if(Array.isArray(docs)&&docs.length){
    this.state.storage.transactionSync(()=>{
     for(const d of docs){
      if(!d||!d.id)continue;
      this.sql.exec("INSERT OR IGNORE INTO feedbacks(id,author_hash,name,rating,message,created_at,pinned,reaction_total) VALUES(?,?,?,?,?,?,?,?)",
       String(d.id),String(d.authorHash||""),String(d.name||""),Number(d.rating)||0,String(d.message||""),Number(d.createdAt)||Date.now(),d.pinned?1:0,(d.reactions||[]).length);
      for(const r of d.reactions||[])this.sql.exec("INSERT OR IGNORE INTO reactions(feedback_id,user_hash,emoji) VALUES(?,?,?)",String(d.id),String(r.userHash||""),String(r.emoji||"👍"));
      for(const r of d.replies||[]){if(!r||!r.id)continue;
       this.sql.exec("INSERT OR IGNORE INTO replies(id,feedback_id,author_hash,name,text,created_at) VALUES(?,?,?,?,?,?)",String(r.id),String(d.id),String(r.authorHash||""),String(r.name||""),String(r.text||""),Number(r.createdAt)||Date.now());
       for(const h of r.likes||[])this.sql.exec("INSERT OR IGNORE INTO reply_likes(reply_id,user_hash) VALUES(?,?)",String(r.id),String(h));}
     }});
    await this.state.storage.put("feedbacks_backup_v1",JSON.stringify(docs));
   }
   this.sql.exec("INSERT OR REPLACE INTO meta(k,v) VALUES('migrated_v2','1')");
   await this.state.storage.delete("feedbacks");
  }
 }
 encCursor(o){return btoa(JSON.stringify(o)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
 decCursor(c){try{const o=JSON.parse(atob(String(c).replace(/-/g,"+").replace(/_/g,"/")));if(o&&typeof o.id==="string"&&isFinite(o.c)&&isFinite(o.p))return o}catch(e){}return null}
 list(body,hash,viewer){
  const limit=Math.min(50,Math.max(1,Math.floor(Number(body.limit))||10));
  const top=body.sort==="top",cur=this.decCursor(body.cursor);
  let where="",args=[];
  if(cur){
   if(top){where="WHERE pinned<? OR (pinned=? AND (reaction_total<? OR (reaction_total=? AND (created_at<? OR (created_at=? AND id<?)))))";
    args=[cur.p,cur.p,cur.rt||0,cur.rt||0,cur.c,cur.c,cur.id];}
   else{where="WHERE pinned<? OR (pinned=? AND (created_at<? OR (created_at=? AND id<?)))";
    args=[cur.p,cur.p,cur.c,cur.c,cur.id];}
  }
  const order=top?"pinned DESC,reaction_total DESC,created_at DESC,id DESC":"pinned DESC,created_at DESC,id DESC";
  const rows=this.sql.exec(`SELECT * FROM feedbacks ${where} ORDER BY ${order} LIMIT ?`,...args,limit+1).toArray();
  const hasMore=rows.length>limit,page=hasMore?rows.slice(0,limit):rows;
  const total=this.sql.exec("SELECT COUNT(*) AS c FROM feedbacks").one().c;
  let items=[];
  if(page.length){
   const ids=page.map(r=>r.id),ph=ids.map(()=>"?").join(",");
   const counts={},mine={};
   for(const r of this.sql.exec(`SELECT feedback_id,emoji,COUNT(*) AS c FROM reactions WHERE feedback_id IN (${ph}) GROUP BY feedback_id,emoji`,...ids).toArray())
    (counts[r.feedback_id]=counts[r.feedback_id]||{})[r.emoji]=r.c;
   if(hash)for(const r of this.sql.exec(`SELECT feedback_id,emoji FROM reactions WHERE user_hash=? AND feedback_id IN (${ph})`,hash,...ids).toArray())mine[r.feedback_id]=r.emoji;
   const replies={};
   for(const r of this.sql.exec(`SELECT r.*,COUNT(l.user_hash) AS like_count,MAX(CASE WHEN l.user_hash=? THEN 1 ELSE 0 END) AS liked FROM replies r LEFT JOIN reply_likes l ON l.reply_id=r.id WHERE r.feedback_id IN (${ph}) GROUP BY r.id ORDER BY r.created_at ASC`,hash||"",...ids).toArray())
    (replies[r.feedback_id]=replies[r.feedback_id]||[]).push({id:r.id,name:r.name,picture:r.author_role==='school'?'/logo.webp':(r.picture||''),text:r.text,createdAt:r.created_at,likeCount:r.like_count,likedByMe:!!r.liked,canDelete:!!hash&&(this._admin||(r.author_hash===hash&&Date.now()-r.created_at<=6*3600*1000)),canEdit:!!hash&&(this._admin||(r.author_hash===hash&&Date.now()-r.created_at<=6*3600*1000)),authorAdmin:!!r.is_admin,authorRole:r.author_role||(r.is_admin?'creator':null)});
   items=page.map(f=>({id:f.id,name:f.name,picture:f.author_role==='school'?'/logo.webp':(f.picture||''),rating:f.rating||0,message:f.message,createdAt:f.created_at,pinned:!!f.pinned,
    reactionCounts:counts[f.id]||{},reactionTotal:f.reaction_total,myReaction:mine[f.id]||null,
    replies:replies[f.id]||[],authorAdmin:!!f.is_admin,authorRole:f.author_role||(f.is_admin?'creator':null),canDelete:!!hash&&(this._admin||(f.author_hash===hash&&Date.now()-f.created_at<=6*3600*1000)),canEdit:!!hash&&(this._admin||(f.author_hash===hash&&Date.now()-f.created_at<=6*3600*1000))}));
  }
  const last=page[page.length-1];
  return{ok:true,items,total,hasMore,nextCursor:hasMore&&last?this.encCursor({p:last.pinned,rt:last.reaction_total,c:last.created_at,id:last.id}):null,viewer};
 }
 async fetch(req){
  await this.ready;
  const json=o=>new Response(JSON.stringify(o),{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
  let body={};try{body=await req.json()}catch(e){}

  if(body.kind==="ads"){
   const row=r=>({id:r.id,titleEn:r.title_en,titleSi:r.title_si,textEn:r.text_en,textSi:r.text_si,imageUrl:r.image_url,linkUrl:r.link_url,active:!!r.active,sortOrder:r.sort_order,createdAt:r.created_at,updatedAt:r.updated_at});
   if(body.action==="public")return json({ok:true,ads:this.sql.exec("SELECT * FROM ads WHERE active=1 ORDER BY sort_order ASC,created_at ASC LIMIT 30").toArray().map(row)});
   if(body.action==="adminList")return json({ok:true,ads:this.sql.exec("SELECT * FROM ads ORDER BY sort_order ASC,created_at ASC LIMIT 100").toArray().map(row)});
   const ad=body.ad||{},now=Date.now();
   if(body.action==="create"){
    this.sql.exec("INSERT INTO ads(id,title_en,title_si,text_en,text_si,image_url,link_url,active,sort_order,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
     crypto.randomUUID(),ad.titleEn||"",ad.titleSi||"",ad.textEn||"",ad.textSi||"",ad.imageUrl||"",ad.linkUrl||"",ad.active?1:0,Number(ad.sortOrder)||0,now,now);
    return json({ok:true});}
   if(body.action==="update"){
    const r=this.sql.exec("UPDATE ads SET title_en=?,title_si=?,text_en=?,text_si=?,image_url=?,link_url=?,active=?,sort_order=?,updated_at=? WHERE id=?",
     ad.titleEn||"",ad.titleSi||"",ad.textEn||"",ad.textSi||"",ad.imageUrl||"",ad.linkUrl||"",ad.active?1:0,Number(ad.sortOrder)||0,now,String(body.id||ad.id||""));
    return json({ok:true});}
   if(body.action==="delete"){this.sql.exec("DELETE FROM ads WHERE id=?",String(body.id||""));return json({ok:true});}
   return json({ok:false});
  }
  const{hash,name,loggedIn}=body;this._admin=!!body.isAdmin;
  const viewer={loggedIn:!!loggedIn,name:loggedIn?name:"",picture:loggedIn?(body.picture||""):"",email:loggedIn?(body.email||""):"",isAdmin:!!body.isAdmin,role:body.role||null,google:!!body.google,postCount:loggedIn?this.sql.exec("SELECT COUNT(*) AS c FROM feedbacks WHERE author_hash=?",hash).one().c:0};
  const a=body.action;
  if(a==="list"){if(body.isAdmin&&hash){this.sql.exec("UPDATE feedbacks SET is_admin=1,author_role=?,picture=CASE WHEN ?='school' THEN '/logo.webp' ELSE picture END WHERE author_hash=?",body.role||"",body.role||"",hash);this.sql.exec("UPDATE replies SET is_admin=1,author_role=?,picture=CASE WHEN ?='school' THEN '/logo.webp' ELSE picture END WHERE author_hash=?",body.role||"",body.role||"",hash)}return json(this.list(body,hash,viewer))}
  if(!loggedIn)return json({ok:false,error:"Please sign in first."});
  if(a==="post"){const m=String(body.message||"");if(m.length<2)return json({ok:false});
   this.sql.exec("INSERT INTO feedbacks(id,author_hash,name,rating,message,created_at,pinned,reaction_total,picture,is_admin,author_role) VALUES(?,?,?,?,?,?,0,0,?,?,?)",
    crypto.randomUUID(),hash,name,Math.min(5,Math.max(0,Math.floor(Number(body.rating)||0))),m,Date.now(),String(body.picture||'').slice(0,500),body.isAdmin?1:0,body.role||'');
   return json({ok:true});}
  const doc=this.sql.exec("SELECT * FROM feedbacks WHERE id=?",String(body.id)).toArray()[0];
  if(!doc)return json({ok:false});
  if(a==="react"){if(!FB_EMOJI.includes(body.emoji))return json({ok:false});
   this.state.storage.transactionSync(()=>{
    const ex=this.sql.exec("SELECT emoji FROM reactions WHERE feedback_id=? AND user_hash=?",doc.id,hash).toArray()[0];
    if(ex&&ex.emoji===body.emoji)this.sql.exec("DELETE FROM reactions WHERE feedback_id=? AND user_hash=?",doc.id,hash);
    else if(ex)this.sql.exec("UPDATE reactions SET emoji=? WHERE feedback_id=? AND user_hash=?",body.emoji,doc.id,hash);
    else this.sql.exec("INSERT INTO reactions(feedback_id,user_hash,emoji) VALUES(?,?,?)",doc.id,hash,body.emoji);
    this.sql.exec("UPDATE feedbacks SET reaction_total=(SELECT COUNT(*) FROM reactions WHERE feedback_id=?) WHERE id=?",doc.id,doc.id);});
   return json({ok:true});}
  if(a==="reply"){const t=String(body.text||"");if(!t)return json({ok:false});
   this.sql.exec("INSERT INTO replies(id,feedback_id,author_hash,name,text,created_at,picture,is_admin,author_role) VALUES(?,?,?,?,?,?,?,?,?)",crypto.randomUUID(),doc.id,hash,name,t,Date.now(),String(body.picture||'').slice(0,500),body.isAdmin?1:0,body.role||'');
   return json({ok:true});}
  if(a==="likeReply"){const r=this.sql.exec("SELECT id FROM replies WHERE id=? AND feedback_id=?",String(body.replyId),doc.id).toArray()[0];if(!r)return json({ok:false});
   const ex=this.sql.exec("SELECT 1 AS x FROM reply_likes WHERE reply_id=? AND user_hash=?",r.id,hash).toArray()[0];
   if(ex)this.sql.exec("DELETE FROM reply_likes WHERE reply_id=? AND user_hash=?",r.id,hash);
   else this.sql.exec("INSERT OR IGNORE INTO reply_likes(reply_id,user_hash) VALUES(?,?)",r.id,hash);
   return json({ok:true});}
  if(a==="edit"){if(!body.isAdmin&&(doc.author_hash!==hash||Date.now()-doc.created_at>6*3600*1000))return json({ok:false});
   const m=String(body.message||"");if(m.length<2)return json({ok:false});
   this.sql.exec("UPDATE feedbacks SET message=?,rating=? WHERE id=?",m,Math.min(5,Math.max(0,Math.floor(Number(body.rating)||0))),doc.id);return json({ok:true});}
  if(a==="editReply"){const t=String(body.text||"");if(!t)return json({ok:false});
   const r=this.sql.exec("SELECT * FROM replies WHERE id=? AND feedback_id=?",String(body.replyId),doc.id).toArray()[0];
   if(!r||(!body.isAdmin&&(r.author_hash!==hash||Date.now()-r.created_at>6*3600*1000)))return json({ok:false});
   this.sql.exec("UPDATE replies SET text=? WHERE id=?",t,r.id);return json({ok:true});}
  if(a==="pin"){if(!body.isAdmin)return json({ok:false});
   this.sql.exec("UPDATE feedbacks SET pinned=? WHERE id=?",doc.pinned?0:1,doc.id);return json({ok:true});}
  if(a==="delete"){if(!body.isAdmin&&(doc.author_hash!==hash||Date.now()-doc.created_at>6*3600*1000))return json({ok:false});
   this.state.storage.transactionSync(()=>{
    this.sql.exec("DELETE FROM reply_likes WHERE reply_id IN (SELECT id FROM replies WHERE feedback_id=?)",doc.id);
    this.sql.exec("DELETE FROM replies WHERE feedback_id=?",doc.id);
    this.sql.exec("DELETE FROM reactions WHERE feedback_id=?",doc.id);
    this.sql.exec("DELETE FROM feedbacks WHERE id=?",doc.id);});
   return json({ok:true});}
  if(a==="deleteReply"){const r=this.sql.exec("SELECT * FROM replies WHERE id=? AND feedback_id=?",String(body.replyId),doc.id).toArray()[0];
   if(!r||(!body.isAdmin&&(r.author_hash!==hash||Date.now()-r.created_at>6*3600*1000)))return json({ok:false});
   this.state.storage.transactionSync(()=>{
    this.sql.exec("DELETE FROM reply_likes WHERE reply_id=?",r.id);
    this.sql.exec("DELETE FROM replies WHERE id=?",r.id);});
   return json({ok:true});}
  return json({ok:false});
 }
}
