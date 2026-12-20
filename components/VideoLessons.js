'use client';
import {useEffect,useMemo,useState} from 'react';
import {useLang} from './Shell';
import PremiumVideoPlayer from './PremiumVideoPlayer';
const GRADES=[6,7,8,9,10,11];
const SUBJECTS={
 Mathematics:{en:'Mathematics',si:'ගණිතය'},
 Science:{en:'Science',si:'විද්‍යාව'},
 English:{en:'English',si:'ඉංග්‍රීසි'},
};
const PAGE=24;
export default function VideoLessons(){
 const{lang}=useLang();const si=lang==='si';
 const[data,setData]=useState(null);const[grade,setGrade]=useState(6);
 const[subject,setSubject]=useState(null);const[current,setCurrent]=useState(null);
 const[shownCount,setShownCount]=useState(PAGE);const[query,setQuery]=useState('');
 useEffect(()=>{let dead=false;fetch('/video-lessons.json').then(r=>r.json()).then(d=>{if(!dead)setData(d)}).catch(()=>{if(!dead)setData({grades:{}})});return()=>{dead=true}},[]);
 const lessons=(data&&data.grades[String(grade)])||[];
 const subjects=useMemo(()=>{const counts={};lessons.forEach(l=>{counts[l.subject]=(counts[l.subject]||0)+1});return Object.keys(SUBJECTS).filter(s=>counts[s]).map(s=>({key:s,count:counts[s]}))},[lessons]);
 const subjectLessons=useMemo(()=>{if(!subject)return[];const q=query.trim().toLowerCase();return lessons.filter(l=>l.subject===subject&&(!q||l.title.toLowerCase().includes(q)||String(l.lesson)===q))},[lessons,subject,query]);
 const pickGrade=g=>{setGrade(g);setSubject(null);setCurrent(null);setShownCount(PAGE);setQuery('')};
 const pickSubject=s=>{setSubject(s);setCurrent(null);setShownCount(PAGE);setQuery('')};
 const open=l=>{setCurrent(l);window.scrollTo({top:0,behavior:'smooth'})};
 const subjName=s=>SUBJECTS[s]?(si?SUBJECTS[s].si:SUBJECTS[s].en):s;
 return(<>
  <div className="page-banner"><img className="banner-img" src="/images/classroom-tie-v8-480.webp" srcSet="/images/classroom-tie-v8-480.webp 480w, /images/classroom-tie-v8-640.webp 640w, /images/classroom-tie-v8.webp 1200w" sizes="100vw" width="1200" height="900" decoding="async" alt=""/><div className="banner-shade"/><div className="banner-in"><h1>{si?'වීඩියෝ පාඩම්':'Video Lessons'}</h1><p>{si?'6–11 ශ්‍රේණි · ශ්‍රේණිය → විෂය → පාඩම':'Grades 6–11 · Grade → Subject → Lesson'}</p></div></div>
  <section>
   {current?(
    <div className="vl-player-view">
     <button type="button" className="vl-back" onClick={()=>setCurrent(null)}>← {si?'පාඩම් ලැයිස්තුවට':'Back to lessons'}</button>
     <PremiumVideoPlayer key={current.id} videoId={current.id} title={current.title}/>
     <h2 className="vl-now-title">{current.title}</h2>
     <p className="vl-now-meta">{si?`${current.grade} ශ්‍රේණිය`:`Grade ${current.grade}`} · {subjName(current.subject)} · {si?'පාඩම':'Lesson'} {current.lesson}{current.part>1?` · ${si?'කොටස':'Part'} ${current.part}`:''}</p>
    </div>
   ):(<>
    <h2 className="vl-step">{si?'1. ශ්‍රේණිය තෝරන්න':'1. Choose your grade'}</h2>
    <div className="vl-grades" role="tablist" aria-label={si?'ශ්‍රේණිය තෝරන්න':'Choose grade'}>
     {GRADES.map(g=>(<button key={g} type="button" role="tab" aria-selected={grade===g} className={`vl-grade${grade===g?' active':''}`} onClick={()=>pickGrade(g)}>{si?`${g} ශ්‍රේණිය`:`Grade ${g}`}</button>))}
    </div>
    <h2 className="vl-step">{si?'2. විෂය තෝරන්න':'2. Choose a subject'}</h2>
    {!data?<p>{si?'පූරණය වෙමින්…':'Loading…'}</p>:
    <div className="vl-subject-grid">{subjects.map(s=>(
     <button key={s.key} type="button" className={`vl-subject-card${subject===s.key?' active':''}`} onClick={()=>pickSubject(s.key)} aria-pressed={subject===s.key}>
      <strong>{subjName(s.key)}</strong><small>{s.count} {si?'වීඩියෝ පාඩම්':'video lessons'}</small>
     </button>))}</div>}
    {data&&!subject&&<p className="vl-hint">{si?'පාඩම් බැලීමට ඉහතින් විෂයක් තෝරන්න.':'Select a subject above to see its lessons in order.'}</p>}
    {subject&&(<>
     <h2 className="vl-step">{si?'3. පාඩම තෝරන්න':'3. Choose a lesson'} — {subjName(subject)} ({subjectLessons.length})</h2>
     <input className="vl-search" type="search" value={query} onChange={e=>{setQuery(e.target.value);setShownCount(PAGE)}} placeholder={si?'පාඩමක් සොයන්න…':'Search lessons…'} aria-label={si?'පාඩමක් සොයන්න':'Search lessons'}/>
     {subjectLessons.length===0?<p>{si?'පාඩම් හමු නොවීය.':'No lessons found.'}</p>:
     <div className="vl-grid">{subjectLessons.slice(0,shownCount).map(l=>(
      <button key={l.id} type="button" className="vl-card" onClick={()=>open(l)}>
       <span className="vl-thumb"><img src={`https://i.ytimg.com/vi/${l.id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" width="480" height="360"/><span className="vl-play">▶</span></span>
       <span className="vl-card-body"><small>{subjName(l.subject)} · {si?'පාඩම':'Lesson'} {l.lesson}{l.part>1?` · ${si?'කොටස':'Part'} ${l.part}`:''}</small><strong>{l.title}</strong></span>
      </button>))}</div>}
     {shownCount<subjectLessons.length&&<button type="button" className="vl-more" onClick={()=>setShownCount(c=>c+PAGE)}>{si?'තවත් පාඩම් පෙන්වන්න':'Show more lessons'} ({subjectLessons.length-shownCount})</button>}
    </>)}
   </>)}
   <div className="vl-credit-box">
    <h3>{si?'ගෞරවය හා ප්‍රකාශන හිමිකම':'Credit & Copyright'}</h3>
    <p>{si?'මෙම පිටුවේ සියලුම වීඩියෝ පාඩම් DP EDUCATION විසින් නිර්මාණය කර ප්‍රකාශයට පත් කරන ලද ඒවාය. අපගේ සිසුන්ගේ අධ්‍යාපනය සඳහා පමණක් ඒවා මෙහි YouTube හරහා කාවැද්දීමෙන් (embed) පෙන්වනු ලැබේ.':'All video lessons on this page were created and published by DP EDUCATION. They are shown here, embedded via YouTube, solely for our students’ learning.'}</p>
    <p>© DP EDUCATION — {si?'සියලුම වීඩියෝවල ප්‍රකාශන හිමිකම සහ සියලුම අයිතිවාසිකම් DP EDUCATION සතුය. වීඩියෝ නැවත උඩුගත කිරීම, බෙදාහැරීම හෝ වාණිජ භාවිතය හිමිකරුගේ අවසරයකින් තොරව නොකළ යුතුය.':'Copyright and all rights in every video belong to DP EDUCATION. Videos must not be re-uploaded, redistributed or used commercially without the owner’s permission.'}</p>
    <p>{si?'මුල් නාලිකා:':'Original channels:'}{' '}
     <a href="https://www.youtube.com/@DPEducationMathsSinhala" target="_blank" rel="noopener noreferrer">DP Education – ගණිතය</a>{' · '}
     <a href="https://www.youtube.com/@DPEducationScience" target="_blank" rel="noopener noreferrer">DP Education – Science</a>{' · '}
     <a href="https://www.youtube.com/@DPEducationEnglishAcademy" target="_blank" rel="noopener noreferrer">DP Education – English Academy</a>
    </p>
    <p>{si?'හිමිකරුට ඉවත් කිරීමක් හෝ නිවැරදි කිරීමක් අවශ්‍ය නම් කරුණාකර අප අමතන්න:':'If the copyright owner requests removal or correction, please contact us:'} <a href="mailto:janapadaschool@gmail.com">janapadaschool@gmail.com</a></p>
   </div>
  </section>
 </>)}
