'use client';
import {useEffect,useRef,useState} from 'react';
import {Icons} from './icons';
import Link from 'next/link';
import ThemeToggle from './ThemeToggle';
const LANGS=[{code:'en',label:'English',short:'EN'},{code:'si',label:'සිංහල',short:'සිං'}];
export default function Header({d,lang,setLang,drawerOpen,setDrawerOpen,collapsed,setCollapsed}){
 const[scrolled,setScrolled]=useState(false);
 const[langOpen,setLangOpen]=useState(false);
 const langRef=useRef(null),mLangRef=useRef(null);
 useEffect(()=>{const f=()=>setScrolled(window.scrollY>20);f();window.addEventListener('scroll',f,{passive:true});return()=>window.removeEventListener('scroll',f)},[]);
 useEffect(()=>{if(!langOpen)return;const down=e=>{if(!langRef.current?.contains(e.target)&&!mLangRef.current?.contains(e.target))setLangOpen(false)};const key=e=>{if(e.key==='Escape')setLangOpen(false)};document.addEventListener('mousedown',down);document.addEventListener('touchstart',down,{passive:true});document.addEventListener('keydown',key);return()=>{document.removeEventListener('mousedown',down);document.removeEventListener('touchstart',down);document.removeEventListener('keydown',key)}},[langOpen]);
 const pick=c=>{setLang(c);setLangOpen(false)};
 const toggleCollapsed=()=>{const n=!collapsed;setCollapsed(n);try{localStorage.setItem('school-sb',n?'mini':'full')}catch{}};
 return(<>
  {/* Desktop top bar — same structure as Website-N-TECH Header (.hb) */}
  <header className={`hb${scrolled?' scrolled':''}`}>
   <div className="hb-in">
    <button type="button" className="hb-collapse" onClick={toggleCollapsed} aria-label={d.toggleSidebar} aria-pressed={collapsed} title={d.toggleSidebar}><Icons.panel/></button>
    <div className="hb-spacer"/>
    <div className="hb-right"><ThemeToggle/>
     <div className="lang" ref={langRef}>
      <button type="button" className="hb-pill" onClick={()=>setLangOpen(v=>!v)} aria-label={d.language} aria-expanded={langOpen}><Icons.globe/><span>{LANGS.find(l=>l.code===lang)?.short}</span></button>
      <div className={`lang-menu${langOpen?' open':''}`} role="listbox">
       {LANGS.map(o=>(<button key={o.code} type="button" role="option" aria-selected={lang===o.code} className={`lang-item${lang===o.code?' active':''}`} onClick={()=>pick(o.code)}><span>{o.label}</span>{lang===o.code&&<Icons.check/>}</button>))}
      </div>
     </div>
    </div>
   </div>
  </header>
  {/* Mobile header — same structure as Website-N-TECH (.premium-header) */}
  <div className={`premium-header${scrolled?' scrolled':''}`}>
   <div className="header-content">
    <Link href="/" className="logo-box" onClick={()=>setDrawerOpen(false)}>
     <img src="/logo.webp" alt={d.name} width="38" height="38" className="header-logo"/>
     <span className="logo-copy">
      <span className={`logo-text${lang==='si'?' si':''}`}><span className="text-white">{d.nameMain[0]}&nbsp;</span><span className="text-accent">{d.nameMain[1]}</span></span>
      <span className="logo-subtitle">{d.motto}</span>
     </span>
    </Link>
    <div className="mobile-actions" ref={mLangRef}><ThemeToggle/>
     <button type="button" className={`lang-mobile-btn${langOpen?' open':''}`} onClick={()=>{setLangOpen(v=>!v);setDrawerOpen(false)}} aria-label={d.language}><Icons.globe/></button>
     <button type="button" className={`hamburger-btn${drawerOpen?' open':''}`} onClick={()=>{setDrawerOpen(v=>!v);setLangOpen(false)}} aria-label={d.toggleSidebar} aria-expanded={drawerOpen}><span className="line"/><span className="line"/><span className="line"/></button>
     <div className={`mobile-lang-card${langOpen?' open':''}`}>
      {LANGS.map(o=>(<div key={o.code} className={`mobile-lang-item${lang===o.code?' active':''}`} onClick={()=>pick(o.code)}><span>{o.label}</span>{lang===o.code&&<Icons.check/>}</div>))}
     </div>
    </div>
   </div>
  </div>
 </>);
}
