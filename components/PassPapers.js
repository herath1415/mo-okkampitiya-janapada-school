'use client';
import {ToastIcon} from './Toast';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {useLang} from './Shell';
import {Icons} from './icons';
import {papersContent} from '../lib/content';
import meta from '../lib/passpapers-meta.json';
const SUBJECTS=meta.subjects;
const cache={};
function usePapers(grades){
 const key=grades.join(',');
 const [papers,setPapers]=useState(()=>grades.flatMap(g=>cache[g]||[]));
 useEffect(()=>{let live=true;const missing=grades.filter(g=>!cache[g]);
  if(!missing.length){setPapers(grades.flatMap(g=>cache[g]));return}
  Promise.all(missing.map(g=>fetch(String(g).includes('-')?`/data/sub/pp-${g}.json`:`/data/pp-${g}.json`,{cache:'force-cache'}).then(r=>r.json()).then(d=>{cache[g]=d}).catch(()=>{cache[g]=[]})))
   .then(()=>{if(live)setPapers(grades.flatMap(g=>cache[g]||[]))});
  return()=>{live=false}},[key]);
 return papers;
}
const GRADES=[6,7,8,9,10,11];
const subjectsOf=g=>[...(meta.grades[g]?.subjects||[])].sort((a,b)=>SUBJECTS[a].en.localeCompare(SUBJECTS[b].en));
function Banner({title,sub}){return(<div className="page-banner"><img className="banner-img" src="/images/library-tie-v4-480.webp" srcSet="/images/library-tie-v4-480.webp 480w, /images/library-tie-v4-640.webp 640w, /images/library-tie-v4.webp 1200w" sizes="100vw" width="1200" height="900" decoding="async" fetchPriority="low" alt=""/><div className="banner-shade"/><div className="banner-in"><h1>{title}</h1>{sub&&<p>{sub}</p>}</div></div>)}
function useP(){const{lang}=useLang();return{lang,p:papersContent[lang]||papersContent.en}}
function SearchBar({q,setQ,p}){return(<div className="pp-search"><Icons.search/><input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={p.search} aria-label={p.search}/>{q&&<button type="button" onClick={()=>setQ('')} aria-label="Clear"><Icons.close/></button>}</div>)}
const fileName=(paper)=>{const original=(paper.t||'Paper').replace(/[\\/:*?"<>|]+/g,' ').replace(/[—–·]+/g,'-').replace(/\s+/g,' ').trim();const domain=(typeof window!=='undefined'&&window.location.hostname)||'janapada-school.devofc.workers.dev';return `${original} - ${domain}.pdf`};
const proxyUrl=(paper,download=false)=>`/api/paper?u=${encodeURIComponent(paper.u)}${download?'&download=1&name='+encodeURIComponent(fileName(paper)):''}`;
const lowEnd=()=>{try{const c=navigator.connection||{};return !!(c.saveData||/2g|3g/.test(c.effectiveType||'')||(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4))}catch(e){return false}};
const maybePreloadPdf=()=>{if(lowEnd())return;const go=()=>loadPdfjs().catch(()=>{});if('requestIdleCallback' in window)requestIdleCallback(go,{timeout:6000});else setTimeout(go,4000)};
let pdfjsPromise=null;const loadPdfjs=()=>{if(!pdfjsPromise)pdfjsPromise=import('pdfjs-dist').then(m=>{m.GlobalWorkerOptions.workerSrc='/pdf.worker.min.mjs';return m});return pdfjsPromise};
async function downloadWatermarked(paper,subj){
 const [{PDFDocument,StandardFonts,degrees,rgb},pdfBytes,logoBytes]=await Promise.all([
  import('pdf-lib'),
  fetch(proxyUrl(paper),{cache:'force-cache'}).then(r=>{if(!r.ok)throw new Error('pdf');return r.arrayBuffer()}),
  fetch('/logo-watermark.png',{cache:'force-cache'}).then(r=>r.arrayBuffer()).catch(()=>null)
 ]);
 const doc=await PDFDocument.load(pdfBytes,{ignoreEncryption:true});
 const font=await doc.embedFont(StandardFonts.HelveticaBold);
 let logo=null; try{if(logoBytes)logo=await doc.embedPng(logoBytes)}catch(e){}
 const label=`MO/OKKAMPITIYA JANAPADA SCHOOL`;
 const sub=`Grade ${paper.g} · ${subj} · ${paper.y}`;
 for(const page of doc.getPages()){
  const {width,height}=page.getSize();
  if(logo){const size=Math.min(width,height)*0.42;page.drawImage(logo,{x:(width-size)/2,y:(height-size)/2,width:size,height:size,opacity:0.10});}
  page.drawText(label,{x:width/2-font.widthOfTextAtSize(label,17)/2,y:height-34,size:17,font,color:rgb(0.05,0.25,0.55),opacity:0.55});
  page.drawText(sub,{x:width/2-font.widthOfTextAtSize(sub,11)/2,y:26,size:11,font,color:rgb(0.05,0.25,0.55),opacity:0.55});
  const diag='JANAPADA SCHOOL';
  page.drawText(diag,{x:width*0.18,y:height*0.42,size:34,font,color:rgb(0.1,0.35,0.7),opacity:0.08,rotate:degrees(32)});
 }
 doc.setTitle(`${label} - Grade ${paper.g} ${subj} ${paper.y}`);
 doc.setAuthor(label);
 const bytes=await doc.save();
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));a.download=fileName(paper);document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function PaperViewer({paper,lang,p,onClose}){
 const boxRef=useRef(null);const wrapRef=useRef(null);const scrollRef=useRef(null);const[status,setStatus]=useState('loading');const[pages,setPages]=useState(0);const[done,setDone]=useState(0);const[zoom,setZoom]=useState(1);const zoomRef=useRef(1);const[downloading,setDownloading]=useState(false);const apiRef=useRef(null);const geoRef=useRef(null);const zoomLabelRef=useRef(null);const animRef=useRef(0);
 const setZoomLabel=v=>{if(zoomLabelRef.current)zoomLabelRef.current.textContent=Math.round(v*100)+'%'};
 // Zoom is transform-only: pages are laid out once at 100% and scaled with a
 // GPU transform inside a sized wrapper. Pinch never re-renders React, never
 // resizes page holders and never touches scroll until the gesture ends, so
 // there is no layout thrash / jitter. Commit (wrap size + scroll + transform)
 // happens synchronously in one frame, so the picture does not jump.
 const focalPoint=(v,cx,cy)=>{const el=scrollRef.current;const g=geoRef.current;if(!el||!g)return null;const r=el.getBoundingClientRect();const fx=(cx==null?r.left+r.width/2:cx)-r.left;const fy=(cy==null?r.top+r.height/2:cy)-r.top;const old=zoomRef.current;const xoffOld=Math.max(0,(el.clientWidth-g.w*old)/2);const px=(el.scrollLeft+fx-xoffOld)/old;const py=(el.scrollTop+fy-14)/old;return{el,fx,fy,px,py,xoffOld}};
 const paintZoom=(v,f,cx,cy)=>{const box=boxRef.current;if(!box||!f)return;const el=f.el;const r=el.getBoundingClientRect();const mx=(cx==null?r.left+r.width/2:cx)-r.left;const my=(cy==null?r.top+r.height/2:cy)-r.top;const tx=el.scrollLeft+mx-f.xoffOld-f.px*v;const ty=el.scrollTop+my-14-f.py*v;box.style.transform=`translate(${tx}px,${ty}px) scale(${v})`;setZoomLabel(v)};
 const commitZoom=(v,f,cx,cy)=>{const el=scrollRef.current;if(f&&cx!=null&&el){const r=el.getBoundingClientRect();f={...f,fx:cx-r.left,fy:cy-r.top}}const box=boxRef.current;const wrap=wrapRef.current;const g=geoRef.current;zoomRef.current=v;setZoom(v);setZoomLabel(v);if(!el||!box||!wrap||!g)return;wrap.style.width=(g.w*v)+'px';wrap.style.height=(g.h*v)+'px';box.style.transform=`scale(${v})`;if(f){const xoffNew=Math.max(0,(el.clientWidth-g.w*v)/2);el.scrollLeft=xoffNew+f.px*v-f.fx;el.scrollTop=14+f.py*v-f.fy}};
 const applyZoom=(z,cx,cy)=>{const v=Math.min(4,Math.max(1,z));if(Math.abs(v-zoomRef.current)<0.001)return;const f=focalPoint(v,cx,cy);commitZoom(v,f)};
 const animateZoom=(z,cx,cy)=>{const target=Math.min(4,Math.max(1,z));const from=zoomRef.current;if(Math.abs(target-from)<0.001)return;cancelAnimationFrame(animRef.current);const f=focalPoint(target,cx,cy);const t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/240);const e=1-Math.pow(1-k,3);const v=from+(target-from)*e;if(k<1){paintZoom(v,f,cx,cy);animRef.current=requestAnimationFrame(step)}else commitZoom(target,f)};animRef.current=requestAnimationFrame(step)};
 const onCloseRef=useRef(onClose);onCloseRef.current=onClose;const close=useCallback(()=>{if(window.history.state&&window.history.state.ppViewer)window.history.back();else onCloseRef.current()},[]);
 useEffect(()=>{if(!paper)return;setDownloading(false);setZoom(1);zoomRef.current=1;if(!(window.history.state&&window.history.state.ppViewer))window.history.pushState({...window.history.state,ppViewer:1},'');const pop=()=>onCloseRef.current();const f=e=>{if(e.key==='Escape')close()};window.addEventListener('popstate',pop);window.addEventListener('keydown',f);document.body.style.overflow='hidden';return()=>{window.removeEventListener('popstate',pop);window.removeEventListener('keydown',f);document.body.style.overflow=''}},[paper]);
 useEffect(()=>{
  if(!paper)return;let cancelled=false;let pdf=null;let observer=null;const rendered=new Map();const queue=[];let rendering=false;const low=lowEnd();const qualityFor=()=>Math.min(low?3:4.5,Math.max(low?2:2.6,zoomRef.current*(low?1.6:2)));
  const renderPage=async(n,holder,q)=>{const quality=q||qualityFor();if(cancelled||(rendered.get(n)||0)>=quality)return;rendered.set(n,quality);
   try{
    const page=await pdf.getPage(n);if(cancelled)return;
    const cssWidth=Math.min(920,Math.max(280,(boxRef.current?boxRef.current.clientWidth:360)-24));
    const base=page.getViewport({scale:1});
    const viewport=page.getViewport({scale:(cssWidth/base.width)*quality});
    const canvas=document.createElement('canvas');canvas.className='pp-pdf-page';
    canvas.width=Math.floor(viewport.width);canvas.height=Math.floor(viewport.height);
    canvas.style.width='100%';canvas.style.height='100%';
    canvas.setAttribute('aria-label','Page '+n);
    await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;if(cancelled)return;holder.replaceChildren(canvas);
    if(!cancelled){setDone(d=>Math.max(d,rendered.size));if(n===1)setStatus('ready')}
   }catch(e){rendered.delete(n);if(n===1&&!cancelled)setStatus('error')}
  };
  const pump=async()=>{if(rendering)return;rendering=true;while(queue.length&&!cancelled){const job=queue.shift();await renderPage(job.n,job.holder,job.q)}rendering=false};
  const enqueue=(n,holder,front=false,q)=>{const quality=q||qualityFor();if((rendered.get(n)||0)>=quality||queue.some(j=>j.n===n&&j.q>=quality))return;front?queue.unshift({n,holder,q:quality}):queue.push({n,holder,q:quality});pump()};
  (async()=>{
   try{
    setStatus('loading');setDone(0);setPages(0);
    const pdfjs=await loadPdfjs();
    // Range streaming: pdf.js fetches only the bytes needed for page 1 first,
    // instead of downloading the whole PDF before showing anything.
    pdf=await pdfjs.getDocument({url:proxyUrl(paper),rangeChunkSize:262144,disableAutoFetch:true,disableStream:false}).promise;
    if(cancelled)return;setPages(pdf.numPages);
    const box=boxRef.current;if(!box)return;box.innerHTML='';
    const first=await pdf.getPage(1);const fb=first.getViewport({scale:1});
    const cssWidth=Math.min(920,Math.max(280,box.clientWidth-24));const ph=cssWidth*fb.height/fb.width;
    const holders=[];
    for(let n=1;n<=pdf.numPages;n++){
     const holder=document.createElement('div');holder.className='pp-pdf-holder';
     holder.style.width=cssWidth+'px';holder.style.height=ph+'px';holder.dataset.page=n;holder.dataset.baseW=cssWidth;holder.dataset.baseH=ph;
     if(n>1)holder.innerHTML='<span class="pp-pdf-pageno">'+n+'</span>';
     box.appendChild(holder);holders.push(holder);
    }
    geoRef.current={w:cssWidth,h:pdf.numPages*ph+(pdf.numPages-1)*14};if(wrapRef.current){wrapRef.current.style.width=cssWidth+'px';wrapRef.current.style.height=geoRef.current.h+'px'}if(boxRef.current)boxRef.current.style.transform='scale(1)';
    apiRef.current={sharpen:()=>{const el=scrollRef.current;if(!el)return;const r=el.getBoundingClientRect();holders.forEach((h,i)=>{const hr=h.getBoundingClientRect();if(hr.bottom>r.top-300&&hr.top<r.bottom+300)enqueue(i+1,h,false,qualityFor())})}};
    enqueue(1,holders[0],true);
    if(pdf.numPages>1&&!low)enqueue(2,holders[1]);
    observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)enqueue(Number(e.target.dataset.page),e.target)},{root:scrollRef.current,rootMargin:(low?'450px':'900px')+' 0px'});
    holders.slice(low?1:2).forEach(h=>observer.observe(h));
   }catch(e){console.error(e);if(!cancelled)setStatus('error')}
  })();
  return()=>{cancelled=true;apiRef.current=null;if(observer)observer.disconnect();if(pdf)pdf.destroy().catch(()=>{})};
 },[paper]);
 useEffect(()=>{const t=setTimeout(()=>{if(apiRef.current)apiRef.current.sharpen()},300);return()=>clearTimeout(t)},[zoom,pages]);
 useEffect(()=>{const el=scrollRef.current;if(!el||!paper)return;let pinch=null;let raf=0;let lastTap=0;let tapX=0,tapY=0;
  const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  const mid=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2];
  const ts=e=>{if(e.touches.length===2){cancelAnimationFrame(animRef.current);const[mxx,myy]=mid(e.touches);pinch={d0:dist(e.touches),z0:zoomRef.current,f:focalPoint(zoomRef.current,mxx,myy),v:zoomRef.current,mx:mxx,my:myy};if(boxRef.current)boxRef.current.style.willChange='transform'}};
  const tm=e=>{if(pinch&&e.touches.length===2){e.preventDefault();const[mxx,myy]=mid(e.touches);pinch.v=Math.min(4,Math.max(1,pinch.z0*dist(e.touches)/pinch.d0));pinch.mx=mxx;pinch.my=myy;if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(pinch)paintZoom(pinch.v,pinch.f,pinch.mx,pinch.my)})}};
  const te=e=>{if(pinch&&e.touches.length<2){cancelAnimationFrame(raf);raf=0;const donePinch=pinch;pinch=null;commitZoom(donePinch.v,donePinch.f,donePinch.mx,donePinch.my);if(boxRef.current)boxRef.current.style.willChange='';lastTap=0;return}
   if(e.changedTouches&&e.changedTouches.length===1&&e.touches.length===0){const t=e.changedTouches[0];const now=performance.now();if(now-lastTap<320&&Math.hypot(t.clientX-tapX,t.clientY-tapY)<48){lastTap=0;animateZoom(zoomRef.current>1.05?1:2,t.clientX,t.clientY)}else{lastTap=now;tapX=t.clientX;tapY=t.clientY}}};
  const dbl=e=>{e.preventDefault();animateZoom(zoomRef.current>1.05?1:2,e.clientX,e.clientY)};
  const gest=e=>e.preventDefault();
  el.addEventListener('touchstart',ts,{passive:true});el.addEventListener('touchmove',tm,{passive:false});el.addEventListener('touchend',te);el.addEventListener('touchcancel',te);el.addEventListener('dblclick',dbl);el.addEventListener('gesturestart',gest);
  return()=>{cancelAnimationFrame(raf);cancelAnimationFrame(animRef.current);el.removeEventListener('touchstart',ts);el.removeEventListener('touchmove',tm);el.removeEventListener('touchend',te);el.removeEventListener('touchcancel',te);el.removeEventListener('dblclick',dbl);el.removeEventListener('gesturestart',gest)}},[paper]);
 if(!paper)return null;
 const subj=SUBJECTS[paper.s][lang]||SUBJECTS[paper.s].en;
 const dl=async()=>{if(downloading)return;setDownloading(true);try{await downloadWatermarked(paper,subj)}catch(e){const a=document.createElement('a');a.href=proxyUrl(paper,true);a.download=fileName(paper);document.body.appendChild(a);a.click();a.remove()}setTimeout(()=>setDownloading(false),1200)};
 return(<div className="pp-viewer" role="dialog" aria-modal="true" aria-label={p.viewTitle}>
  <div className="pp-viewer-bar">
   <button type="button" className="pp-viewer-btn pp-viewer-back" onClick={close} aria-label={lang==='si'?'ආපසු':'Back'}><span aria-hidden="true">←</span><span>{lang==='si'?'ආපසු':'Back'}</span></button>
   <strong>{paper.t}</strong>
   {pages>0&&<span className="pp-viewer-pages">{done}/{pages}</span>}
   <span className="pp-zoom"><button type="button" aria-label="Zoom out" onClick={()=>animateZoom(zoomRef.current/1.25)}>−</button><button type="button" aria-label="Reset zoom" onClick={()=>animateZoom(1)}><span ref={zoomLabelRef}>{Math.round(zoom*100)}%</span></button><button type="button" aria-label="Zoom in" onClick={()=>animateZoom(zoomRef.current*1.25)}>+</button></span><button type="button" className={"pp-viewer-btn pp-viewer-dl"+(downloading?" downloading":"")} onClick={dl} disabled={downloading} aria-live="polite">{downloading?<span className="pp-dl-spinner"/>:<Icons.download/>}<span>{downloading?(lang==='si'?'බාගනිමින්…':'Downloading…'):p.download}</span></button>
   <button type="button" className="pp-viewer-btn" onClick={close} aria-label={p.close}><Icons.close/></button></div>
  <div className="pp-pdf-scroll" ref={scrollRef}>
   {status==='loading'&&<div className="pp-pdf-msg"><span className="pp-spinner"/>{lang==='si'?'පළමු පිටුව පූරණය වෙමින්…':'Loading first page…'}</div>}
   {status==='error'&&<div className="pp-pdf-msg pp-pdf-error" role="alert"><ToastIcon type="error"/>{lang==='si'?'පත්‍රය පෙන්වීමට නොහැකි විය. Download ඔබන්න.':'Could not display this paper. Please use Download.'}</div>}
   <div ref={wrapRef} className="pp-pdf-wrap"><div ref={boxRef} className="pp-pdf-pages"/></div>
  </div></div>)}
