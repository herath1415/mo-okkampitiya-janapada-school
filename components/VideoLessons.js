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
  const t=setInterval(()=>{VL_GRADES.forEach(g=>{const c2=cachedGrade(g);if(c2)merge(g,c2)})},800);
  const stop=setTimeout(()=>clearInterval(t),8000);
  return()=>{dead=true;clearInterval(t);clearTimeout(stop)}},[]);
 const data=Object.keys(byGrade).length?{grades:byGrade}:null;
 const lessons=byGrade[grade]||[];
 const subjects=useMemo(()=>{const counts={};lessons.forEach(l=>{if(l.subject)counts[l.subject]=(counts[l.subject]||0)+1});const order=Object.keys(SUBJECTS);return Object.keys(counts).sort((a,b)=>{const ia=order.indexOf(a),ib=order.indexOf(b);if(ia>-1&&ib>-1)return ia-ib;if(ia>-1)return -1;if(ib>-1)return 1;return a.localeCompare(b)}).map(s=>({key:s,count:counts[s]}))},[lessons]);
 const subjectLessons=useMemo(()=>lessons.filter(l=>(!subject||l.subject===subject)),[lessons,subject]);
 const allLessons=useMemo(()=>data?Object.values(data.grades||{}).flat():[],[data]);
 const searchResults=useMemo(()=>{const tokens=query.trim().toLowerCase().split(/\s+/).filter(Boolean);if(!tokens.length)return[];return allLessons.filter(l=>{const subj=SUBJECTS[l.subject]||{};const hay=[l.title,l.subject,subj.en,subj.si,`grade ${l.grade}`,`${l.grade} ශ්‍රේණිය`,`ශ්‍රේණිය ${l.grade}`,`lesson ${l.lesson}`,`පාඩම ${l.lesson}`,l.part>1?`part ${l.part} කොටස ${l.part}`:''].join(' ').toLowerCase();const nums=[String(l.grade),String(l.lesson),String(l.part||1)];return tokens.every(t=>/^\d+$/.test(t)?nums.includes(t):hay.includes(t))}).slice(0,48)},[allLessons,query]);
 const nextLessons=useMemo(()=>{if(!current||!data)return[];const arr=(data.grades[String(current.grade)]||[]).filter(l=>l.subject===current.subject);const i=arr.findIndex(l=>l.id===current.id);return i>=0?arr.slice(i+1,i+13):arr.slice(0,12)},[current,data]);
 const pickGrade=g=>{try{const r=JSON.parse(localStorage.getItem('vl-resume')||'{}');localStorage.setItem('vl-resume',JSON.stringify({...r,grade:g,subject:null,current:null,time:0}))}catch(_){}const c=cachedGrade(g);if(c)merge(g,c);loadGrade(g).then(ls=>merge(g,ls));setGrade(g);setSubject(null);setCurrent(null);setShownCount(PAGE);setQuery('');setStep(2);setTimeout(()=>subjectRef.current&&subjectRef.current.scrollIntoView({behavior:'smooth',block:'start'}),60)};
 const pickSubject=s=>{try{const r=JSON.parse(localStorage.getItem('vl-resume')||'{}');localStorage.setItem('vl-resume',JSON.stringify({...r,grade,subject:s,current:null,time:0,scrollY:window.scrollY}))}catch(_){} setSubject(s);setCurrent(null);setShownCount(PAGE);setQuery('');setStep(3);setTimeout(()=>lessonsRef.current&&lessonsRef.current.scrollIntoView({behavior:'smooth',block:'start'}),60)};
 const persist=(patch)=>{try{const r=JSON.parse(localStorage.getItem('vl-resume')||'{}');localStorage.setItem('vl-resume',JSON.stringify({...r,...patch,updated:Date.now()}))}catch(_){}};
 const open=l=>{setCurrent(l);setResumeAt(0);setGrade(l.grade);setSubject(l.subject);persist({grade:l.grade,subject:l.subject,current:l,time:0,scrollY:window.scrollY});window.scrollTo({top:0,behavior:'smooth'})};
 useEffect(()=>{if(current)return;let t;const f=()=>{clearTimeout(t);t=setTimeout(()=>{try{const r=JSON.parse(localStorage.getItem('vl-resume')||'{}');if(!r.current)localStorage.setItem('vl-resume',JSON.stringify({...r,grade,subject,scrollY:window.scrollY}))}catch(_){}},400)};window.addEventListener('scroll',f,{passive:true});return()=>{window.removeEventListener('scroll',f);clearTimeout(t)}},[current,grade,subject]);
 const subjName=s=>SUBJECTS[s]?(si?SUBJECTS[s].si:SUBJECTS[s].en):s;
 return(<>
  <div className="page-banner"><img className="banner-img" src="/images/classroom-tie-v8-480.webp" srcSet="/images/classroom-tie-v8-480.webp 480w, /images/classroom-tie-v8-640.webp 640w, /images/classroom-tie-v8.webp 1200w" sizes="100vw" width="1200" height="900" decoding="async" alt=""/><div className="banner-shade"/><div className="banner-in"><h1>{si?'වීඩියෝ පාඩම්':'Video Lessons'}</h1><p>{si?'6–11 ශ්‍රේණි · ශ්‍රේණිය → විෂය → පාඩම':'Grades 6–11 · Grade → Subject → Lesson'}</p></div></div>
  <section>
   <div className="vl-search-wrap"><input className="vl-search vl-search-top" type="search" value={query} onFocus={()=>prefetchAllVideoLessons()} onChange={e=>setQuery(e.target.value)} placeholder={si?'පාඩම, විෂය හෝ ශ්‍රේණිය සොයන්න…':'Search lesson, subject or grade…'} aria-label={si?'වීඩියෝ පාඩම් සොයන්න':'Search video lessons'}/></div>
   {query.trim()&&!current?(<>
     <h2 className="vl-step">{si?'සෙවුම් ප්‍රතිඵල':'Search results'} ({searchResults.length})</h2>
     {searchResults.length===0?<p>{si?'පාඩම් හමු නොවීය.':'No lessons found.'}</p>:
     <div className="vl-grid">{searchResults.map((l,i)=>(
      <button key={l.id} type="button" className="vl-card" onClick={()=>open(l)}>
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
