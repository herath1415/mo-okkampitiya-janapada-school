'use client';
import {createContext,useContext,useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import Header from './Header'; import Sidebar from './Sidebar'; import Footer from './Footer';
import {t,extra} from '../lib/content';
const Ctx=createContext(null);
export const useLang=()=>useContext(Ctx);
export default function Shell({children}){
 const[lang,setLangState]=useState('en'); const[drawerOpen,setDrawerOpen]=useState(false); const[collapsed,setCollapsed]=useState(false);
 useEffect(()=>{try{const l=localStorage.getItem('school-lang'); if(l==='si'||l==='en')setLangState(l); setCollapsed(localStorage.getItem('school-sb')==='mini')}catch{}},[]);
 useEffect(()=>{document.documentElement.dataset.sb=collapsed?'mini':'full'},[collapsed]);
 const setLang=l=>{setLangState(l);try{localStorage.setItem('school-lang',l)}catch{}};
 const pathname=usePathname();
 const d={...t[lang],...extra[lang]};
 return(<Ctx.Provider value={{lang,setLang,d}}><main>
  <Sidebar d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  <Header d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  <div key={pathname} className="page-enter">{children}</div><Footer d={d}/></main></Ctx.Provider>);
}
