'use client';
import {useEffect,useState} from 'react';
// Premium 5s open intro: server-rendered in the layout so it is the first
// thing painted on load/refresh (covering any theme flash). Pure CSS
// transform/opacity choreography (rings, orbiting particles, logo reveal,
// staggered name, motto, progress) — no shadows, no blur, lag-free.
// Tap skips; layout persists across SPA navigation so it never replays.
const PARTICLES=[0,45,90,135,180,225,270,315];
function Letters({text,base=0}){return <>{[...text].map((ch,i)=><span key={i} className="wi-letter" style={{animationDelay:`${base+i*0.045}s`}}>{ch===' '?'\u00a0':ch}</span>)}</>}
export default function WelcomeIntro(){
 const [gone,setGone]=useState(false);
 useEffect(()=>{
  // Intro plays once per tab session on a full load/refresh only. The boot
  // script adds html.intro-skip before paint when this load is a page-to-page
  // navigation in a session that already saw it, so it can never replay
  // between pages even if a navigation falls back to a full load.
  try{sessionStorage.setItem('janapada-intro-played','1')}catch{}
  if(document.documentElement.classList.contains('intro-skip')){setGone(true);return}
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){setGone(true);return}
  const t=setTimeout(()=>setGone(true),5050);
  return()=>clearTimeout(t);
 },[]);
 if(gone)return null;
 return(<div className="welcome-intro" aria-hidden="true" onClick={()=>setGone(true)}>
  <span className="wi-orb wi-orb-a"/><span className="wi-orb wi-orb-b"/>
  <div className="wi-center">
   <div className="wi-orbit">
    <span className="wi-ring wi-ring-a"/><span className="wi-ring wi-ring-b"/><span className="wi-ring wi-ring-c"/>
    {PARTICLES.map(a=><span key={a} className="wi-particle" style={{'--a':`${a}deg`,animationDelay:`${a/360*0.5}s`}}><i/></span>)}
    <span className="wi-logo-wrap"><img className="wi-logo" src="/logo-intro-v2.webp" alt="" width="512" height="512" fetchPriority="high"/><span className="wi-shine"/></span>
   </div>
   <div className="wi-name">
    <span className="wi-en"><Letters text="MO / OKKAMPITIYA" base={0.55}/><br/><em><Letters text="JANAPADA SCHOOL" base={0.9}/></em></span>
    <span className="wi-si">මො / ඔක්කම්පිටිය<br/><em>ජනපද විද්‍යාලය</em></span>
   </div>
   <div className="wi-divider"><span/></div>
   <div className="wi-motto"><span className="wi-en">KNOWLEDGE&nbsp;|&nbsp;DISCIPLINE&nbsp;|&nbsp;SERVICE</span><span className="wi-si">දැනුම&nbsp;|&nbsp;විනය&nbsp;|&nbsp;සේවය</span></div>
   <div className="wi-years"><span className="wi-en">SINCE 1952 · 75 YEARS</span><span className="wi-si">1952 සිට · වසර 75ක්</span></div>
   <div className="wi-bar"><span/></div>
  </div>
 </div>);
}
