'use client';
import {useEffect,useRef,useState} from 'react';
/* Floating support button — same arc/spin/unfold behaviour as the N TECH
   site, school-blue, no shadows. Links given by Nipun 2026-12-22. */
const LINKS=[
 {name:'WhatsApp',label:'WhatsApp',color:'#1eb85a',href:'https://wa.me/94786696996',cls:'jsf-wa',path:"M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"},
 {name:'TikTok @janapadaschool',label:'TikTok',color:'#111118',href:'https://www.tiktok.com/@janapadaschool',cls:'jsf-tt',path:"M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1Z"},
 {name:'Facebook',label:'Facebook',color:'#1668d8',href:'https://facebook.com/JanapadaSchool',cls:'jsf-fb',path:"M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.025 1.792-4.697 4.533-4.697 1.313 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.26h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z"},
 {name:'Call 078 669 6996',label:'Call',color:'#2563eb',href:'tel:+94786696996',cls:'jsf-call',path:"M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"},
];
const OPENING={
 en:{WhatsApp:'Opening WhatsApp',TikTok:'Opening TikTok',Facebook:'Opening Facebook',Call:'Calling school'},
 si:{WhatsApp:'WhatsApp open වෙමින්',TikTok:'TikTok open වෙමින්',Facebook:'Facebook open වෙමින්',Call:'පාසලට call කරමින්'},
};
export default function SupportFloat({lang}){
 const[open,setOpen]=useState(false);
 const[opening,setOpening]=useState(null);
 const ref=useRef(null); const timers=useRef([]);
 useEffect(()=>()=>{timers.current.forEach(t=>window.clearTimeout(t))},[]);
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
 return(<div ref={ref} className={`jsf${open?' jsf-open':''}`}>
  <style>{CSS}</style>
  {open&&<span className="jsf-scrim" aria-hidden="true"/>}
  {opening&&(<>
   <span className="jsf-opening-backdrop" aria-hidden="true" onClick={()=>{timers.current.forEach(t=>window.clearTimeout(t));timers.current=[];setOpening(null);}}/>
   <div className="jsf-opening" role="status" aria-live="polite" style={{'--jsf-brand':opening.color}}>
    <span className="jsf-opening-ico">
     <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d={opening.path}/></svg>
     <span className="jsf-opening-ring" aria-hidden="true"/>
    </span>
    <span className="jsf-opening-text">{(si?OPENING.si:OPENING.en)[opening.label]}<span className="jsf-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></span>
    <span className="jsf-opening-bar" aria-hidden="true"><span/></span>
   </div></>)}
  <nav className="jsf-fan" aria-hidden={!open}>
   {LINKS.map((l,i)=>(<a key={l.name} href={l.href} target={l.href.startsWith('tel:')?undefined:'_blank'} rel="noopener noreferrer"
     className={`jsf-item ${l.cls}`} style={{'--jsf-i':i}} aria-label={l.name} title={l.name}
     tabIndex={open?0:-1} onClick={e=>openLink(e,l)} aria-disabled={!!opening}>
     <span className="jsf-label">{l.label==='Call'?(si?'අමතන්න':'Call 078 669 6996'):l.name}</span>
     <svg viewBox="0 0 24 24" width="23" height="23" fill="currentColor" aria-hidden="true"><path d={l.path}/></svg>
    </a>))}
  </nav>
  <button type="button" className="jsf-main" aria-label={open?(si?'වසන්න':'Close contact links'):(si?'පාසල අමතන්න':'Contact the school')}
   aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
   <span className="jsf-dot" aria-hidden="true"/>
   <svg className="jsf-ico-support" viewBox="0 0 48 48" width="32" height="32" fill="none" aria-hidden="true">
    <path d="M9 31v-6.5C9 16.6 15.7 9.5 24 9.5S39 16.6 39 24.5V31" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round"/>
    <path d="M13.5 24.5c.8-6.2 5.2-10.5 10.5-10.5s9.7 4.3 10.5 10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".45"/>
    <rect x="6" y="27" width="9" height="13" rx="4.5" fill="currentColor"/>
    <rect x="33" y="27" width="9" height="13" rx="4.5" fill="currentColor"/>
    <rect x="9" y="30.5" width="3" height="6" rx="1.5" fill="#1d6fe8" opacity=".85"/>
    <rect x="36" y="30.5" width="3" height="6" rx="1.5" fill="#1d6fe8" opacity=".85"/>
    <path d="M37.5 40c0 3.2-3.4 5-8 5h-2.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round"/>
    <circle cx="23.5" cy="45" r="2.6" fill="currentColor"/>
   </svg>
   <svg className="jsf-ico-x" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18"/>
   </svg>
  </button>
 </div>);
}
const CSS=`
.jsf{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:1200;width:58px;height:58px;aspect-ratio:1/1;flex:none;overflow:visible;touch-action:manipulation}
.jjsf-scrim{position:fixed;inset:0;background:rgba(4,10,28,.30);pointer-events:none;animation:jsf-fade .2s ease both}
.jjsf-main{position:relative;z-index:2;display:grid;place-items:center;width:58px;height:58px;min-width:58px;min-height:58px;max-width:58px;max-height:58px;aspect-ratio:1/1;flex:none;box-sizing:border-box;overflow:visible;padding:0;margin:0;border-radius:50%!important;cursor:pointer;color:#fff;-webkit-tap-highlight-color:transparent;
  border:1.5px solid rgba(255,255,255,.55);
  background:radial-gradient(120% 120% at 28% 18%,rgba(255,255,255,.38) 0%,rgba(255,255,255,0) 46%),linear-gradient(135deg,#38bdf8,#2563eb);
  box-shadow:none;
  transition:transform .18s cubic-bezier(.34,1.56,.64,1)}
.jjsf-main::before{content:"";position:absolute;inset:-1.5px;border-radius:50%;border:1.5px solid rgba(76,195,255,.75);opacity:0;transform:scale(1);pointer-events:none;animation:jsf-pulse 2.6s ease-out infinite}
.jjsf-open .jjsf-main::before{animation:none;opacity:0}
.jjsf-main::after{content:"";position:absolute;inset:3px;border-radius:50%;border:1px solid rgba(255,255,255,.28);pointer-events:none}
.jjsf-main:hover{transform:scale(1.05)}
.jjsf-main:active{transform:scale(.92);transition-duration:.08s}
.jjsf-dot{position:absolute;top:0;right:0;width:13px;height:13px;aspect-ratio:1/1;box-sizing:border-box;border-radius:50%;background:#22c55e;border:2.5px solid #fff;box-shadow:none;z-index:3;transition:opacity .18s ease,transform .25s cubic-bezier(.34,1.56,.64,1)}
.jjsf-open .jjsf-dot{opacity:0;transform:scale(.4)}
.jjsf-main svg{grid-area:1/1;transition:opacity .2s ease,transform .32s cubic-bezier(.34,1.56,.64,1)}
.jjsf-ico-x{opacity:0;transform:rotate(-120deg) scale(.5)}
.jjsf-open .jjsf-ico-support{opacity:0;transform:rotate(120deg) scale(.5)}
.jjsf-open .jjsf-ico-x{opacity:1;transform:none}
.jjsf-fan{position:absolute;right:3px;bottom:3px;z-index:1;width:52px;height:52px;pointer-events:none}
.jjsf-item{position:absolute;right:0;bottom:0;display:grid;place-items:center;width:52px;height:52px;border-radius:50%;color:#fff;text-decoration:none;opacity:0;
  border:1.5px solid rgba(255,255,255,.5);
  box-shadow:none;
  transform:translate(0,0) scale(.3) rotate(-150deg);
  transition:transform .52s cubic-bezier(.34,1.45,.64,1),opacity .25s ease;
  transition-delay:calc(.26s + (3 - var(--jjsf-i,0)) * 35ms);
  will-change:transform,opacity;-webkit-tap-highlight-color:transparent}
.jjsf-item:active{filter:brightness(1.12)}
.jjsf-item svg{transform:rotate(-260deg) scale(.45);transition:transform .58s cubic-bezier(.34,1.45,.64,1);transition-delay:calc(.26s + (3 - var(--jjsf-i,0)) * 35ms);will-change:transform}
.jjsf-open .jjsf-item{transition-delay:calc(var(--jjsf-i,0) * 45ms)}
.jjsf-open .jjsf-item svg{transition-delay:calc(var(--jjsf-i,0) * 45ms)}
.jjsf-open .jjsf-item svg{transform:rotate(0deg) scale(1)}
.jjsf-label{position:absolute;right:60px;top:50%;transform:translate(10px,-50%) scaleX(.3);white-space:nowrap;padding:5px 10px;border-radius:999px;
  background:#0d1834;color:#ffffff;border:1px solid rgba(120,190,255,.35);box-shadow:none;text-shadow:none;filter:none;
  font-size:11.5px;font-weight:700;letter-spacing:.01em;opacity:0;pointer-events:none;
  clip-path:inset(0 0 0 100%);transform-origin:right center;will-change:transform,opacity,clip-path;
  transition:opacity .16s ease,transform .2s cubic-bezier(.55,0,.85,.36),clip-path .2s cubic-bezier(.55,0,.85,.36);
  transition-delay:calc((3 - var(--jjsf-i,0)) * 25ms)}
.jjsf-open .jjsf-fan{pointer-events:auto}
.jjsf-open .jjsf-item{opacity:1}
/* Labels unfold only AFTER icons land: delay = icon travel (.58s) + stagger. */
.jjsf-open .jjsf-label{opacity:1;clip-path:inset(0 0 0 0);transform:translate(0,-50%) scaleX(1);
  transition:opacity .24s ease,transform .44s cubic-bezier(.22,1.36,.36,1),clip-path .44s cubic-bezier(.22,1,.36,1);
  transition-delay:calc(.56s + var(--jjsf-i,0) * 80ms)}
html[data-theme=light] .jjsf-main{border-color:rgba(29,111,232,.65);box-shadow:none;}
html[data-theme=light] .jjsf-main::before{border-color:rgba(29,111,232,.55)}
html[data-theme=light] .jjsf-dot{border-color:#eaf2fd}
html[data-theme=light] .jjsf-label{background:#ffffff;color:#0b1730;border-color:rgba(31,90,180,.28);box-shadow:none;text-shadow:none;filter:none}
html[data-theme=dark] .jjsf-label{box-shadow:none;text-shadow:none;filter:none}
.jjsf-wa{z-index:4}.jjsf-yt{z-index:3}.jjsf-tt{z-index:2}.jjsf-fb{z-index:1}
/* True quarter-circle arc: 4 icons on one radius (148px), 30° apart,
   from straight-up (WhatsApp) to straight-left (Facebook). */
.jjsf-open .jjsf-wa{transform:translate(0,-148px) scale(1) rotate(0)}
.jjsf-open .jjsf-yt{transform:translate(-74px,-128px) scale(1) rotate(0)}
.jjsf-open .jjsf-tt{transform:translate(-128px,-74px) scale(1) rotate(0)}
.jjsf-open .jjsf-fb{transform:translate(-148px,0) scale(1) rotate(0)}
/* Labels sit on the outer side of the arc so none covers another icon. */
.jjsf-wa .jjsf-label{right:-6px;top:auto;bottom:60px;transform:translate(0,8px) scaleX(.3);transform-origin:right bottom}
.jjsf-yt .jjsf-label{right:42px;top:auto;bottom:42px;transform:translate(8px,8px) scaleX(.3);transform-origin:right bottom}
.jjsf-open .jjsf-wa .jjsf-label,.jjsf-open .jjsf-yt .jjsf-label{transform:translate(0,0) scaleX(1)}
.jjsf-wa{background:radial-gradient(120% 120% at 28% 18%,rgba(255,255,255,.32),rgba(255,255,255,0) 48%),#1eb85a}
.jjsf-yt{background:radial-gradient(120% 120% at 28% 18%,rgba(255,255,255,.32),rgba(255,255,255,0) 48%),#f00000}
.jjsf-tt{background:radial-gradient(120% 120% at 28% 18%,rgba(255,255,255,.22),rgba(255,255,255,0) 48%),#0a0a0f}
.jjsf-fb{background:radial-gradient(120% 120% at 28% 18%,rgba(255,255,255,.32),rgba(255,255,255,0) 48%),#1668d8}
@keyframes jsf-fade{from{opacity:0}to{opacity:1}}
@keyframes jsf-pulse{0%{opacity:.65;transform:scale(1)}55%{opacity:0;transform:scale(1.32)}100%{opacity:0;transform:scale(1.32)}}
@media (max-width:560px){
  .jsf{right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px))}
  /* Same quarter arc, radius 136px so labels stay on small screens. */
  .jjsf-open .jjsf-wa{transform:translate(0,-136px) scale(1) rotate(0)}
  .jjsf-open .jjsf-yt{transform:translate(-68px,-118px) scale(1) rotate(0)}
  .jjsf-open .jjsf-tt{transform:translate(-118px,-68px) scale(1) rotate(0)}
  .jjsf-open .jjsf-fb{transform:translate(-136px,0) scale(1) rotate(0)}
}
/* Branded opening loader */
.jjsf-opening-backdrop{position:fixed;inset:0;z-index:1290;background:radial-gradient(120% 90% at 50% 46%,rgba(4,12,34,.18) 0%,rgba(4,12,34,.38) 100%);animation:jsf-fade .28s ease both;will-change:opacity}
html[data-theme=light] .jjsf-opening-backdrop{background:radial-gradient(120% 90% at 50% 46%,rgba(18,48,105,.10) 0%,rgba(18,48,105,.26) 100%)}
.jjsf-opening{position:fixed;left:50%;top:50%;z-index:1300;transform:translate(-50%,-50%);
  display:flex;align-items:center;gap:12px;max-width:calc(100vw - 32px);padding:14px 20px 17px 14px;border-radius:20px;overflow:hidden;
  background:linear-gradient(135deg,rgba(13,32,72,.97),rgba(8,16,40,.97));color:#fff;border:1px solid color-mix(in srgb,var(--jjsf-brand) 65%,white);
  box-shadow:none;
  animation:jsf-opening-in .34s cubic-bezier(.22,1.36,.36,1) both}
.jjsf-opening::before{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.13) 50%,transparent 65%);transform:translateX(-110%);animation:jsf-shine 3s ease-in-out both;pointer-events:none}
html[data-theme=light] .jjsf-opening{background:linear-gradient(135deg,rgba(255,255,255,.98),rgba(232,244,255,.98));color:#0b1730}
.jjsf-opening-ico{position:relative;flex:none;display:grid;place-items:center;width:48px;height:48px;border-radius:50%;color:#fff;background:var(--jjsf-brand);border:1px solid rgba(255,255,255,.35);box-sizing:border-box
  box-shadow:none;animation:jsf-opening-pop .5s cubic-bezier(.34,1.56,.64,1) both}
.jjsf-opening-ring{position:absolute;inset:-4px;border-radius:50%;border:2.5px solid transparent;border-top-color:var(--jjsf-brand);border-right-color:color-mix(in srgb,var(--jjsf-brand) 55%,transparent);
  animation:jsf-spin .72s linear infinite}
.jjsf-opening-text{font-size:14.5px;font-weight:800;letter-spacing:.01em;white-space:nowrap}
.jjsf-dots i{font-style:normal;animation:jsf-dot 1s ease-in-out infinite}
.jjsf-dots i:nth-child(2){animation-delay:.16s}.jjsf-dots i:nth-child(3){animation-delay:.32s}
.jjsf-opening-bar{position:absolute;left:0;right:0;bottom:0;height:3.5px;background:color-mix(in srgb,var(--jjsf-brand) 18%,transparent)}
.jjsf-opening-bar span{display:block;height:100%;width:100%;background:linear-gradient(90deg,#2563eb,var(--jjsf-brand));transform-origin:left;animation:jsf-bar 3s linear both;will-change:transform}
@keyframes jsf-opening-in{from{opacity:0;transform:translate(-50%,calc(-50% + 16px)) scale(.94)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
@keyframes jsf-opening-pop{from{transform:scale(.55) rotate(-24deg)}to{transform:scale(1) rotate(0)}}
@keyframes jsf-spin{to{transform:rotate(360deg)}}
@keyframes jsf-dot{0%,100%{opacity:.2}45%{opacity:1}}
@keyframes jsf-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes jsf-shine{0%{transform:translateX(-110%)}55%,100%{transform:translateX(110%)}}
@media (prefers-reduced-motion:reduce){
  .jjsf-item,.jjsf-item svg,.jjsf-main,.jjsf-main svg,.jjsf-label,.jjsf-dot{transition:none}
  .jjsf-scrim,.jjsf-main::before,.jjsf-opening-backdrop,.jjsf-opening,.jjsf-opening::before,.jjsf-opening-ico,.jjsf-dots i{animation:none}
  .jjsf-opening-ring{animation-duration:1.6s}
}
`;