function PaperRow({paper,lang,p,onView}){
 const subj=SUBJECTS[paper.s][lang]||SUBJECTS[paper.s].en;const[busy,setBusy]=useState(false);
 const dl=async(e)=>{e&&e.stopPropagation();setBusy(true);try{await downloadWatermarked(paper,subj)}catch(e){const a=document.createElement('a');a.href=proxyUrl(paper,true);a.download=fileName(paper);document.body.appendChild(a);a.click();a.remove()}setTimeout(()=>setBusy(false),1200)};
 return(<div className="pp-paper" onClick={()=>onView(paper)} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter')onView(paper)}}>
  <span className="icon-badge"><Icons.news/></span>
  <span className="pp-paper-main"><strong>{paper.t}</strong><small>{p.grade} {paper.g} · {subj} · {paper.y} · {paper.m} · {paper.src}</small></span>
  <button type="button" className="pp-dl pp-view-btn" onClick={e=>{e.stopPropagation();onView(paper)}}><Icons.book/><span>{p.view}</span></button>
  <button type="button" className={"pp-dl pp-dl-main"+(busy?" downloading":"")} onClick={dl} disabled={busy} aria-live="polite">{busy?<span className="pp-dl-spinner"/>:<Icons.download/>}<span>{busy?(lang==='si'?'බාගනිමින්…':'Downloading…'):p.download}</span></button></div>)}
