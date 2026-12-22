'use client';
import {useEffect,useRef,useState} from 'react';
import styles from './SupportButton.module.css';
/* Floating support button — same arc/spin/unfold behaviour as the N TECH
   site, school-blue, no shadows. Links given by Nipun 2026-12-22. */
const LINKS=[
 {name:'WhatsApp',label:'WhatsApp',color:'#25d366',href:'https://wa.me/94786696996',cls:'jsf-wa',path:"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"},
 {name:'TikTok',label:'TikTok',color:'#000000',href:'https://www.tiktok.com/@janapadaschool',cls:'jsf-tt',path:"M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1Z"},
 {name:'Facebook',label:'Facebook',color:'#1877f2',href:'https://facebook.com/JanapadaSchool',cls:'jsf-fb',path:"M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.025 1.792-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.26h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z"},
 {name:'Call 078 669 6996',label:'Call',aria:'Call 078 669 6996',color:'#0ea5e9',href:'tel:+94786696996',cls:'jsf-call',path:"M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"},
];
const OPENING={
 en:{WhatsApp:'Opening WhatsApp',TikTok:'Opening TikTok',Facebook:'Opening Facebook',Call:'Calling school'},
 si:{WhatsApp:'WhatsApp open වෙමින්',TikTok:'TikTok open වෙමින්',Facebook:'Facebook open වෙමින්',Call:'පාසලට call කරමින්'},
};
function BrandIcon({link,size=23}){
 if(link.label==='TikTok')return(<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={{overflow:'visible'}}>
  <path d={link.path} fill="#25f4ee" transform="translate(-0.85,0.55)"/>
  <path d={link.path} fill="#fe2c55" transform="translate(0.85,-0.55)"/>
  <path d={link.path} fill="#ffffff"/>
 </svg>);
 return(<svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true"><path d={link.path}/></svg>);
}
export default function SupportButton({lang}){
 const[open,setOpen]=useState(false);
 const[opening,setOpening]=useState(null);
 const[footerCover,setFooterCover]=useState(false);
 const ref=useRef(null); const timers=useRef([]);
 useEffect(()=>()=>{timers.current.forEach(t=>window.clearTimeout(t))},[]);
 /* When the footer reaches the floating button's corner, fade/spin the
    button away so the footer stays readable; scrolling back above the
    footer spins it back in. */
 useEffect(()=>{
  let io=null,mo=null;
  const watch=()=>{
   const footer=document.querySelector('footer.site-footer');
   if(!footer)return false;
   io=new IntersectionObserver(([entry])=>{
    setFooterCover(entry.isIntersecting);
    if(entry.isIntersecting)setOpen(false);
   },{rootMargin:'0px 0px -88px 0px',threshold:0});
   io.observe(footer);
   return true;
  };
  if(!watch()){
   mo=new MutationObserver(()=>{if(watch())mo.disconnect();});
   mo.observe(document.body,{childList:true,subtree:true});
  }
  return()=>{if(io)io.disconnect();if(mo)mo.disconnect();};
 },[]);
 const openLink=(e,link)=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault(); if(opening)return;
  setOpen(false); setOpening(link);
  timers.current.push(window.setTimeout(()=>{
   if(link.href.startsWith('tel:'))window.location.assign(link.href);
   else{const win=window.open(link.href,'_blank','noopener,noreferrer'); if(!win)window.location.assign(link.href);}
   timers.current.push(window.setTimeout(()=>setOpening(null),280));
  },3000));
 };
 useEffect(()=>{
  if(!open)return;
  const onKey=e=>{if(e.key==='Escape')setOpen(false)};
  const onTap=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)};
  let lastY=window.scrollY;
  const onScroll=()=>{if(Math.abs(window.scrollY-lastY)>4)setOpen(false)};
  document.addEventListener('keydown',onKey);
  document.addEventListener('pointerdown',onTap);
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('wheel',onScroll,{passive:true});
  window.addEventListener('touchmove',onScroll,{passive:true});
  return()=>{document.removeEventListener('keydown',onKey);document.removeEventListener('pointerdown',onTap);
   window.removeEventListener('scroll',onScroll);window.removeEventListener('wheel',onScroll);
   window.removeEventListener('touchmove',onScroll);};
 },[open]);
 const si=lang==='si';
 return(<div ref={ref} className={`${styles.jsf}${open?` ${styles['jsf-open']}`:''}${footerCover?` ${styles['jsf-footer-hidden']}`:''}`}>
  {opening&&(<>
   <span className={styles['jsf-opening-backdrop']} aria-hidden="true" onClick={()=>{timers.current.forEach(t=>window.clearTimeout(t));timers.current=[];setOpening(null);}}/>
   <div className={styles['jsf-opening']} role="status" aria-live="polite" style={{'--brand':opening.color}}>
    <span className={styles['jsf-opening-ico']}>
     <BrandIcon link={opening} size={26}/>
     <span className={styles['jsf-opening-ring']} aria-hidden="true"/>
    </span>
    <span className={styles['jsf-opening-text']}>{(si?OPENING.si:OPENING.en)[opening.label]}<span className={styles['jsf-dots']} aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></span>
    <span className={styles['jsf-opening-bar']} aria-hidden="true"><span/></span>
   </div></>)}
  <span className={styles['jsf-backdrop']} aria-hidden="true" onClick={()=>setOpen(false)}/>
  <nav className={styles['jsf-fan']} aria-hidden={!open}>
   {LINKS.map((l,i)=>(<a key={l.name} href={l.href} target={l.href.startsWith('tel:')?undefined:'_blank'} rel="noopener noreferrer"
     className={`${styles['jsf-item']} ${styles[l.cls]}`} style={{'--jsf-i':i}} aria-label={l.aria||l.name} title={l.aria||l.name}
     tabIndex={open?0:-1} onClick={e=>openLink(e,l)} aria-disabled={!!opening}>
     <span className={styles['jsf-label']}>{l.name}</span>
     <BrandIcon link={l} size={24}/>
    </a>))}
  </nav>
  <button type="button" className={styles['jsf-main']} aria-label={open?(si?'වසන්න':'Close contact links'):(si?'පාසල අමතන්න':'Contact the school')}
   aria-expanded={open} aria-hidden={footerCover||undefined} tabIndex={footerCover?-1:undefined} onClick={()=>setOpen(v=>!v)}>
   <span className={styles['jsf-dot']} aria-hidden="true"/>
   <svg className={styles['jsf-ico-support']} viewBox="0 0 48 48" width="32" height="32" fill="none" aria-hidden="true">
    <path d="M9 31v-6.5C9 16.6 15.7 9.5 24 9.5S39 16.6 39 24.5V31" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round"/>
    <path d="M13.5 24.5c.8-6.2 5.2-10.5 10.5-10.5s9.7 4.3 10.5 10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".45"/>
    <rect x="6" y="27" width="9" height="13" rx="4.5" fill="currentColor"/>
    <rect x="33" y="27" width="9" height="13" rx="4.5" fill="currentColor"/>
    <rect x="9" y="30.5" width="3" height="6" rx="1.5" fill="#1d6fe8" opacity=".85"/>
    <rect x="36" y="30.5" width="3" height="6" rx="1.5" fill="#1d6fe8" opacity=".85"/>
    <path d="M37.5 40c0 3.2-3.4 5-8 5h-2.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round"/>
    <circle cx="23.5" cy="45" r="2.6" fill="currentColor"/>
   </svg>
   <svg className={styles['jsf-ico-x']} viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18"/>
   </svg>
  </button>
 </div>);
}
