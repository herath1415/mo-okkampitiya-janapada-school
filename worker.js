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
export default { async fetch(req,env,ctx){
  const url=new URL(req.url);
  if(url.pathname==="/api/paper")return paperProxy(req,url,ctx);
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
