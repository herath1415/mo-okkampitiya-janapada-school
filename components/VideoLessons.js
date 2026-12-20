'use client';
import {useMemo,useRef,useState} from 'react';
import {useLang} from './Shell';
import PremiumVideoPlayer from './PremiumVideoPlayer';
import data from '../lib/video-lessons.json';
const GRADES=[6,7,8,9,10,11];
export default function VideoLessons(){
 const{lang}=useLang();const si=lang==='si';
 const[grade,setGrade]=useState(6);const[subject,setSubject]=useState('All');const[current,setCurrent]=useState(null);const playerRef=useRef(null);
 const lessons=(data.grades[String(grade)]||[]);
 const subjects=useMemo(()=>['All',...new Set(lessons.map(l=>l.subject))],[lessons]);
 const shown=subject==='All'?lessons:lessons.filter(l=>l.subject===subject);
 const open=l=>{setCurrent(l);setTimeout(()=>{playerRef.current&&playerRef.current.scrollIntoView({behavior:'smooth',block:'start'})},50)};
 return(<>
  <div className="page-banner"><img className="banner-img" src="/images/classroom-tie-v8-480.webp" srcSet="/images/classroom-tie-v8-480.webp 480w, /images/classroom-tie-v8-640.webp 640w, /images/classroom-tie-v8.webp 1200w" sizes="100vw" width="1200" height="900" decoding="async" alt=""/><div className="banner-shade"/><div className="banner-in"><h1>{si?'වීඩියෝ පාඩම්':'Video Lessons'}</h1><p>{si?'6–11 ශ්‍රේණි · පන්තිය අනුව පාඩම්':'Grades 6–11 · Lessons by class'}</p></div></div>
  <section>
   <div className="vl-grades" role="tablist" aria-label={si?'ශ්‍රේණිය තෝරන්න':'Choose grade'}>
    {GRADES.map(g=>(<button key={g} type="button" role="tab" aria-selected={grade===g} className={`vl-grade${grade===g?' active':''}`} onClick={()=>{setGrade(g);setSubject('All')}}>{si?`${g} ශ්‍රේණිය`:`Grade ${g}`}</button>))}
   </div>
   {current&&<div ref={playerRef} className="vl-now">
     <PremiumVideoPlayer key={current.id} videoId={current.id} title={current.title}/>
     <h2 className="vl-now-title">{current.title}</h2>
     <p className="vl-now-meta">{si?`${current.grade} ශ්‍රේණිය`:`Grade ${current.grade}`} · {current.subject} · {si?'පාඩම':'Lesson'} {current.lesson}</p>
   </div>}
   <div className="vl-subjects">{subjects.map(s=>(<button key={s} type="button" className={`vl-subject${subject===s?' active':''}`} onClick={()=>setSubject(s)}>{s==='All'?(si?'සියලු විෂයන්':'All subjects'):s}</button>))}</div>
   {shown.length===0?<p>{si?'මෙම ශ්‍රේණියට තවම වීඩියෝ පාඩම් එකතු කර නැත.':'No video lessons added for this grade yet.'}</p>:
   <div className="vl-grid">{shown.map(l=>(
     <button key={l.id} type="button" className={`vl-card${current&&current.id===l.id?' active':''}`} onClick={()=>open(l)}>
      <span className="vl-thumb"><img src={`https://i.ytimg.com/vi/${l.id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" width="480" height="360"/><span className="vl-play">▶</span></span>
      <span className="vl-card-body"><small>{l.subject} · {si?'පාඩම':'Lesson'} {l.lesson}</small><strong>{l.title}</strong></span>
     </button>))}</div>}
   <p className="vl-credit">{si?'වීඩියෝ පාඩම් සඳහා ගෞරවය: DP EDUCATION. © DP EDUCATION — සියලුම වීඩියෝවල හිමිකම DP EDUCATION සතුය.':'Video lessons courtesy of DP EDUCATION. © DP EDUCATION — all videos remain the property of DP EDUCATION.'}</p>
  </section>
 </>)}
