'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import {flushSync} from 'react-dom';
import {usePathname,useRouter} from 'next/navigation';
import Header from './Header'; import Sidebar from './Sidebar'; import Footer from './Footer';
import {t,extra} from '../lib/content';
const Ctx=createContext(null);
export const useLang=()=>useContext(Ctx);
const ROUTES=['/','/about','/news','/academics','/pass-papers','/admissions','/staff','/gallery','/feedback','/contact','/privacy','/terms'];
export default function Shell({children}){
 const[lang,setLangState]=useState('en'); const[drawerOpen,setDrawerOpen]=useState(false); const[collapsed,setCollapsed]=useState(false);
 const router=useRouter();
 useEffect(()=>{
  try{const l=localStorage.getItem('school-lang'); if(l==='si'||l==='en')flushSync(()=>setLangState(l)); setCollapsed(localStorage.getItem('school-sb')==='mini')}catch{}
  // reveal only after the saved language is applied: no English flash, no jump
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('lang-pending')));
  // prefetch every page in idle time so navigation is instant, no refresh, no lag
  // Long-press image save / drag guard (like Website-N-TECH, images only so
  // normal links and text behaviour elsewhere stay school-friendly).
  const guard=e=>{if(e.target&&e.target.closest&&e.target.closest('img'))e.preventDefault()};
  document.addEventListener('contextmenu',guard);
  document.addEventListener('dragstart',guard);
  // Data-saver / slow-connection / low-memory phones: no prefetch at all,
  // pages load on tap only (less data, less lag). Capable devices still
  // prefetch in idle time for instant navigation.
  const conn=navigator.connection||{};
  const lite=conn.saveData||/2g|3g/.test(conn.effectiveType||'')||(navigator.deviceMemory&&navigator.deviceMemory<=2);
  if(lite)return;
  const pre=()=>ROUTES.forEach(r=>{try{router.prefetch(r)}catch{}});
  if('requestIdleCallback' in window){const id=requestIdleCallback(pre,{timeout:5000});return()=>cancelIdleCallback(id)}
  const id=setTimeout(pre,2500);return()=>clearTimeout(id);
 },[router]);
 useEffect(()=>{document.documentElement.dataset.sb=collapsed?'mini':'full'},[collapsed]);
 // App-shell service worker (production only): refresh paints instantly
 // from a dark/light-separated cache, revalidated in the background, so
 // no browser-canvas flash while no-store HTML loads. updateViaCache
 // 'none' + reg.update() keep the SW itself from ever going stale.
 useEffect(()=>{
  if(process.env.NODE_ENV!=='production')return;
  if(!('serviceWorker' in navigator))return;
  if(location.protocol!=='https:'||/^(localhost|127\.)/.test(location.hostname))return;
  let reg=null;
  const sendTheme=()=>{try{const th=document.documentElement.dataset.theme==='dark'?'dark':'light';
   const target=(reg&&(reg.active||reg.waiting||reg.installing))||navigator.serviceWorker.controller;
   if(target)target.postMessage({type:'THEME',theme:th})}catch{}};
  const onTheme=()=>sendTheme();
  window.addEventListener('school-theme',onTheme);
  navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'})
   .then(r=>{reg=r;try{r.update()}catch{}
    if(r.waiting)try{r.waiting.postMessage({type:'SKIP_WAITING'})}catch{}
    r.addEventListener('updatefound',()=>{const nw=r.installing;
     if(nw)nw.addEventListener('statechange',()=>{if(nw.state==='installed'&&navigator.serviceWorker.controller){try{nw.postMessage({type:'SKIP_WAITING'})}catch{}}})});
    sendTheme();
    // Hand the SW the assets this page already loaded (JS/CSS/hero) so
    // the first controlled refresh paints with zero network.
    try{const urls=performance.getEntriesByType('resource').map(e=>e.name)
      .filter(u=>u.startsWith(location.origin)&&(/\/_next\/static\//.test(u)||/\/images\//.test(u)||/logo\.webp|favicon/.test(u)));
     const target=r.active||navigator.serviceWorker.controller;
     if(target&&urls.length)target.postMessage({type:'CACHE_ASSETS',urls})}catch{}
   }).catch(()=>{});
  navigator.serviceWorker.ready.then(()=>sendTheme()).catch(()=>{});
  return()=>window.removeEventListener('school-theme',onTheme);
 },[]);
 const pathname=usePathname();
 useEffect(()=>{setDrawerOpen(false)},[pathname]);
 const setLang=l=>{
  if(l===lang)return;
  try{localStorage.setItem('school-lang',l)}catch{}
  // Instant in-place text swap: NO view-transition crossfade (both snapshots
  // fading = page background shows through = light blink, worst in dark mode),
  // no opacity/transform animation, scroll position untouched.
  document.documentElement.dataset.lang=l;document.documentElement.lang=l;setLangState(l);
 };
 const d={...t[lang],...extra[lang]};
 return(<Ctx.Provider value={{lang,setLang,d}}><main>
  <Sidebar d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  <Header d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  <div>{children}</div><Footer d={d}/></main></Ctx.Provider>);
}
