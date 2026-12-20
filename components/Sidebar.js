'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {Icons,navSections} from './icons';
import {prefetchVideoLessons} from '../lib/vl-data';
export default function Sidebar({d,lang,setLang,drawerOpen,setDrawerOpen,collapsed,setCollapsed}){
 const pathname=usePathname()||'/'; const active=pathname.length>1?pathname.replace(/\/$/,''):pathname; const setActive=()=>{};
 const sections=navSections(d); const isActive=href=>href==='/'?active==='/':href==='/pass-papers'?(active===href||(active.startsWith(href+'/')&&!active.startsWith('/pass-papers/ol'))):active===href||active.startsWith(href+'/');
 const[user,setUser]=useState(undefined);
 useEffect(()=>{const t=setTimeout(()=>prefetchVideoLessons(6),2500);return()=>clearTimeout(t)},[]);
 useEffect(()=>{let live=true;fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(live)setUser(j&&j.user?j.user:null)}).catch(()=>{if(live)setUser(null)});return()=>{live=false}},[]);
 useEffect(()=>{if(!drawerOpen)return;
  // Lock the background page completely (mobile Safari/Chrome still scroll
  // the page behind a drawer with overflow:hidden alone): fix the body at
  // the current scroll offset, then restore that exact position on close.
  // The drawer body keeps its own scroll (overscroll contained in CSS).
  const y=window.scrollY;const openedAt=window.location.pathname;
  const b=document.body,root=document.documentElement;
  const prev={bo:b.style.overflow,bp:b.style.position,bt:b.style.top,bl:b.style.left,br:b.style.right,bw:b.style.width,ho:root.style.overflow};
  root.classList.add('drawer-locked');
  root.style.overflow='hidden';
  b.style.overflow='hidden';b.style.position='fixed';b.style.top=(-y)+'px';b.style.left='0';b.style.right='0';b.style.width='100%';
  const key=e=>{if(e.key==='Escape')setDrawerOpen(false)};document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('keydown',key);root.classList.remove('drawer-locked');
   root.style.overflow=prev.ho;b.style.overflow=prev.bo;b.style.position=prev.bp;b.style.top=prev.bt;b.style.left=prev.bl;b.style.right=prev.br;b.style.width=prev.bw;
   // Restore position only when closing on the same page; after a nav-item
   // tap the new page should start at its own top, not the old offset.
   if(window.location.pathname===openedAt)window.scrollTo(0,y)};
 },[drawerOpen,setDrawerOpen]);
 const returnTo=()=>encodeURIComponent(window.location.pathname||'/');
 const login=()=>{window.location.href='/api/auth/google/login?return_to='+returnTo()};
 const logout=()=>{window.location.href='/api/auth/logout?return_to='+returnTo()};
 const toggleCollapsed=()=>{const n=!collapsed;setCollapsed(n);try{localStorage.setItem('school-sb',n?'mini':'full')}catch{}};
 const go=href=>{setActive(href);setDrawerOpen(false)};
 const renderNavItem=it=>{const Ico=Icons[it.icon];return(
  <Link key={it.href} href={it.href} prefetch={false} className={`nav-item${isActive(it.href)?' active':''}`} title={it.label} onMouseEnter={()=>it.href==='/video-lessons'&&prefetchVideoLessons(6)} onTouchStart={()=>it.href==='/video-lessons'&&prefetchVideoLessons(6)} onFocus={()=>it.href==='/video-lessons'&&prefetchVideoLessons(6)} onClick={()=>go(it.href)}>
   <span className="ni-ico"><Ico/></span><span className="ni-label">{it.label}</span>{it.badge&&<span className="ni-badge">{it.badge}</span>}
  </Link>)};
 const renderDrawerItem=it=>{const Ico=Icons[it.icon];return(
  <Link key={it.href} href={it.href} prefetch={false} className={`d-item${isActive(it.href)?' active':''}`} onMouseEnter={()=>it.href==='/video-lessons'&&prefetchVideoLessons(6)} onTouchStart={()=>it.href==='/video-lessons'&&prefetchVideoLessons(6)} onFocus={()=>it.href==='/video-lessons'&&prefetchVideoLessons(6)} onClick={()=>go(it.href)}>
   <span className="d-ico"><Ico/></span><span className="d-label">{it.label}</span>{it.badge&&<span className="d-badge">{it.badge}</span>}<span className="d-arrow"><Icons.arrow/></span>
  </Link>)};
 return(<>
  {/* Desktop sidebar — same structure as Website-N-TECH (.sb / pane-head / pane-body / pane-foot) */}
  <aside className="sb" aria-label="Navigation">
   <div className="pane-head">
    <Link href="/" className="sb-brand" onClick={()=>go('/')}>
     <img src="/logo-v2.webp" alt={d.name} width="34" height="34" className="sb-logo"/>
     <span className="sb-text"><span className={`sb-name${lang==='si'?' si':''}`}>{d.nameMain[0]} <em>{d.nameMain[1]}</em></span><span className="sb-sub">{d.motto}</span></span>
    </Link>
   </div>
   <nav className="pane-body">
    {sections.map(s=>(<div className="sec" key={s.title}><div className="sec-title">{s.title}</div>{s.items.map(renderNavItem)}</div>))}
    {user&&user.isAdmin&&<div className="sec"><div className="sec-title">ADMIN ACCESS</div><Link href="/admin" prefetch={false} className={`nav-item${active==='/admin'?' active':''}`} title="Admin" onClick={()=>go('/admin')}><span className="ni-ico"><Icons.shield/></span><span className="ni-label">Admin</span></Link></div>}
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
     <img src="/logo-v2.webp" alt={d.name} width="34" height="34" className="drawer-logo"/>
     <span><span className={`drawer-name${lang==='si'?' si':''}`}>{d.nameMain[0]} <em>{d.nameMain[1]}</em></span><span className="drawer-sub">{d.motto}</span></span>
    </Link>
    <button type="button" className="drawer-close" onClick={()=>setDrawerOpen(false)} aria-label="Close menu"><Icons.close/></button>
   </div>
   <div className="drawer-body">
    {sections.map(s=>(<div className="d-section" key={s.title}><div className="d-sec-title">{s.title}</div>{s.items.map(renderDrawerItem)}</div>))}
    {user&&user.isAdmin&&<div className="d-section"><div className="d-sec-title">ADMIN ACCESS</div><Link href="/admin" prefetch={false} className={`d-item${active==='/admin'?' active':''}`} onClick={()=>go('/admin')}><span className="d-ico"><Icons.shield/></span><span className="d-label">Admin</span><span className="d-arrow"><Icons.arrow/></span></Link></div>}
   </div>
   <div className="drawer-foot">
    {user===undefined
     ?<div className="d-auth-slot" aria-hidden="true"/>
     :user
      ?<div className="d-profile">{user.picture?<img src={user.picture} alt="" width="26" height="26" className="d-avatar" referrerPolicy="no-referrer"/>:<span className="d-avatar d-avatar-fallback">{(user.name||'?').trim().charAt(0).toUpperCase()}</span>}<span className="d-profile-name">{user.name}</span></div>
      :<button type="button" className="d-login" onClick={login}>{lang==='si'?'ඇතුළු වන්න (Login)':'Login'}</button>}
    <div className="d-lang" role="group" aria-label={d.language}>
     {[{code:'en',short:'EN'},{code:'si',short:'සිංහල'}].map(o=>(<button key={o.code} type="button" className={lang===o.code?'active':''} onClick={()=>setLang(o.code)}>{o.short}</button>))}
    </div>
    {user&&<button type="button" className="d-logout" onClick={logout}>{lang==='si'?'ඉවත් වන්න (Logout)':'Logout'}</button>}
   </div>
  </aside>
 </>);
}
