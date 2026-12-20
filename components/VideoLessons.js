'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useLang} from './Shell';
import PremiumVideoPlayer from './PremiumVideoPlayer';
import {cachedGrade,loadGrade,prefetchAllVideoLessons,VL_GRADES} from '../lib/vl-data';
const GRADES=[6,7,8,9,10,11];
const SUBJECTS={
 Sinhala:{en:'Sinhala',si:'සිංහල'},
 Mathematics:{en:'Mathematics',si:'ගණිතය'},
 Science:{en:'Science',si:'විද්‍යාව'},
 English:{en:'English',si:'ඉංග්‍රීසි'},
 History:{en:'History',si:'ඉතිහාසය'},
 Geography:{en:'Geography',si:'භූගෝල විද්‍යාව'},
 Buddhism:{en:'Buddhism',si:'බුද්ධ ධර්මය'},
 ICT:{en:'ICT',si:'තොරතුරු තාක්ෂණය'},
 Commerce:{en:'Commerce',si:'වාණිජ හා ගිණුම්කරණය'},
 Health:{en:'Health & Physical Education',si:'සෞඛ්‍ය හා ශාරීරික අධ්‍යාපනය'},
 Civics:{en:'Civics',si:'පුරවැසි අධ්‍යාපනය'},
 Tamil:{en:'Tamil (2nd Language)',si:'දෙමළ (දෙවන බස)'},
 Art:{en:'Art',si:'චිත්‍ර කලාව'},
 Music:{en:'Eastern Music',si:'පෙරදිග සංගීතය'},
 'Western Music':{en:'Western Music',si:'බටහිර සංගීතය'},
 Dancing:{en:'Dancing',si:'නර්තනය'},
 Drama:{en:'Drama & Theatre',si:'නාට්‍ය හා රංග කලාව'},
 'Practical & Technical Skills':{en:'Practical & Technical Skills',si:'ප්‍රායෝගික තාක්ෂණ කුසලතා'},
 Agriculture:{en:'Agriculture',si:'කෘෂි හා ආහාර තාක්ෂණය'},
 Entrepreneurship:{en:'Entrepreneurship',si:'ව්‍යවසායකත්ව අධ්‍යයනය'},
 'Design & Technology':{en:'Design & Technology',si:'නිර්මාණකරණය හා තාක්ෂණවේදය'},
 'Home Economics':{en:'Home Economics',si:'ගෘහ ආර්ථික විද්‍යාව'},
 'Arts & Crafts':{en:'Arts & Crafts',si:'ශිල්ප කලා'},
};
const PAGE=24;
function Thumb({id,eager}){const[ok,setOk]=useState(false);const[stage,setStage]=useState(0);const base=`https://i.ytimg.com/vi/${id}`;const fall=()=>setStage(v=>Math.min(v+1,3));const src=stage===0?`${base}/maxresdefault.jpg`:stage===1?`${base}/sddefault.jpg`:stage===2?`${base}/hqdefault.jpg`:`${base}/mqdefault.jpg`;return(<span className={`vl-thumb${ok?' vl-thumb-ok':''}`}><img src={src} srcSet={stage===0?`${base}/mqdefault.jpg 320w, ${base}/hqdefault.jpg 480w, ${base}/sddefault.jpg 640w, ${base}/maxresdefault.jpg 1280w`:undefined} sizes="(max-width:640px) 92vw, (max-width:1024px) 46vw, 420px" onError={fall} onLoad={e=>{if(e.currentTarget.naturalWidth<=120&&stage<3)fall();else setOk(true)}} alt="" loading={eager?'eager':'lazy'} fetchPriority={eager?'high':'auto'} decoding="async" width="1280" height="720"/></span>)}
function Skeleton(){return(<><div className="vl-subject-grid" aria-hidden="true">{[0,1,2,3].map(i=><span key={i} className="vl-skel vl-skel-subject"/>)}</div><div className="vl-grid" aria-hidden="true">{[0,1,2,3,4,5,6,7].map(i=><span key={i} className="vl-skel-card"><span className="vl-skel vl-skel-thumb"/><span className="vl-skel vl-skel-line"/><span className="vl-skel vl-skel-line short"/></span>)}</div></>)}
export default function VideoLessons(){
 const{lang}=useLang();const si=lang==='si';
 const[byGrade,setByGrade]=useState({});const[grade,setGrade]=useState(6);
 const[subject,setSubject]=useState(null);const[current,setCurrent]=useState(null);
 const[shownCount,setShownCount]=useState(PAGE);const[resumeAt,setResumeAt]=useState(0);const restoredRef=useRef(false);const[query,setQuery]=useState('');const[step,setStep]=useState(1);const subjectRef=useRef(null);const lessonsRef=useRef(null);
 const[searchFocus,setSearchFocus]=useState(false);const[history,setHistory]=useState([]);const[activeSug,setActiveSug]=useState(-1);const searchWrapRef=useRef(null);const searchInputRef=useRef(null);
 useEffect(()=>{try{const h=JSON.parse(localStorage.getItem('vl-search-history')||'[]');if(Array.isArray(h))setHistory(h.filter(x=>typeof x==='string'&&x.trim()).slice(0,10))}catch(_){}},[]);
 const saveHistory=q=>{const v=(q||'').trim();if(!v)return;setHistory(prev=>{const next=[v,...prev.filter(x=>x.toLowerCase()!==v.toLowerCase())].slice(0,10);try{localStorage.setItem('vl-search-history',JSON.stringify(next))}catch(_){}return next})};
 const removeHistory=item=>setHistory(prev=>{const next=prev.filter(x=>x!==item);try{localStorage.setItem('vl-search-history',JSON.stringify(next))}catch(_){}return next});
 const clearHistory=()=>{setHistory([]);try{localStorage.removeItem('vl-search-history')}catch(_){}};
 useEffect(()=>{if(!searchFocus)return;const f=e=>{if(searchWrapRef.current&&!searchWrapRef.current.contains(e.target))setSearchFocus(false)};document.addEventListener('pointerdown',f);return()=>document.removeEventListener('pointerdown',f)},[searchFocus]);
 const merge=(g,ls)=>setByGrade(prev=>prev[g]===ls?prev:{...prev,[g]:ls});
 // Instant paint from memory/localStorage, then revalidate in background;
 // remaining grades idle-prefetch so search + switching never wait.
 useEffect(()=>{let dead=false;let g0=6;
  try{const r=JSON.parse(localStorage.getItem('vl-resume')||'null');
   if(r&&GRADES.includes(r.grade)){g0=r.grade;setGrade(r.grade);if(r.subject)setSubject(r.subject);
    if(r.current&&r.current.id){setCurrent(r.current);setResumeAt(r.time||0);setGrade(r.current.grade||r.grade);if(r.current.subject)setSubject(r.current.subject);g0=r.current.grade||r.grade}
    else if(r.scrollY)setTimeout(()=>window.scrollTo(0,r.scrollY),350)}
  }catch(_){}
  restoredRef.current=true;
  const c=cachedGrade(g0);if(c)merge(g0,c);
  loadGrade(g0).then(ls=>{if(!dead){merge(g0,ls);prefetchAllVideoLessons()}});
  const t=setInterval(()=>{VL_GRADES.forEach(g=>{const c2=cachedGrade(g);if(c2)merge(g,c2)})},2500);
  const stop=setTimeout(()=>clearInterval(t),8000);
  return()=>{dead=true;clearInterval(t);clearTimeout(stop)}},[]);
 const data=Object.keys(byGrade).length?{grades:byGrade}:null;
 const lessons=byGrade[grade]||[];
 const subjects=useMemo(()=>{const counts={};lessons.forEach(l=>{if(l.subject)counts[l.subject]=(counts[l.subject]||0)+1});const order=Object.keys(SUBJECTS);return Object.keys(counts).sort((a,b)=>{const ia=order.indexOf(a),ib=order.indexOf(b);if(ia>-1&&ib>-1)return ia-ib;if(ia>-1)return -1;if(ib>-1)return 1;return a.localeCompare(b)}).map(s=>({key:s,count:counts[s]}))},[lessons]);
 const subjectLessons=useMemo(()=>lessons.filter(l=>(!subject||l.subject===subject)),[lessons,subject]);
 const allLessons=useMemo(()=>data?Object.values(data.grades||{}).flat():[],[data]);
 const matchTokens=(hay,nums,tokens)=>tokens.every(t=>/^\d+$/.test(t)?nums.includes(t):hay.includes(t));
 const lessonMatch=(l,tokens)=>{const subj=SUBJECTS[l.subject]||{};const hay=[l.title,l.subject,subj.en,subj.si,`grade ${l.grade}`,`${l.grade} ශ්‍රේණිය`,`ශ්‍රේණිය ${l.grade}`,`lesson ${l.lesson}`,`පාඩම ${l.lesson}`,l.part>1?`part ${l.part} කොටස ${l.part}`:''].join(' ').toLowerCase();return matchTokens(hay,[String(l.grade),String(l.lesson),String(l.part||1)],tokens)};
 const searchResults=useMemo(()=>{const tokens=query.trim().toLowerCase().split(/\s+/).filter(Boolean);if(!tokens.length)return[];return allLessons.filter(l=>lessonMatch(l,tokens)).slice(0,48)},[allLessons,query]);
 /* Search suggestions: matching history, grades, subjects, videos */
 const suggestions=useMemo(()=>{const q=query.trim().toLowerCase();const tokens=q.split(/\s+/).filter(Boolean);if(!tokens.length)return{hist:[],grades:[],subjects:[],videos:[]};
  const hist=history.filter(h=>h.toLowerCase().includes(q)&&h.toLowerCase()!==q).slice(0,3);
  const gradeToks=tokens.filter(t=>t==='grade'||t==='ශ්‍රේණිය'||/^\d+$/.test(t));
  const grades=gradeToks.length?GRADES.filter(g=>matchTokens(`grade ${g} ${g} ශ්‍රේණිය ශ්‍රේණිය ${g}`,[String(g)],gradeToks)).slice(0,3):[];
  const subjToks=tokens.filter(t=>t!=='grade'&&t!=='ශ්‍රේණිය'&&!/^\d+$/.test(t));
  const subjMap={};allLessons.forEach(l=>{if(!l.subject)return;if(!subjMap[l.subject])subjMap[l.subject]={key:l.subject,count:0,grades:new Set()};subjMap[l.subject].count++;subjMap[l.subject].grades.add(l.grade)});
  const subjects=subjToks.length?Object.values(subjMap).filter(s=>{const m=SUBJECTS[s.key]||{};return matchTokens([s.key,m.en,m.si].join(' ').toLowerCase(),[],subjToks)}).sort((a,b)=>b.count-a.count).slice(0,4):[];
  const videos=allLessons.filter(l=>lessonMatch(l,tokens)).slice(0,6);
  return{hist,grades,subjects,videos}},[allLessons,query,history]);
 const nextLessons=useMemo(()=>{if(!current||!data)return[];const arr=(data.grades[String(current.grade)]||[]).filter(l=>l.subject===current.subject);const i=arr.findIndex(l=>l.id===current.id);return i>=0?arr.slice(i+1,i+13):arr.slice(0,12)},[current,data]);
 const pickGrade=g=>{try{const r=JSON.parse(localStorage.getItem('vl-resume')||'{}');localStorage.setItem('vl-resume',JSON.stringify({...r,grade:g,subject:null,current:null,time:0}))}catch(_){}const c=cachedGrade(g);if(c)merge(g,c);loadGrade(g).then(ls=>merge(g,ls));setGrade(g);setSubject(null);setCurrent(null);setShownCount(PAGE);setQuery('');setStep(2);setTimeout(()=>subjectRef.current&&subjectRef.current.scrollIntoView({behavior:'smooth',block:'start'}),60)};
 const pickSubject=s=>{try{const r=JSON.parse(localStorage.getItem('vl-resume')||'{}');localStorage.setItem('vl-resume',JSON.stringify({...r,grade,subject:s,current:null,time:0,scrollY:window.scrollY}))}catch(_){} setSubject(s);setCurrent(null);setShownCount(PAGE);setQuery('');setStep(3);setTimeout(()=>lessonsRef.current&&lessonsRef.current.scrollIntoView({behavior:'smooth',block:'start'}),60)};
 const persist=(patch)=>{try{const r=JSON.parse(localStorage.getItem('vl-resume')||'{}');localStorage.setItem('vl-resume',JSON.stringify({...r,...patch,updated:Date.now()}))}catch(_){}};
 const open=l=>{setCurrent(l);setResumeAt(0);setGrade(l.grade);setSubject(l.subject);persist({grade:l.grade,subject:l.subject,current:l,time:0,scrollY:window.scrollY});window.scrollTo({top:0,behavior:'smooth'})};
 useEffect(()=>{if(current)return;let t;const f=()=>{clearTimeout(t);t=setTimeout(()=>{try{const r=JSON.parse(localStorage.getItem('vl-resume')||'{}');if(!r.current)localStorage.setItem('vl-resume',JSON.stringify({...r,grade,subject,scrollY:window.scrollY}))}catch(_){}},400)};window.addEventListener('scroll',f,{passive:true});return()=>{window.removeEventListener('scroll',f);clearTimeout(t)}},[current,grade,subject]);
 const subjName=s=>SUBJECTS[s]?(si?SUBJECTS[s].si:SUBJECTS[s].en):s;
 const pickGradeSubject=(g,s)=>{const c=cachedGrade(g);if(c)merge(g,c);loadGrade(g).then(ls=>merge(g,ls));setGrade(g);setSubject(s);setCurrent(null);setShownCount(PAGE);setQuery('');setStep(3);persist({grade:g,subject:s,current:null,time:0});setTimeout(()=>lessonsRef.current&&lessonsRef.current.scrollIntoView({behavior:'smooth',block:'start'}),80)};
 const closeSuggest=()=>{setSearchFocus(false);setActiveSug(-1);if(searchInputRef.current)searchInputRef.current.blur()};
 const sugGrade=g=>{saveHistory(query);closeSuggest();pickGrade(g)};
 const sugSubject=s=>{saveHistory(query);closeSuggest();const want=parseInt((query.match(/\b(6|7|8|9|10|11)\b/)||[])[1],10);const gs=[...s.grades].sort((a,b)=>a-b);const g=gs.includes(want)?want:(gs.includes(grade)?grade:gs[0]);pickGradeSubject(g,s.key)};
 const sugVideo=l=>{saveHistory(query);closeSuggest();open(l)};
 const sugHistory=h=>{setQuery(h);setActiveSug(-1);if(searchInputRef.current)searchInputRef.current.focus()};
 /* Flat suggestion list for keyboard navigation (history, grades, subjects, videos) */
 const sugItems=query.trim()?[
  ...suggestions.hist.map(h=>({kind:'history',h,run:()=>sugHistory(h)})),
  ...suggestions.grades.map(g=>({kind:'grade',g,run:()=>sugGrade(g)})),
  ...suggestions.subjects.map(s=>({kind:'subject',s,run:()=>sugSubject(s)})),
  ...suggestions.videos.map(l=>({kind:'video',l,run:()=>sugVideo(l)})),
 ]:history.map(h=>({kind:'history',h,run:()=>sugHistory(h)}));
 const onSearchKey=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!sugItems.length)return;setSearchFocus(true);setActiveSug(v=>{const n=e.key==='ArrowDown'?v+1:v-1;return n<0?sugItems.length-1:n>=sugItems.length?0:n})}
  else if(e.key==='Escape'){setSearchFocus(false);setActiveSug(-1)}
  else if(e.key==='Enter'){e.preventDefault();if(activeSug>=0&&sugItems[activeSug])sugItems[activeSug].run();else if(query.trim()){saveHistory(query);closeSuggest()}}};
 const hl=(text)=>{const q=query.trim();if(!q)return text;const i=text.toLowerCase().indexOf(q.toLowerCase());if(i<0)return text;return<>{text.slice(0,i)}<strong>{text.slice(i,i+q.length)}</strong>{text.slice(i+q.length)}</>};
 const ICO={
  search:<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>,
  clock:<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>,
  x:<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>,
 };
 return(<>
  <div className="page-banner"><img className="banner-img" src="/images/classroom-tie-v8-480.webp" srcSet="/images/classroom-tie-v8-480.webp 480w, /images/classroom-tie-v8-640.webp 640w, /images/classroom-tie-v8.webp 1200w" sizes="100vw" width="1200" height="900" decoding="async" alt=""/><div className="banner-shade"/><div className="banner-in"><h1>{si?'වීඩියෝ පාඩම්':'Video Lessons'}</h1><p>{si?'6–11 ශ්‍රේණි · ශ්‍රේණිය → විෂය → පාඩම':'Grades 6–11 · Grade → Subject → Lesson'}</p></div></div>
  <section>
   <div className="vl-search-wrap" ref={searchWrapRef}>
    <input ref={searchInputRef} className="vl-search vl-search-top" type="search" value={query} autoComplete="off"
     onFocus={()=>{prefetchAllVideoLessons();setSearchFocus(true)}}
     onChange={e=>{setQuery(e.target.value);setSearchFocus(true);setActiveSug(-1)}}
     onKeyDown={onSearchKey}
     placeholder={si?'පාඩම, විෂය හෝ ශ්‍රේණිය සොයන්න…':'Search lesson, subject or grade…'} aria-label={si?'වීඩියෝ පාඩම් සොයන්න':'Search video lessons'} aria-expanded={searchFocus&&sugItems.length>0}/>
    {query&&<button type="button" className="vl-search-clear" aria-label={si?'සෙවුම මකන්න':'Clear search'} onMouseDown={e=>e.preventDefault()} onClick={()=>{setQuery('');setActiveSug(-1);if(searchInputRef.current)searchInputRef.current.focus()}}>{ICO.x}</button>}
    {searchFocus&&sugItems.length>0&&(
    <div className="vl-suggest" role="listbox" onMouseDown={e=>e.preventDefault()}>
     {!query.trim()&&history.length>0&&(
      <div className="vl-sug-head"><span>{si?'මෑත සෙවුම්':'Recent searches'}</span>
       <button type="button" className="vl-sug-clearall" onClick={clearHistory}>{si?'සියල්ල මකන්න':'Clear all'}</button></div>)}
     {sugItems.map((it,i)=>(
      <div key={it.kind+'-'+(it.h||it.g||(it.s&&it.s.key)||(it.l&&it.l.id))} role="option" aria-selected={activeSug===i}
       className={`vl-sug-row${activeSug===i?' active':''}`} onMouseEnter={()=>setActiveSug(i)} onClick={()=>it.run()}>
       {it.kind==='video'
        ?<img className="vl-sug-thumb" src={`https://i.ytimg.com/vi/${it.l.id}/mqdefault.jpg`} alt="" loading="lazy" decoding="async"/>
        :<span className="vl-sug-ico">{it.kind==='history'?ICO.clock:ICO.search}</span>}
       <span className="vl-sug-label">
        {it.kind==='history'&&hl(it.h)}
        {it.kind==='grade'&&<>{si?`${it.g} ශ්‍රේණිය`:`Grade ${it.g}`}<small>{(byGrade[it.g]||[]).length?` · ${(byGrade[it.g]||[]).length} ${si?'වීඩියෝ පාඩම්':'video lessons'}`:''}</small></>}
        {it.kind==='subject'&&<>{hl(subjName(it.s.key))}<small> · {it.s.count} {si?'වීඩියෝ පාඩම්':'video lessons'}</small></>}
        {it.kind==='video'&&<>{it.l.title}<small>{si?`${it.l.grade} ශ්‍රේණිය`:`Grade ${it.l.grade}`} · {subjName(it.l.subject)} · {si?'පාඩම':'Lesson'} {it.l.lesson}{it.l.part>1?` · ${si?'කොටස':'Part'} ${it.l.part}`:''}</small></>}
       </span>
       {it.kind!=='history'&&<span className="vl-sug-badge">{it.kind==='grade'?(si?'ශ්‍රේණිය':'Grade'):it.kind==='subject'?(si?'විෂය':'Subject'):(si?'වීඩියෝ':'Video')}</span>}
       {it.kind==='history'&&<button type="button" className="vl-sug-x" aria-label={si?'මෙය ඉවත් කරන්න':'Remove'} onClick={e=>{e.stopPropagation();removeHistory(it.h)}}>{ICO.x}</button>}
      </div>))}
    </div>)}
   </div>
   {query.trim()&&!current?(<>
     <h2 className="vl-step">{si?'සෙවුම් ප්‍රතිඵල':'Search results'} ({searchResults.length})</h2>
     {searchResults.length===0?<p>{si?'පාඩම් හමු නොවීය.':'No lessons found.'}</p>:
     <div className="vl-grid">{searchResults.map((l,i)=>(
      <button key={l.id} type="button" className="vl-card" onClick={()=>{saveHistory(query);open(l)}}>
       <Thumb id={l.id} eager={i<2}/>
       <span className="vl-card-body"><small>{si?`${l.grade} ශ්‍රේණිය`:`Grade ${l.grade}`} · {subjName(l.subject)} · {si?'පාඩම':'Lesson'} {l.lesson}{l.part>1?` · ${si?'කොටස':'Part'} ${l.part}`:''}</small><strong>{l.title}</strong></span>
      </button>))}</div>}
   </>):current?(
    <div className="vl-player-view">
     <button type="button" className="vl-back" onClick={()=>{persist({current:null,time:0,grade:current.grade,subject:current.subject});setCurrent(null);setResumeAt(0)}}>← {si?'පාඩම් ලැයිස්තුවට':'Back to lessons'}</button>
     <PremiumVideoPlayer key={current.id} videoId={current.id} title={current.title} nextLesson={nextLessons[0]||null} nextLabel={si?'ඊළඟ පාඩම':'Next lesson'} replayLabel={si?'නැවත බලන්න':'Replay'} onNext={nextLessons[0]?()=>open(nextLessons[0]):null} startAt={resumeAt} onProgress={t=>persist({grade:current.grade,subject:current.subject,current,time:t})}/>
     <h2 className="vl-now-title">{current.title}</h2>
     <p className="vl-now-meta">{si?`${current.grade} ශ්‍රේණිය`:`Grade ${current.grade}`} · {subjName(current.subject)} · {si?'පාඩම':'Lesson'} {current.lesson}{current.part>1?` · ${si?'කොටස':'Part'} ${current.part}`:''}</p>
     {nextLessons.length>0&&(<>
      <h2 className="vl-step vl-next-head">{si?'ඊළඟ වීඩියෝ':'Next videos'}</h2>
      <div className="vl-grid vl-next-grid">{nextLessons.map((l,i)=>(
       <button key={l.id} type="button" className="vl-card" onClick={()=>open(l)}>
        <Thumb id={l.id} eager={i<2}/>
        <span className="vl-card-body"><small>{subjName(l.subject)} · {si?'පාඩම':'Lesson'} {l.lesson}{l.part>1?` · ${si?'කොටස':'Part'} ${l.part}`:''}</small><strong>{l.title}</strong></span>
       </button>))}</div>
     </>)}
    </div>
   ):(<>
    <h2 className="vl-step">{si?'1. ශ්‍රේණිය තෝරන්න':'1. Choose your grade'}</h2>
    <div className="vl-grades" role="tablist" aria-label={si?'ශ්‍රේණිය තෝරන්න':'Choose grade'}>
     {GRADES.map(g=>(<button key={g} type="button" role="tab" aria-selected={grade===g} className={`vl-grade${grade===g?' active':''}`} onClick={()=>pickGrade(g)}>{si?`${g} ශ්‍රේණිය`:`Grade ${g}`}</button>))}
    </div>
    <h2 ref={subjectRef} className="vl-step vl-scroll-anchor">{si?'2. විෂය තෝරන්න':'2. Choose a subject'}</h2>
    {!lessons.length?<Skeleton/>:
    <div className="vl-subject-grid">
     <button type="button" className={`vl-subject-card${!subject?' active':''}`} onClick={()=>pickSubject(null)} aria-pressed={!subject}>
      <strong>{si?'සියලු විෂයන්':'All subjects'}</strong><small>{lessons.length} {si?'වීඩියෝ පාඩම්':'video lessons'}</small>
     </button>{subjects.map(s=>(
     <button key={s.key} type="button" className={`vl-subject-card${subject===s.key?' active':''}`} onClick={()=>pickSubject(s.key)} aria-pressed={subject===s.key}>
      <strong>{subjName(s.key)}</strong><small>{s.count} {si?'වීඩියෝ පාඩම්':'video lessons'}</small>
     </button>))}</div>}
    {lessons.length>0&&(<>
     <h2 ref={lessonsRef} className="vl-step vl-scroll-anchor">{si?'3. පාඩම තෝරන්න':'3. Choose a lesson'} — {subject?subjName(subject):(si?'සියලු විෂයන්':'All subjects')} ({subjectLessons.length})</h2>
     {subjectLessons.length===0?<p>{si?'පාඩම් හමු නොවීය.':'No lessons found.'}</p>:
     <div className="vl-grid">{subjectLessons.slice(0,shownCount).map((l,i)=>(
      <button key={l.id} type="button" className="vl-card" onClick={()=>open(l)}>
       <Thumb id={l.id} eager={i<4}/>
       <span className="vl-card-body"><small>{subjName(l.subject)} · {si?'පාඩම':'Lesson'} {l.lesson}{l.part>1?` · ${si?'කොටස':'Part'} ${l.part}`:''}</small><strong>{l.title}</strong></span>
      </button>))}</div>}
     {shownCount<subjectLessons.length&&<button type="button" className="vl-more" onClick={()=>setShownCount(c=>c+PAGE)}>{si?'තවත් පාඩම් පෙන්වන්න':'Show more lessons'} ({subjectLessons.length-shownCount})</button>}
    </>)}
   </>)}
   <p className="vl-credit">{si?'වීඩියෝ පාඩම් DP EDUCATION වෙතින්. © DP EDUCATION':'Video lessons courtesy of DP EDUCATION. © DP EDUCATION'}</p>
  </section>
 </>)}
