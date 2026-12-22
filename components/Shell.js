'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import {flushSync} from 'react-dom';
import {usePathname,useRouter} from 'next/navigation';
import Header from './Header'; import Sidebar from './Sidebar'; import Footer from './Footer'; import SupportButton from './SupportButton';
import {t,extra} from '../lib/content';
const Ctx=createContext(null);
export const useLang=()=>useContext(Ctx);
const ROUTES=['/','/about','/history','/committees','/news','/academics','/pass-papers','/admissions','/staff','/gallery','/feedback','/contact','/privacy','/terms'];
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
 // No service worker: it made the refresh flash worse. Clean up any
 // registration/caches an earlier version left on this device.
 useEffect(()=>{
  try{
   if('serviceWorker' in navigator)navigator.serviceWorker.getRegistrations()
    .then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});
   if(window.caches)caches.keys()
    .then(ns=>ns.filter(n=>n.startsWith('janapada-')).forEach(n=>caches.delete(n)))
    .catch(()=>{});
  }catch{}
 },[]);
 const pathname=usePathname();
 useEffect(()=>{setDrawerOpen(false)},[pathname]);
 // Every internal page link navigates SPA-style, never a full refresh:
 // Next <Link> already does this, and this guard catches any plain <a>
 // (e.g. an admin announcement link pasted as a full same-site URL) so
 // page-to-page moves keep state and never replay the welcome intro.
 // Auth/API, downloads, mailto/tel, new-tab and modified clicks are left
 // to the browser.
 useEffect(()=>{
  const onClick=e=>{
   if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const a=e.target&&e.target.closest?e.target.closest('a[href]'):null;
   if(!a||a.target==='_blank'||a.hasAttribute('download'))return;
   let u;try{u=new URL(a.href,window.location.href)}catch{return}
   if(u.origin!==window.location.origin)return;
   if(u.pathname.startsWith('/api/'))return;
   if(/\.(pdf|zip|png|jpe?g|webp|ico|txt|xml|webmanifest)$/i.test(u.pathname))return;
   e.preventDefault();
   router.push(u.pathname+u.search+u.hash);
  };
  document.addEventListener('click',onClick);
  return()=>document.removeEventListener('click',onClick);
 },[router]);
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
  <div>{children}</div><Footer d={d}/><SupportButton lang={lang}/></main></Ctx.Provider>);
}
