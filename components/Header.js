'use client';
import {useEffect,useState} from 'react';
import {Icons} from './icons';
import Link from 'next/link';
import ThemeToggle from './ThemeToggle';
export default function Header({d,lang,setLang,drawerOpen,setDrawerOpen,collapsed,setCollapsed}){
 const[scrolled,setScrolled]=useState(false);
 useEffect(()=>{const f=()=>setScrolled(window.scrollY>20);f();window.addEventListener('scroll',f,{passive:true});return()=>window.removeEventListener('scroll',f)},[]);
 const toggleLang=()=>setLang(lang==='en'?'si':'en');
 const langBtn=(cls)=>(<button type="button" className={cls} onClick={toggleLang} aria-label={lang==='en'?'සිංහලට මාරු කරන්න':'Switch to English'} title={lang==='en'?'සිංහල':'English'}><Icons.translate/><span className="lang-badge" aria-hidden="true">{lang==='en'?'අ':'EN'}</span></button>);
 const toggleCollapsed=()=>{const n=!collapsed;setCollapsed(n);try{localStorage.setItem('school-sb',n?'mini':'full')}catch{}};
 return(<>
  {/* Desktop top bar — same structure as Website-N-TECH Header (.hb) */}
  <header className={`hb${scrolled?' scrolled':''}`}>
   <div className="hb-in">
    <button type="button" className="hb-collapse" onClick={toggleCollapsed} aria-label={d.toggleSidebar} aria-pressed={collapsed} title={d.toggleSidebar}><Icons.panel/></button>
    <div className="hb-spacer"/>
    <div className="hb-right"><ThemeToggle/>
     {langBtn('hb-pill lang-toggle')}
    </div>
   </div>
  </header>
  {/* Mobile header — same structure as Website-N-TECH (.premium-header) */}
  <div className={`premium-header${scrolled?' scrolled':''}`}>
   <div className="header-content">
    <Link href="/" className="logo-box" onClick={()=>setDrawerOpen(false)}>
     <img src="/logo-v2.webp" alt={d.name} width="38" height="38" className="header-logo"/>
     <span className="logo-copy">
      <span className={`logo-text${lang==='si'?' si':''}`}><span className="text-white">{d.nameMain[0]}&nbsp;</span><span className="text-accent">{d.nameMain[1]}</span></span>
      <span className="logo-subtitle">{d.motto}</span>
     </span>
    </Link>
    <div className="mobile-actions"><ThemeToggle/>
     {langBtn('lang-mobile-btn lang-toggle')}
     <button type="button" className={`hamburger-btn${drawerOpen?' open':''}`} onClick={()=>setDrawerOpen(v=>!v)} aria-label={d.toggleSidebar} aria-expanded={drawerOpen}><span className="line"/><span className="line"/><span className="line"/></button>
    </div>
   </div>
  </div>
 </>);
}