function SearchResults({q,grade,subject,lang,p,onView,ol}){
 const[ready,setReady]=useState(false);
 useEffect(()=>{setReady(false);if(q.trim().length<2)return;const t=setTimeout(()=>setReady(true),300);return()=>clearTimeout(t)},[q]);
 const PAPERS=usePapers(!ready?[]:subject?[(ol?'ol':grade)+'-'+subject]:ol?['ol']:grade?[grade]:GRADES);
 const tokens=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const results=useMemo(()=>{
  if(!tokens.length)return[];
  return PAPERS.filter(x=>{
   if(ol&&x.y<2015)return false;
   if(grade&&x.g!==grade)return false;
   if(subject&&x.s!==subject)return false;
   const hay=`grade ${x.g} ${x.g} ${SUBJECTS[x.s].en} ${SUBJECTS[x.s].si} ${x.y} ${x.t} ${x.k} ${x.m}`.toLowerCase();
   return tokens.every(t=>hay.includes(t));
  }).slice(0,60);
 },[q,grade,subject,ol,PAPERS]);
 if(!tokens.length)return null;
 if(q.trim().length<2)return(<p className="lead">{lang==='si'?'හොයන්න අකුරු 2ක්වත් ගහන්න…':'Type at least 2 letters to search…'}</p>);
 if(!ready||!PAPERS.length)return(<p className="lead">{lang==='si'?'හොයමින්…':'Searching…'}</p>);
 return(<div className="pp-results"><p className="pp-count">{results.length} {p.results}</p>
  {results.length?results.map((x,i)=><PaperRow key={x.u+i} paper={x} lang={lang} p={p} onView={onView}/>):<p className="lead">{p.noResults}</p>}</div>)}
