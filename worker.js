const TYPES={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",json:"application/json",txt:"text/plain; charset=utf-8",webp:"image/webp",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",svg:"image/svg+xml",ico:"image/x-icon",woff2:"font/woff2"};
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
// reactions, replies, reply likes, own-delete within 12h, pinned first.
// Storage is the FeedbackStore Durable Object's SQLite database: one row
// per feedback/reaction/reply (indexed), so there is no list-size cap and
// nothing is dropped as posts grow (100k+ rows is fine). Listing is
// keyset-paginated (cursor), so a page load only reads ~10 rows.
const FB_EMOJI=["👍","❤️","🙏","😲","😢","😡"];
async function fbHash(x){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("janapada-feedback:"+x));return[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,"0")).join("")}
const fbClean=(v,max)=>typeof v==="string"?v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").trim().slice(0,max):"";
async function feedbackApi(req,env){try{return await feedbackApiInner(req,env)}catch(e){return new Response(JSON.stringify({ok:false,error:String(e&&e.message||e)}),{status:500,headers:{"Content-Type":"application/json"}})}}
async function feedbackApiInner(req,env){
 const json=o=>new Response(JSON.stringify(o),{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
 if(req.method!=="POST")return json({ok:false,items:[],total:0,nextCursor:null,hasMore:false,viewer:{loggedIn:false,name:"",postCount:0}});
 let body={};try{body=await req.json()}catch(e){}
 const name=fbClean(body.name,60),device=fbClean(body.deviceId,100);
 const hash=device?await fbHash(device):"";
 const loggedIn=!!(hash&&name.length>=2);
 const stub=env.FEEDBACK_DO.get(env.FEEDBACK_DO.idFromName("main"));
 return stub.fetch("https://do/api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
  action:String(body.action||""),id:String(body.id||""),replyId:String(body.replyId||""),
  emoji:String(body.emoji||""),rating:body.rating,message:fbClean(body.message,1000),text:fbClean(body.text,500),
  sort:body.sort==="top"?"top":"newest",limit:body.limit,cursor:typeof body.cursor==="string"?body.cursor.slice(0,500):null,
  name,hash,loggedIn})});
}
export default { async fetch(req,env,ctx){
  const url=new URL(req.url);
  if(url.pathname==="/api/paper")return paperProxy(req,url,ctx);
  if(url.pathname==="/api/feedback"){if(!env.FEEDBACK_DO){const b=req.method==="POST"?await req.text():undefined;return env.FEEDBACK_SVC.fetch("https://janapada-school/api/feedback",{method:req.method,headers:{"Content-Type":"application/json"},body:b})}return feedbackApi(req,env)}
  const res=await env.ASSETS.fetch(req);
  const ext=(url.pathname.split(".").pop()||"").toLowerCase();
  const isHtml=url.pathname.endsWith("/")||!url.pathname.includes(".")||ext==="html";
  const headers=new Headers(res.headers);
  headers.set("Content-Type",isHtml?TYPES.html:(TYPES[ext]||headers.get("content-type")||"application/octet-stream"));
  headers.delete("Content-Disposition");
  // Optimistic caching: refresh paints instantly from cache and revalidates
  // in the background (stale-while-revalidate), so repeat visits/refreshes
  // make ~zero blocking requests. Hashed assets are immutable for a year.
  if(isHtml||ext==="txt")headers.set("Cache-Control","public, max-age=60, stale-while-revalidate=604800, stale-if-error=604800");
  else if(url.pathname.startsWith("/data/"))headers.set("Cache-Control","public, max-age=604800, stale-while-revalidate=2592000, stale-if-error=2592000");
  else if(url.pathname.startsWith("/_next/static/")||url.pathname==="/pdf.worker.min.mjs")headers.set("Cache-Control","public, max-age=31536000, immutable");
  else if(["webp","png","jpg","jpeg","svg","ico","woff2"].includes(ext))headers.set("Cache-Control","public, max-age=604800, stale-while-revalidate=2592000, stale-if-error=2592000");
  else headers.set("Cache-Control","public, max-age=86400, stale-while-revalidate=604800");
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
   CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT)`);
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
    (replies[r.feedback_id]=replies[r.feedback_id]||[]).push({id:r.id,name:r.name,text:r.text,createdAt:r.created_at,likeCount:r.like_count,likedByMe:!!r.liked,canDelete:!!hash&&r.author_hash===hash});
   items=page.map(f=>({id:f.id,name:f.name,rating:f.rating||0,message:f.message,createdAt:f.created_at,pinned:!!f.pinned,
    reactionCounts:counts[f.id]||{},reactionTotal:f.reaction_total,myReaction:mine[f.id]||null,
    replies:replies[f.id]||[],canDelete:!!hash&&f.author_hash===hash&&Date.now()-f.created_at<=12*3600*1000}));
  }
  const last=page[page.length-1];
  return{ok:true,items,total,hasMore,nextCursor:hasMore&&last?this.encCursor({p:last.pinned,rt:last.reaction_total,c:last.created_at,id:last.id}):null,viewer};
 }
 async fetch(req){
  await this.ready;
  const json=o=>new Response(JSON.stringify(o),{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
  let body={};try{body=await req.json()}catch(e){}
  const{hash,name,loggedIn}=body;
  const viewer={loggedIn:!!loggedIn,name:loggedIn?name:"",postCount:loggedIn?this.sql.exec("SELECT COUNT(*) AS c FROM feedbacks WHERE author_hash=?",hash).one().c:0};
  const a=body.action;
  if(a==="list")return json(this.list(body,hash,viewer));
  if(!loggedIn)return json({ok:false,error:"Please sign in first."});
  if(a==="post"){const m=String(body.message||"");if(m.length<2)return json({ok:false});
   this.sql.exec("INSERT INTO feedbacks(id,author_hash,name,rating,message,created_at,pinned,reaction_total) VALUES(?,?,?,?,?,?,0,0)",
    crypto.randomUUID(),hash,name,Math.min(5,Math.max(0,Math.floor(Number(body.rating)||0))),m,Date.now());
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
   this.sql.exec("INSERT INTO replies(id,feedback_id,author_hash,name,text,created_at) VALUES(?,?,?,?,?,?)",crypto.randomUUID(),doc.id,hash,name,t,Date.now());
   return json({ok:true});}
  if(a==="likeReply"){const r=this.sql.exec("SELECT id FROM replies WHERE id=? AND feedback_id=?",String(body.replyId),doc.id).toArray()[0];if(!r)return json({ok:false});
   const ex=this.sql.exec("SELECT 1 AS x FROM reply_likes WHERE reply_id=? AND user_hash=?",r.id,hash).toArray()[0];
   if(ex)this.sql.exec("DELETE FROM reply_likes WHERE reply_id=? AND user_hash=?",r.id,hash);
   else this.sql.exec("INSERT OR IGNORE INTO reply_likes(reply_id,user_hash) VALUES(?,?)",r.id,hash);
   return json({ok:true});}
  if(a==="delete"){if(doc.author_hash!==hash||Date.now()-doc.created_at>12*3600*1000)return json({ok:false});
   this.state.storage.transactionSync(()=>{
    this.sql.exec("DELETE FROM reply_likes WHERE reply_id IN (SELECT id FROM replies WHERE feedback_id=?)",doc.id);
    this.sql.exec("DELETE FROM replies WHERE feedback_id=?",doc.id);
    this.sql.exec("DELETE FROM reactions WHERE feedback_id=?",doc.id);
    this.sql.exec("DELETE FROM feedbacks WHERE id=?",doc.id);});
   return json({ok:true});}
  if(a==="deleteReply"){const r=this.sql.exec("SELECT * FROM replies WHERE id=? AND feedback_id=?",String(body.replyId),doc.id).toArray()[0];
   if(!r||r.author_hash!==hash)return json({ok:false});
   this.state.storage.transactionSync(()=>{
    this.sql.exec("DELETE FROM reply_likes WHERE reply_id=?",r.id);
    this.sql.exec("DELETE FROM replies WHERE id=?",r.id);});
   return json({ok:true});}
  return json({ok:false});
 }
}
