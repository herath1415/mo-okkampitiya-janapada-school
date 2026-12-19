'use client';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {usePathname,useRouter} from 'next/navigation';
import Header from './Header'; import Sidebar from './Sidebar'; import Footer from './Footer';
import {t,extra} from '../lib/content';
const Ctx=createContext(null);
export const useLang=()=>useContext(Ctx);
export default function Shell({children}){
 const router=useRouter(); const pathname=usePathname(); const resolveRef=useRef(null);
 useEffect(()=>{if(resolveRef.current){resolveRef.current();resolveRef.current=null}},[pathname]);
 useEffect(()=>{const onClick=e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href]');if(!a||a.target==='_blank')return;const url=new URL(a.href,location.href);if(url.origin!==location.origin)return;const href=url.pathname;if(href===location.pathname)return;e.preventDefault();const root=document.documentElement;if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches){router.push(href);return}const x=e.clientX||innerWidth/2,y=e.clientY||innerHeight/2;const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));root.style.setProperty('--vx',x+'px');root.style.setProperty('--vy',y+'px');root.style.setProperty('--vr',radius+'px');root.dataset.navTransition='1';const cleanup=()=>{delete root.dataset.navTransition;root.style.removeProperty('--vx');root.style.removeProperty('--vy');root.style.removeProperty('--vr')};const tr=document.startViewTransition(()=>new Promise(res=>{const t=setTimeout(res,900);resolveRef.current=()=>{clearTimeout(t);res()};router.push(href)}));tr.finished.then(cleanup,cleanup)};document.addEventListener('click',onClick);return()=>document.removeEventListener('click',onClick)},[router]);
 const[lang,setLangState]=useState('en'); const[drawerOpen,setDrawerOpen]=useState(false); const[collapsed,setCollapsed]=useState(false);
 useEffect(()=>{try{const l=localStorage.getItem('school-lang'); if(l==='si'||l==='en')setLangState(l); setCollapsed(localStorage.getItem('school-sb')==='mini')}catch{}},[]);
 useEffect(()=>{document.documentElement.dataset.sb=collapsed?'mini':'full'},[collapsed]);
 const setLang=l=>{setLangState(l);try{localStorage.setItem('school-lang',l)}catch{}};
 const d={...t[lang],...extra[lang]};
 return(<Ctx.Provider value={{lang,setLang,d}}><main>
  <Sidebar d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  <Header d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  {children}<Footer d={d}/></main></Ctx.Provider>);
}