export function PassPapersHome(){
 const{lang,p}=useP();const[q,setQ]=useState('');const[viewing,setViewing]=useState(null);const closeViewer=useCallback(()=>setViewing(null),[]);
 return(<><Banner title={p.title} sub={p.sub}/><section>
  <SearchBar q={q} setQ={setQ} p={p}/>
  {q.trim()?<SearchResults q={q} lang={lang} p={p} onView={setViewing}/>:<>
  <p className="lead">{p.intro}</p><Link prefetch={false} href="/pass-papers/ol" className="pp-subject card" style={{marginBottom:18}}><span className="icon-badge"><Icons.cap/></span><span className="pp-paper-main"><strong>{p.olCard}</strong><small>{p.olCardSub} · {meta.ol?.count||0} {p.papers} · {meta.ol?.subjects?.length||0} {p.subjects}</small></span><Icons.arrow/></Link><h2>{p.chooseGrade}</h2>
  <div className="pp-grades">{GRADES.map(g=>{const list={length:meta.grades[g]?.count||0};return(
   <Link prefetch={false} key={g} href={`/pass-papers/${g}`} className="pp-grade card">
    <span className="pp-grade-num">{g}</span>
    <strong>{p.grade} {g}{g===11?` · ${p.ol}`:''}</strong>
    <small>{list.length} {p.papers} · {subjectsOf(g).length} {p.subjects}</small>
   </Link>)})}</div></>}
 </section><PaperViewer paper={viewing} lang={lang} p={p} onClose={closeViewer}/></>)}
