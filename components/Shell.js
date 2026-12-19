'use client';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {usePathname,useRouter} from 'next/navigation';
import Header from './Header'; import Sidebar from './Sidebar'; import Footer from './Footer';
import {t,extra} from '../lib/content';
const Ctx=createContext(null);
export const useLang=()=>useContext(Ctx);
const ROUTES=['/','/about','/news','/academics','/admissions','/staff','/gallery','/contact'];
export default function Shell({children}){
 const[lang,setLangState]=useState('en'); const[drawerOpen,setDrawerOpen]=useState(false); const[collapsed,setCollapsed]=useState(false);
 const router=useRouter(); const langBusy=useRef(false);
 useEffect(()=>{
  try{const l=localStorage.getItem('school-lang'); if(l==='si'||l==='en')flushSync(()=>setLangState(l)); setCollapsed(localStorage.getItem('school-sb')==='mini')}catch{}
  // reveal only after the saved language is applied: no English flash, no jump
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove('lang-pending')));
  // prefetch every page in idle time so navigation is instant, no refresh, no lag
  const pre=()=>ROUTES.forEach(r=>{try{router.prefetch(r)}catch{}});
  if('requestIdleCallback' in window){const id=requestIdleCallback(pre,{timeout:2000});return()=>cancelIdleCallback(id)}
  const id=setTimeout(pre,600);return()=>clearTimeout(id);
 },[router]);
 useEffect(()=>{document.documentElement.dataset.sb=collapsed?'mini':'full'},[collapsed]);
 useEffect(()=>{setDrawerOpen(false)},[usePathname()]);
 const setLang=l=>{
  if(l===lang||langBusy.current)return;
  try{localStorage.setItem('school-lang',l)}catch{}
  const apply=()=>{document.documentElement.dataset.lang=l;document.documentElement.lang=l;flushSync(()=>setLangState(l))};
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // smooth crossfade masks text-length changes: no shake / layout jump
  if(reduced||typeof document.startViewTransition!=='function'){apply();return}
  langBusy.current=true;document.documentElement.classList.add('lang-vt');
  try{const vt=document.startViewTransition(apply);const done=()=>{langBusy.current=false;document.documentElement.classList.remove('lang-vt')};vt.finished.then(done,done)}
  catch{apply();langBusy.current=false;document.documentElement.classList.remove('lang-vt')}
 };
 const pathname=usePathname();
 const d={...t[lang],...extra[lang]};
 return(<Ctx.Provider value={{lang,setLang,d}}><main>
  <Sidebar d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  <Header d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  <div key={pathname} className="page-enter">{children}</div><Footer d={d}/></main></Ctx.Provider>);
}
