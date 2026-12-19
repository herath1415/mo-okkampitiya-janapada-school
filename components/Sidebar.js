'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {Icons,navSections} from './icons';
export default function Sidebar({d,lang,setLang,drawerOpen,setDrawerOpen,collapsed,setCollapsed}){
 const pathname=usePathname()||'/'; const active=pathname.length>1?pathname.replace(/\/$/,''):pathname; const setActive=()=>{};
 const sections=navSections(d); const isActive=href=>href==='/'?active==='/':href==='/pass-papers'?(active===href||(active.startsWith(href+'/')&&!active.startsWith('/pass-papers/ol'))):active===href||active.startsWith(href+'/');
 useEffect(()=>{if(!drawerOpen)return;const prev=document.body.style.overflow;document.body.style.overflow='hidden';const key=e=>{if(e.key==='Escape')setDrawerOpen(false)};document.addEventListener('keydown',key);return()=>{document.body.style.overflow=prev;document.removeEventListener('keydown',key)}},[drawerOpen,setDrawerOpen]);
 const toggleCollapsed=()=>{const n=!collapsed;setCollapsed(n);try{localStorage.setItem('school-sb',n?'mini':'full')}catch{}};
 const go=href=>{setActive(href);setDrawerOpen(false)};
 const renderNavItem=it=>{const Ico=Icons[it.icon];return(
  <Link key={it.href} href={it.href} prefetch={false} className={`nav-item${isActive(it.href)?' active':''}`} title={it.label} onClick={()=>go(it.href)}>
   <span className="ni-ico"><Ico/></span><span className="ni-label">{it.label}</span>{it.badge&&<span className="ni-badge">{it.badge}</span>}
  </Link>)};
 const renderDrawerItem=it=>{const Ico=Icons[it.icon];return(
  <Link key={it.href} href={it.href} prefetch={false} className={`d-item${isActive(it.href)?' active':''}`} onClick={()=>go(it.href)}>
   <span className="d-ico"><Ico/></span><span className="d-label">{it.label}</span>{it.badge&&<span className="d-badge">{it.badge}</span>}<span className="d-arrow"><Icons.arrow/></span>
  </Link>)};
 return(<>
  {/* Desktop sidebar — same structure as Website-N-TECH (.sb / pane-head / pane-body / pane-foot) */}
  <aside className="sb" aria-label="Navigation">
   <div className="pane-head">
    <Link href="/" className="sb-brand" onClick={()=>go('/')}>
     <img src="/logo.webp" alt={d.name} width="34" height="34" className="sb-logo"/>
     <span className="sb-text"><span className={`sb-name${lang==='si'?' si':''}`}>{d.nameMain[0]} <em>{d.nameMain[1]}</em></span><span className="sb-sub">{d.motto}</span></span>
    </Link>
   </div>
   <nav className="pane-body">
    {sections.map(s=>(<div className="sec" key={s.title}><div className="sec-title">{s.title}</div>{s.items.map(renderNavItem)}</div>))}
   </nav>
   <div className="pane-foot">
    <button type="button" className="sb-collapse" onClick={toggleCollapsed} title={d.collapse}><span className="chev"><Icons.chevLeft/></span><span className="sb-text">{d.collapse}</span></button>
   </div>
  </aside>
  {/* Mobile drawer — same structure as Website-N-TECH (.drawer) */}
  <div className={`drawer-overlay${drawerOpen?' open':''}`} onClick={()=>setDrawerOpen(false)} aria-hidden="true"/>
  <aside className={`drawer${drawerOpen?' open':''}`} aria-label="Navigation">
   <div className="drawer-head">
    <Link href="/" className="drawer-brand" onClick={()=>go('/')}>
     <img src="/logo.webp" alt={d.name} width="34" height="34" className="drawer-logo"/>
     <span><span className={`drawer-name${lang==='si'?' si':''}`}>{d.nameMain[0]} <em>{d.nameMain[1]}</em></span><span className="drawer-sub">{d.motto}</span></span>
    </Link>
    <button type="button" className="drawer-close" onClick={()=>setDrawerOpen(false)} aria-label="Close menu"><Icons.close/></button>
   </div>
   <div className="drawer-body">
    {sections.map(s=>(<div className="d-section" key={s.title}><div className="d-sec-title">{s.title}</div>{s.items.map(renderDrawerItem)}</div>))}
   </div>
   <div className="drawer-foot">
    <div className="d-lang" role="group" aria-label={d.language}>
     {[{code:'en',short:'EN'},{code:'si',short:'සිංහල'}].map(o=>(<button key={o.code} type="button" className={lang===o.code?'active':''} onClick={()=>setLang(o.code)}>{o.short}</button>))}
    </div>
   </div>
  </aside>
 </>);
}