export function PassPapersGrade({grade}){
 const{lang,p}=useP();const[q,setQ]=useState('');const[viewing,setViewing]=useState(null);const closeViewer=useCallback(()=>setViewing(null),[]);const g=Number(grade);
 return(<><Banner title={`${p.grade} ${g}${g===11?` · ${p.ol}`:''}`} sub={p.title}/><section>
  <Link prefetch={false} className="pp-back" href="/pass-papers">{p.backGrades}</Link>
  <SearchBar q={q} setQ={setQ} p={p}/>
  {q.trim()?<SearchResults q={q} grade={g} lang={lang} p={p} onView={setViewing}/>:<>
  <h2>{p.chooseSubject}</h2>
  <div className="pp-subjects">{subjectsOf(g).map(s=>{const list={length:meta.grades[g]?.subjectCounts?.[s]||0};const years={length:meta.grades[g]?.subjectYears?.[s]||0};
   return(<Link prefetch={false} key={s} href={`/pass-papers/${g}/${s}`} className="pp-subject card">
    <span className="icon-badge"><Icons.book/></span>
    <span className="pp-paper-main"><strong>{SUBJECTS[s][lang]||SUBJECTS[s].en}</strong><small>{list.length} {p.papers} · {years.length} {p.years}</small></span>
    <Icons.arrow/></Link>)})}</div></>}
 </section><PaperViewer paper={viewing} lang={lang} p={p} onClose={closeViewer}/></>)}
