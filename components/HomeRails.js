'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';

const newsCards={
en:[
['festival','Janapada Prathibha Arts Festival 2027','11–13 January 2027 · 75 years of excellence'],
['music-evening','An evening with Rathna Sri Wijesinghe','13 January 2027 · 6.00 p.m.'],
['admissions','Admissions — new students welcome','Visit the school office during school hours'],
['library','Past papers for study and revision','Grades 6–11 · O/L 2015 to latest'],
['community','Share your feedback','Students, parents & community']],
si:[
['festival','ජනපද ප්‍රතිභා කලා මංගල්‍යය 2027','2027 ජනවාරි 11–13 · වසර 75ක විශිෂ්ටත්වය'],
['music-evening','රත්න ශ්‍රී විජේසිංහ සැඳෑව','2027 ජනවාරි 13 · සවස 6.00'],
['admissions','නව සිසුන් බඳවා ගැනීම','පාසල් වේලාවන් තුළ පාසල් කාර්යාලයට පැමිණෙන්න'],
['library','අධ්‍යයනයට පසුගිය ප්‍රශ්න පත්‍ර','6–11 ශ්‍රේණි · සා.පෙළ 2015 සිට'],
['community','ඔබේ අදහස් බෙදා ගන්න','සිසුන්, දෙමාපියන් සහ ප්‍රජාව']]};

export function NewsRail({lang,d}){
 const cards=newsCards[lang]||newsCards.en;
 return(<section className="home-rail-section"><div className="rail-head"><h2>{d.news}</h2><Link className="rail-all" href="/news">{lang==='si'?'සියල්ල බලන්න':'View all'} →</Link></div>
 <div className="news-rail" aria-label={d.news}>{cards.map(([img,title,meta])=>(
  <Link className="news-rail-card" href="/news" key={title}>
   <img src={`/images/${img}-tie-v4-640.webp`} width="640" height="427" loading="lazy" decoding="async" alt=""/>
   <span className="news-rail-body"><strong>{title}</strong><span>{meta}</span></span>
  </Link>))}</div></section>);
}

export function AdsRail({lang}){
 const[ads,setAds]=useState([]);
 useEffect(()=>{let live=true;
  fetch('/api/ads',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(live&&j&&Array.isArray(j.ads))setAds(j.ads)}).catch(()=>{});
  return()=>{live=false}},[]);
 if(!ads.length)return null;
 const title=a=>(lang==='si'&&a.titleSi)||a.titleEn||a.titleSi||'';
 const text=a=>(lang==='si'&&a.textSi)||a.textEn||a.textSi||'';
 const half=key=>(<div className="ads-half" key={key} aria-hidden={key==='b'?'true':undefined}>
  {[0,1,2].map(rep=>ads.map(a=>{
   const inner=<>{a.imageUrl?<img src={a.imageUrl} width="640" height="360" loading="lazy" decoding="async" alt=""/>:null}<span className="ad-body"><strong>{title(a)}</strong>{text(a)&&<span>{text(a)}</span>}</span></>;
   const cls='ad-card'+(a.imageUrl?'':' ad-card-text');
   return a.linkUrl
    ?(a.linkUrl.startsWith('/')
      ?<Link className={cls} href={a.linkUrl} key={rep+a.id} tabIndex={key==='b'?-1:undefined}>{inner}</Link>
      :<a className={cls} href={a.linkUrl} target="_blank" rel="noopener noreferrer" key={rep+a.id} tabIndex={key==='b'?-1:undefined}>{inner}</a>)
    :<article className={cls} key={rep+a.id}>{inner}</article>;
  }))}
 </div>);
 return(<section className="ads-section" aria-label={lang==='si'?'නිවේදන':'Announcements'}>
  <div className="ads-viewport"><div className="ads-track">{half('a')}{half('b')}</div></div>
 </section>);
}
