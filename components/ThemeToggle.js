'use client';
import {useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
export default function ThemeToggle({className=''}){
 const[theme,setTheme]=useState(()=>typeof document!=='undefined'&&document.documentElement.dataset.theme==='dark'?'dark':'light');
 const busy=useRef(false);
 // Resolve the saved theme (newest timestamp of localStorage vs cookie,
 // dark wins a legacy tie) and re-apply it after hydration, so a refresh
 // can never flip dark -> light even if cached HTML or hydration reset it.
 function resolve(){const P=v=>{const m=/^(dark|light)(?::(\d+))?$/.exec(v||'');return m?{t:m[1],ts:+m[2]||0}:null};
  let a=null,b=null;try{a=P(localStorage.getItem('school-theme'))}catch{}
  const cm=document.cookie.match(/(?:^|; )school-theme=([^;]+)/);if(cm)b=P(decodeURIComponent(cm[1]));
  const w=a&&b?(a.ts===b.ts?(a.t==='dark'?a:b):(a.ts>b.ts?a:b)):(a||b);
  return w?w.t:(document.documentElement.dataset.theme==='dark'?'dark':'light')}
 function paint(next){const de=document.documentElement;de.dataset.theme=next;de.style.setProperty('background',next==='dark'?'#0a1626':'#f4f9ff','important');de.style.colorScheme=next}
 useEffect(()=>{const th=resolve();paint(th);setTheme(th);
  const on=e=>{if(e.detail==='dark'||e.detail==='light'){paint(e.detail);setTheme(e.detail)}};
  window.addEventListener('school-theme',on);return()=>window.removeEventListener('school-theme',on)},[]);
 function apply(next){paint(next);const val=next+':'+Date.now();
  try{localStorage.setItem('school-theme',val)}catch{}
  try{document.cookie='school-theme='+val+';path=/;max-age=31536000;SameSite=Lax;Secure'}catch{}
  // Server-set cookie too: guarantees persistence even if document.cookie
  // is dropped, so the Worker serves the next refresh already in this mode.
  try{fetch('/api/theme?t='+next,{keepalive:true,credentials:'same-origin'}).catch(()=>{})}catch{}
  try{window.dispatchEvent(new CustomEvent('school-theme',{detail:next}))}catch{}
  // Tell the service worker immediately so the next refresh serves the
  // cached shell in this mode, not the previous one.
  try{if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.controller.postMessage({type:'THEME',theme:next})}catch{}
  flushSync(()=>setTheme(next))}
 function toggle(e){
  if(busy.current)return;
  const next=theme==='dark'?'light':'dark';
  const root=document.documentElement;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Fallback (old browsers / reduced motion): instant switch, no animation cost.
  if(reduced||typeof document.startViewTransition!=='function'){apply(next);return}
  const r=e.currentTarget.getBoundingClientRect();
  const x=r.left+r.width/2, y=r.top+r.height/2;
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  root.style.setProperty('--vx',x+'px');
  root.style.setProperty('--vy',y+'px');
  root.style.setProperty('--vr',radius+'px');
  busy.current=true;
  root.classList.add('theme-vt');
  try{
   const vt=document.startViewTransition(()=>apply(next));
   const done=()=>{busy.current=false;root.classList.remove('theme-vt')};
   vt.finished.then(done,done);
  }catch{apply(next);busy.current=false;root.classList.remove('theme-vt')}
 }
 return(<button type="button" suppressHydrationWarning className={`theme-toggle ${className}`} onClick={toggle} aria-label={`Switch to ${theme==='dark'?'light':'dark'} mode`} title="Dark / light mode">
  <svg className="tt-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
  <svg className="tt-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
 </button>);
}