export function PassPapersSubject({grade,subject}){
 const{lang,p}=useP();const[q,setQ]=useState('');const[viewing,setViewing]=useState(null);const closeViewer=useCallback(()=>setViewing(null),[]);const g=Number(grade);
 const all=usePapers([g+'-'+subject]);const list=all.filter(x=>x.s===subject);
 const years=[...new Set(list.map(x=>x.y))].sort((a,b)=>b-a);
 useEffect(()=>{maybePreloadPdf()},[]);
 const name=SUBJECTS[subject]?SUBJECTS[subject][lang]||SUBJECTS[subject].en:subject;
 return(<><Banner title={`${p.grade} ${g} · ${name}`} sub={p.title}/><section>
  <Link prefetch={false} className="pp-back" href={`/pass-papers/${g}`}>{p.backSubjects}</Link>
  <SearchBar q={q} setQ={setQ} p={p}/>
  {q.trim()?<SearchResults q={q} grade={g} subject={subject} lang={lang} p={p} onView={setViewing}/>:
  years.map(y=>(<div className="pp-year" key={y}><h2 className="pp-year-title">{y}</h2>
   {list.filter(x=>x.y===y).map((x,i)=><PaperRow key={x.u+i} paper={x} lang={lang} p={p} onView={setViewing}/>)}</div>))}
 </section><PaperViewer paper={viewing} lang={lang} p={p} onClose={closeViewer}/></>)}

