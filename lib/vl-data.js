// Instant-load data layer for /video-lessons.
// Per-grade compact JSON (grade 6 ≈ 6KB gzipped vs 61KB for all grades),
// memory cache + localStorage stale-while-revalidate, hover/idle prefetch.
// Bump VL_VERSION whenever the lesson data changes: versioned URLs are
// served immutable by the worker, and stale localStorage keys are ignored.
export const VL_VERSION='20261220-dp2646b';
export const VL_GRADES=[6,7,8,9,10,11];
const mem=new Map();       // grade -> decoded lessons[]
const inflight=new Map();  // grade -> Promise<lessons[]>
const lsKey=g=>`vl-g${g}-${VL_VERSION}`;

function decode(g,raw){
  if(!raw||!Array.isArray(raw.l))return[];
  const subs=raw.s||[];
  return raw.l.map(r=>({grade:g,subject:subs[r[0]],lesson:r[1],part:r[2],id:r[3],title:r[4]}))
    .filter(l=>!/^Grade \d+ (Maths|Science|English)$/.test((l.title||'').trim()));
}
function readCache(g){
  try{const s=localStorage.getItem(lsKey(g));if(s)return decode(g,JSON.parse(s))}catch(e){}
  return null;
}
function writeCache(g,text){
  try{localStorage.setItem(lsKey(g),text)}catch(e){
    // Quota: drop older vl-* keys and retry once.
    try{Object.keys(localStorage).filter(k=>k.startsWith('vl-g')&&!k.endsWith(VL_VERSION)).forEach(k=>localStorage.removeItem(k));localStorage.setItem(lsKey(g),text)}catch(e2){}
  }
}
// Synchronous cached lessons for instant first paint (null if none).
export function cachedGrade(g){
  if(mem.has(g))return mem.get(g);
  const c=typeof localStorage!=='undefined'?readCache(g):null;
  if(c&&c.length)mem.set(g,c);
  return c&&c.length?c:null;
}
export function loadGrade(g){
  if(inflight.has(g))return inflight.get(g);
  const p=fetch(`/video-lessons/g${g}.json?v=${VL_VERSION}`)
    .then(r=>{if(!r.ok)throw new Error(r.status);return r.text()})
    .then(text=>{writeCache(g,text);const lessons=decode(g,JSON.parse(text));mem.set(g,lessons);return lessons})
    .catch(()=>cachedGrade(g)||[])
    .finally(()=>inflight.delete(g));
  inflight.set(g,p);
  return p;
}
// Prefetch one grade (default: first grade) — nav hover / touch / focus.
export function prefetchVideoLessons(g=6){loadGrade(g)}
// Idle-prefetch every remaining grade so search + grade switching are instant.
export function prefetchAllVideoLessons(){
  const run=()=>{VL_GRADES.forEach((g,i)=>setTimeout(()=>loadGrade(g),i*150))};
  if(typeof requestIdleCallback!=='undefined')requestIdleCallback(run,{timeout:3000});
  else setTimeout(run,1200);
}
