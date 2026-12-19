const TYPES={html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",json:"application/json",txt:"text/plain; charset=utf-8",webp:"image/webp",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",svg:"image/svg+xml",ico:"image/x-icon",woff2:"font/woff2"};
const ALLOWED=new Set(["api.papermaster.lk","www.paceinstitute.lk","paceinstitute.lk"]);
async function paperProxy(url){
  const target=url.searchParams.get("u")||"";
  let t; try{t=new URL(target)}catch(e){return new Response("Bad request",{status:400})}
  if(t.protocol!=="https:"||!ALLOWED.has(t.hostname))return new Response("Forbidden",{status:403});
  const res=await fetch(t.toString(),{headers:{"User-Agent":"Mozilla/5.0 (compatible; JanapadaSchool/1.0)","Accept":"application/pdf,*/*"},redirect:"follow"});
  if(!res.ok)return new Response("Paper unavailable",{status:502});
  const headers=new Headers();
  headers.set("Content-Type","application/pdf");
  headers.set("Cache-Control","public, max-age=86400");
  headers.set("Content-Disposition",url.searchParams.get("download")?'attachment; filename="janapada-school-paper.pdf"':"inline");
  return new Response(res.body,{status:200,headers});
}
export default { async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname==="/api/paper")return paperProxy(url);
  const res=await env.ASSETS.fetch(req);
  const ext=(url.pathname.split(".").pop()||"").toLowerCase();
  const isHtml=url.pathname.endsWith("/")||!url.pathname.includes(".")||ext==="html";
  const headers=new Headers(res.headers);
  headers.set("Content-Type",isHtml?TYPES.html:(TYPES[ext]||headers.get("content-type")||"application/octet-stream"));
  headers.delete("Content-Disposition");
  if(isHtml)headers.set("Cache-Control","no-cache, must-revalidate");
  else if(url.pathname.startsWith("/_next/static/"))headers.set("Cache-Control","public, max-age=31536000, immutable");
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers});
}};