const olSubjects=()=>[...(meta.ol?.subjects||[])].sort((a,b)=>(SUBJECTS[a]?.en||a).localeCompare(SUBJECTS[b]?.en||b));
export function OlPassPapersHome(){
 const{lang,p}=useP();const[q,setQ]=useState('');const[viewing,setViewing]=useState(null);const closeViewer=useCallback(()=>setViewing(null),[]);
 return(<><Banner title={p.olTitle} sub={p.olSub}/><section>
  <Link prefetch={false} className="pp-back" href="/pass-papers">{p.backGrades}</Link>
  <SearchBar q={q} setQ={setQ} p={p}/>
  {q.trim()?<SearchResults q={q} ol lang={lang} p={p} onView={setViewing}/>:<>
  <p className="lead">{p.olIntro}</p><h2>{p.chooseSubject}</h2>
  <div className="pp-subjects">{olSubjects().map(s=>{const count=meta.ol?.subjectCounts?.[s]||0;const years=meta.ol?.subjectYears?.[s]||0;const range=meta.ol?.subjectRange?.[s];
   return(<Link prefetch={false} key={s} href={`/pass-papers/ol/${s}`} className="pp-subject card">
    <span className="icon-badge"><Icons.book/></span>
    <span className="pp-paper-main"><strong>{SUBJECTS[s]?.[lang]||SUBJECTS[s]?.en||s}</strong><small>{count} {p.papers} · {years} {p.years}{range?` · ${range}`:''}</small></span>
    <Icons.arrow/></Link>)})}</div></>}
 </section><PaperViewer paper={viewing} lang={lang} p={p} onClose={closeViewer}/></>)}
export function OlPassPapersSubject({subject}){
 const{lang,p}=useP();const[q,setQ]=useState('');const[viewing,setViewing]=useState(null);const closeViewer=useCallback(()=>setViewing(null),[]);
 const all=usePapers(['ol-'+subject]);const list=all.filter(x=>x.s===subject&&x.y>=2015);
 const years=[...new Set(list.map(x=>x.y))].sort((a,b)=>b-a);
 useEffect(()=>{maybePreloadPdf()},[]);
 const name=SUBJECTS[subject]?SUBJECTS[subject][lang]||SUBJECTS[subject].en:subject;
 return(<><Banner title={`${p.ol} · ${name}`} sub={p.olSub}/><section>
  <Link prefetch={false} className="pp-back" href="/pass-papers/ol">{p.backOl}</Link>
  <SearchBar q={q} setQ={setQ} p={p}/>
  {q.trim()?<SearchResults q={q} ol subject={subject} lang={lang} p={p} onView={setViewing}/>:
  years.map(y=>(<div className="pp-year" key={y}><h2 className="pp-year-title">{y}</h2>
   {list.filter(x=>x.y===y).map((x,i)=><PaperRow key={x.u+i} paper={x} lang={lang} p={p} onView={setViewing}/>)}</div>))}
 </section><PaperViewer paper={viewing} lang={lang} p={p} onClose={closeViewer}/></>)}
