'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';

const newsCards={
en:[
['festival','festival','Janapada Prathibha Arts Festival 2027','11–13 January 2027 · 75 years of excellence'],
['music-evening','rathna','An evening with Rathna Sri Wijesinghe','13 January 2027 · 6.00 p.m.'],
['admissions','admissions','Admissions — new students welcome','Visit the school office during school hours'],
['library','pass-papers','Past papers for study and revision','Grades 6–11 · O/L 2015 to latest'],
['community','feedback','Share your feedback','Students, parents & community']],
si:[
['festival','festival','ජනපද ප්‍රතිභා කලා මංගල්‍යය 2027','2027 ජනවාරි 11–13 · වසර 75ක විශිෂ්ටත්වය'],
['music-evening','rathna','රත්න ශ්‍රී විජේසිංහ සැඳෑව','2027 ජනවාරි 13 · සවස 6.00'],
['admissions','admissions','නව සිසුන් බඳවා ගැනීම','පාසල් වේලාවන් තුළ පාසල් කාර්යාලයට පැමිණෙන්න'],
['library','pass-papers','අධ්‍යයනයට පසුගිය ප්‍රශ්න පත්‍ර','6–11 ශ්‍රේණි · සා.පෙළ 2015 සිට'],
['community','feedback','ඔබේ අදහස් බෙදා ගන්න','සිසුන්, දෙමාපියන් සහ ප්‍රජාව']]};

export function NewsRail({lang,d}){
 const cards=newsCards[lang]||newsCards.en;
 return(<section className="home-rail-section"><div className="rail-head"><h2>{d.news}</h2><Link className="rail-all" href="/news">{lang==='si'?'සියල්ල බලන්න':'View all'} →</Link></div>
 <div className="news-rail" aria-label={d.news}>{cards.map(([img,anchor,title,meta])=>(
  <Link className="news-rail-card" href={`/news#${anchor}`} key={title}>
   <img src={`/images/${img}-tie-${img==='festival'?'v7':'v6'}-480.webp`} srcSet={`/images/${img}-tie-${img==='festival'?'v7':'v6'}-480.webp 480w, /images/${img}-tie-${img==='festival'?'v7':'v6'}-640.webp 640w`} sizes="(max-width:700px) 82vw, 360px" width="640" height="427" loading="lazy" decoding="async" alt=""/>
   <span className="news-rail-body"><strong>{title}</strong><span>{meta}</span></span>
  </Link>))}</div></section>);
}

export function AdsRail({lang}){
 const[ads,setAds]=useState([]);
 const viewRef=useRef(null),trackRef=useRef(null);
 const pauseUntil=useRef(0),interacting=useRef(false),visible=useRef(true),drag=useRef(null),suppressClick=useRef(false);
 useEffect(()=>{let live=true;
  fetch('/api/ads',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(live&&j&&Array.isArray(j.ads))setAds(j.ads)}).catch(()=>{});
  return()=>{live=false}},[]);
 useEffect(()=>{
  const view=viewRef.current,track=trackRef.current;
  if(!view||!track||!ads.length)return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let raf=0,last=performance.now();
  const io='IntersectionObserver' in window?new IntersectionObserver(e=>{visible.current=e[0].isIntersecting},{threshold:.05}):null;
  if(io)io.observe(view);
  const step=now=>{
   const dt=Math.min(50,now-last);last=now;
   if(visible.current&&!document.hidden&&!interacting.current&&now>=pauseUntil.current){
    const half=track.scrollWidth/2;
    if(half>view.clientWidth){
     view.scrollLeft+=dt*0.035;
     if(view.scrollLeft>=half)view.scrollLeft-=half;
    }
   }
   raf=requestAnimationFrame(step);
  };
  raf=requestAnimationFrame(step);
  return()=>{cancelAnimationFrame(raf);if(io)io.disconnect()};
 },[ads.length]);
 if(!ads.length)return null;
 const pause=()=>{interacting.current=true;pauseUntil.current=Infinity};
 const resumeSoon=()=>{interacting.current=false;pauseUntil.current=performance.now()+2600};
 const onPointerDown=e=>{
  pause();
  if(e.pointerType==='mouse'&&viewRef.current)drag.current={x:e.clientX,left:viewRef.current.scrollLeft,moved:false};
 };
 const onPointerMove=e=>{
  const d=drag.current,view=viewRef.current;
  if(!d||!view||e.pointerType!=='mouse')return;
  const dx=e.clientX-d.x;
  if(Math.abs(dx)>6){d.moved=true;suppressClick.current=true}
  if(d.moved)view.scrollLeft=d.left-dx;
 };
 const endPointer=()=>{drag.current=null;resumeSoon();setTimeout(()=>{suppressClick.current=false},80)};
 const onWheel=()=>{pause();clearTimeout(onWheel.t);onWheel.t=setTimeout(resumeSoon,2600)};
 const title=a=>(lang==='si'&&a.titleSi)||a.titleEn||a.titleSi||'';
 const text=a=>(lang==='si'&&a.textSi)||a.textEn||a.textSi||'';
 const half=key=>(<div className="ads-half" key={key} aria-hidden={key==='b'?'true':undefined}>
  {[0,1,2].map(rep=>ads.map(a=>{
   const inner=<>{a.imageUrl?<img src={a.imageUrl} width="640" height="360" loading="lazy" decoding="async" draggable="false" alt=""/>:null}<span className="ad-body"><strong>{title(a)}</strong>{text(a)&&<span>{text(a)}</span>}</span></>;
   const cls='ad-card'+(a.imageUrl?'':' ad-card-text');
   // Same-site announcement links (relative or full URL on either school
   // domain) stay SPA; only truly external links open a new tab.
   const internal=a.linkUrl&&(a.linkUrl.startsWith('/')&&!a.linkUrl.startsWith('//')
     ?a.linkUrl
     :(()=>{try{const u=new URL(a.linkUrl);return /(^|\.)(janapada-school|mo-okkampitiya-janapada-school)\.devofc\.workers\.dev$/.test(u.hostname)?u.pathname+u.search+u.hash:null}catch{return null}})());
   return a.linkUrl
    ?(internal
      ?<Link className={cls} href={internal} key={rep+a.id} tabIndex={key==='b'?-1:undefined} draggable="false">{inner}</Link>
      :<a className={cls} href={a.linkUrl} target="_blank" rel="noopener noreferrer" key={rep+a.id} tabIndex={key==='b'?-1:undefined} draggable="false">{inner}</a>)
    :<article className={cls} key={rep+a.id}>{inner}</article>;
  }))}
 </div>);
 return(<section className="ads-section" aria-label={lang==='si'?'නිවේදන':'Announcements'}>
  <div className="ads-viewport" ref={viewRef}
   onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endPointer} onPointerCancel={endPointer} onPointerLeave={endPointer}
   onTouchStart={pause} onTouchEnd={resumeSoon} onTouchCancel={resumeSoon} onWheel={onWheel}
   onFocus={pause} onBlur={resumeSoon}
   onClickCapture={e=>{if(suppressClick.current){e.preventDefault();e.stopPropagation()}}}>
   <div className="ads-track" ref={trackRef}>{half('a')}{half('b')}</div>
  </div>
 </section>);
}
