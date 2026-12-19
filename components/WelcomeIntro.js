'use client';
import {useEffect,useState} from 'react';
// Premium open intro (like N TECH): server-rendered in the layout so it is
// the first thing painted on load/refresh (covering any theme flash),
// pure CSS transform/opacity animation, removed from the DOM after ~2.4s.
// Layout persists across SPA navigation, so it never replays in-app.
export default function WelcomeIntro(){
 const [gone,setGone]=useState(false);
 useEffect(()=>{
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){setGone(true);return}
  const t=setTimeout(()=>setGone(true),2450);
  return()=>clearTimeout(t);
 },[]);
 if(gone)return null;
 return(<div className="welcome-intro" aria-hidden="true" onClick={()=>setGone(true)}>
  <div className="wi-glow"/>
  <div className="wi-center">
   <div className="wi-orbit">
    <span className="wi-ring wi-ring-a"/><span className="wi-ring wi-ring-b"/>
    <span className="wi-dot wi-dot-a"/><span className="wi-dot wi-dot-b"/>
    <img className="wi-logo" src="/logo.webp" alt="" width="104" height="104" fetchPriority="high"/>
   </div>
   <div className="wi-name"><span className="wi-en">MO / OKKAMPITIYA<br/><em>JANAPADA SCHOOL</em></span><span className="wi-si">මො / ඔක්කම්පිටිය<br/><em>ජනපද විද්‍යාලය</em></span></div>
   <div className="wi-motto"><span className="wi-en">KNOWLEDGE&nbsp;|&nbsp;DISCIPLINE&nbsp;|&nbsp;SERVICE</span><span className="wi-si">දැනුම&nbsp;|&nbsp;විනය&nbsp;|&nbsp;සේවය</span></div>
   <div className="wi-bar"><span/></div>
  </div>
 </div>);
}
