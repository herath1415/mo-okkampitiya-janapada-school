'use client';
import {useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
export default function ThemeToggle({className=''}){
 const[theme,setTheme]=useState('light');
 const busy=useRef(false);
 useEffect(()=>{setTheme(document.documentElement.dataset.theme==='dark'?'dark':'light')},[]);
 function apply(next){const de=document.documentElement;de.dataset.theme=next;de.style.background=next==='dark'?'#0a1626':'#f4f9ff';de.style.colorScheme=next;try{localStorage.setItem('school-theme',next)}catch{}try{document.cookie='school-theme='+next+';path=/;max-age=31536000;SameSite=Lax'}catch{}flushSync(()=>setTheme(next))}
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
 return(<button type="button" className={`theme-toggle ${className}`} onClick={toggle} aria-label={`Switch to ${theme==='dark'?'light':'dark'} mode`} title="Dark / light mode">
  <svg className="tt-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
  <svg className="tt-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
 </button>);
}
