'use client';
import {useEffect} from 'react';
import {useLang} from './Shell';
import Link from 'next/link';
import {Icons} from './icons';
import {aboutContent,academicsContent,legalContent,newsContent,pagesContent} from '../lib/content';
import FeedbackSection from './Feedback';
import {AdsRail,NewsRail} from './HomeRails';
const imgs=['hero','classroom','sports','library'];
const ver=n=>'v8';
const src=n=>`/images/${n}-tie-${ver(n)}.webp`;
const srcSet=n=>`/images/${n}-tie-${ver(n)}-480.webp 480w, /images/${n}-tie-${ver(n)}-640.webp 640w, /images/${n}-tie-${ver(n)}-800.webp 800w, /images/${n}-tie-${ver(n)}.webp 1200w`;
function Img({n,className='',sizes='(max-width:700px) 100vw, 50vw',eager=false}){return <img className={className} src={src(n)} srcSet={srcSet(n)} sizes={sizes} width="1200" height="800" loading={eager?'eager':'lazy'} decoding="async" fetchPriority={eager?'low':'auto'} alt=""/>}
function Banner({img,title,sub}){return(<div className="page-banner"><Img n={img} className="banner-img" sizes="100vw" eager/><div className="banner-shade"/><div className="banner-in"><h1>{title}</h1>{sub&&<p>{sub}</p>}</div></div>)}
const newsIcons=['calendar','cap','trophy'];
function NewsCards({d,withImg=false}){return <div className="grid">{d.newsItems.map(([a,b],i)=>{const I=Icons[newsIcons[i]];return <article className="card news-card" key={a}>{withImg&&<Img n={imgs[i%4]} sizes="(max-width:700px) 100vw, 33vw"/>}<div className="card-body"><span className="icon-badge"><I/></span><h3>{a}</h3><p className="card-meta">{b}</p><p>{d.newsDetail[i]}</p></div></article>})}</div>}
export function HomePage(){const{d,lang}=useLang();const stats=[[Icons.award,d.years,d.yearsDetail],[Icons.sun,d.students,d.studentsText],[Icons.shield,d.values,d.valuesText]];return(<>
 <div className="hero"><Img n="hero" className="hero-img" sizes="100vw" eager/><div className="hero-shade"/><div className="hero-in"><img className="hero-logo" src="/logo-v2.webp" width="92" height="92" alt=""/><p className="eyebrow"><span>{d.motto}</span></p><h1 className="hero-title" aria-label={d.name}><span className="hero-title-top">{d.nameTop}</span><span className="hero-title-main">{d.nameMain[0]} <em>{d.nameMain[1]}</em></span></h1><div className="hero-rule" aria-hidden="true"><span/></div><h2>{d.hero}</h2><p className="hero-sub">{d.sub}</p><Link className="btn" href="/about">{d.explore}</Link></div></div>
 <section className="welcome-section home-welcome"><h2>{d.welcome}</h2><p className="lead">{d.welcomeText}</p>
 <div className="home-stats">{stats.map(([I,a,b])=><div className="card home-stat" key={a}><span className="icon-badge"><I/></span><strong>{a}</strong><span>{b}</span></div>)}</div></section>
 <section className="band home-vm"><div className="grid vm-grid"><article className="card vm-card vm-vision"><span className="icon-badge large"><Icons.sun/></span><h3>{lang==='si'?'අපගේ දැක්ම':'Our Vision'}</h3><p className="vm-quote">{lang==='si'?'“21 වන සියවසට සුපිරි පාසලක්”':'“An excellent school for the 21st century.”'}</p></article><article className="card vm-card vm-mission"><span className="icon-badge large"><Icons.target/></span><h3>{lang==='si'?'අපගේ මෙහෙවර':'Our Mission'}</h3><p>{lang==='si'?'“ජාතික අරමුණු හා පොදු නිපුණතා සාක්ෂාත් කළ, 21 වන සියවසේ අභියෝගාත්මක වැඩ ලෝකය නිර්මාණශීලීව ජයගත හැකි සමබර දරුවෙකු සකස් කිරීම අපගේ මෙහෙවරයි.”':'“Our mission is to prepare a balanced child who has achieved national goals and common competencies, and who can creatively succeed in the challenging world of work in the 21st century.”'}</p></article></div></section>
 <HomeSummary lang={lang}/>
 <AdsRail lang={lang}/>
 <NewsRail lang={lang} d={d}/>
 <HomeDiscover lang={lang}/>
 <FeedbackSection/>
</>)}
function HomeSummary({lang}){const si=lang==='si';
 const facts=si?[
  ['calendar','1952.01.10','ආරම්භය','/history'],
  ['cap','1–11 ශ්‍රේණි','සිංහල මාධ්‍යය · මිශ්‍ර පාසල','/academics'],
  ['users','අපගේ කාර්ය මණ්ඩලය','විදුහල්පතිතුමිය · ගුරු මණ්ඩලය · අනධ්‍යයන','/staff'],
  ['pin','ඔක්කම්පිටිය, බුත්තල','මොණරාගල · ඌව පළාත','/contact']]
 :[
  ['calendar','1952.01.10','Founded','/history'],
  ['cap','Grades 1–11','Sinhala medium · Mixed school','/academics'],
  ['users','Our Staff','Principal · Teachers · Support staff','/staff'],
  ['pin','Okkampitiya, Buttala','Monaragala · Uva Province','/contact']];
 const links=si?[
  ['book','ඉතිහාසය','ආරම්භය සහ විදුහල්පතිවරුන්','/history'],
  ['users','කමිටු 2026','නායකත්වය සහ වගකීම්','/committees'],
  ['users','ගුරු මණ්ඩලය','විදුහල්පතිතුමිය සහ ගුරුවරුන්','/staff'],
  ['cap','අධ්‍යාපනය','ශ්‍රේණි සහ විෂයන්','/academics'],
  ['news','Pass Papers','6–11 ශ්‍රේණි · සා.පෙළ','/pass-papers'],
  ['play','Video Lessons','6–12 ශ්‍රේණි පාඩම්','/video-lessons'],
  ['award','සිසුන් බඳවා ගැනීම','නව සිසුන් සඳහා','/admissions'],
  ['mail','අප අමතන්න','ලිපිනය සහ ඊමේල්','/contact']]
 :[
  ['book','History','Founding and principals','/history'],
  ['users','Committees 2026','Leadership and responsibilities','/committees'],
  ['users','Staff','Principal and teachers','/staff'],
  ['cap','Academics','Grades and subjects','/academics'],
  ['news','Pass Papers','Grades 6–11 · O/L','/pass-papers'],
  ['play','Video Lessons','Lessons for Grades 6–12','/video-lessons'],
  ['award','Admissions','For new students','/admissions'],
  ['mail','Contact us','Address and email','/contact']];
 return(<section className="home-summary">
  <div className="home-summary-head"><p>{si?'ප්‍රධාන විස්තර':'Main details'}</p><h2>{si?'පාසල එක බැල්මෙන්':'School at a Glance'}</h2>
  <span>{si?'1952 සිට ඔක්කම්පිටියේ දරුවන්ට දැනුම, විනය සහ සේවය මුල් කරගත් අධ්‍යාපනයක් ලබා දෙන පාසලකි.':'Since 1952, a school in Okkampitiya educating children through knowledge, discipline and service.'}</span></div>
  <div className="home-summary-facts">{facts.map(([icon,a,b,href])=>{const I=Icons[icon];return <Link className="home-summary-fact" href={href} key={b}><span className="home-summary-ico"><I/></span><span><strong>{a}</strong><small>{b}</small></span><Icons.arrow/></Link>})}</div>
  <div className="home-quick-head"><h3>{si?'වැදගත් පිටු':'Important pages'}</h3><Link href="/about">{si?'පාසල ගැන තව':'More about the school'} →</Link></div>
  <nav className="home-quick" aria-label={si?'වැදගත් පිටු':'Important pages'}>{links.map(([icon,t,x,href])=>{const I=Icons[icon];return <Link className="home-quick-card" href={href} key={href}><span className="home-quick-ico"><I/></span><span><strong>{t}</strong><small>{x}</small></span><Icons.arrow/></Link>})}</nav>
 </section>)}

function HomeDiscover({lang}){const si=lang==='si';
 const cards=si?[
  ['classroom','අධ්‍යාපනය','1–11 ශ්‍රේණි · සිංහල මාධ්‍යය','/academics'],
  ['library','Pass Papers','6–11 ශ්‍රේණි · සා.පෙළ 2015 සිට','/pass-papers'],
  ['admissions','සිසුන් බඳවා ගැනීම','නව සිසුන් සාදරයෙන් පිළිගනිමු','/admissions'],
  ['sports','ක්‍රීඩා සහ කලාව','විනය, කණ්ඩායම් වැඩ සහ විශ්වාසය','/gallery']]
 :[
  ['classroom','Academics','Grades 1–11 · Sinhala medium','/academics'],
  ['library','Pass Papers','Grades 6–11 · O/L 2015 to latest','/pass-papers'],
  ['admissions','Admissions','New students warmly welcome','/admissions'],
  ['sports','Sports & Arts','Discipline, teamwork and confidence','/gallery']];
 return(<>
 <section className="home-discover"><div className="rail-head"><h2>{si?'ජනපදය සොයා බලන්න':'Discover Janapada'}</h2><Link className="rail-all" href="/about">{si?'අප ගැන':'About us'} →</Link></div>
  <div className="home-discover-grid">{cards.map(([img,t,x,href])=>(
   <Link className="home-discover-card" href={href} key={href+t}><Img n={img} sizes="(max-width:700px) 50vw, 25vw"/><span><strong>{t}</strong><small>{x}</small></span></Link>))}
  </div>
  <div className="home-visit"><div><h3>{si?'අපගේ පාසල් පවුලට එකතු වන්න':'Join our school family'}</h3><p>{si?'ඔක්කම්පිටිය, බුත්තල · පාසල් වේලාවන් තුළ කාර්යාලයට පැමිණෙන්න.':'Okkampitiya, Buttala · Visit the school office during school hours.'}</p></div><Link className="btn btn-blue" href="/contact">{si?'අප අමතන්න':'Contact us'}</Link></div>
 </section>
 </>)}
export function AboutPage(){const{d,lang}=useLang();const a=aboutContent[lang]||aboutContent.en;const vIcons=[Icons.book,Icons.shield,Icons.sun];return(<><Banner img="classroom" title={d.about} sub={d.motto}/>
<section className="about-intro"><div className="split"><div><p className="about-kicker">{a.kicker}</p><h2>{a.title}</h2><p className="lead">{a.intro}</p><p>{a.intro2}</p></div><div className="about-photo"><Img n="hero" className="round-img"/><span className="about-badge">1952</span></div></div>
<div className="grid about-stats">{a.stats.map(([n,l])=><div className="card stat" key={l}><strong>{n}</strong><span>{l}</span></div>)}</div></section>
<section className="band"><div className="grid vm-grid"><article className="card vm-card vm-vision"><span className="icon-badge large"><Icons.sun/></span><h3>{a.visionTitle}</h3><p className="vm-quote">{a.vision}</p></article><article className="card vm-card vm-mission"><span className="icon-badge large"><Icons.target/></span><h3>{a.missionTitle}</h3><p>{a.mission}</p></article></div></section>
<section><h2>{a.timelineTitle}</h2><div className="timeline">{a.timeline.map(([y,t,x])=><article className="tl-item" key={y}><span className="tl-year">{y}</span><div className="card tl-card"><h3>{t}</h3><p>{x}</p></div></article>)}</div></section>
<section className="band"><div className="split"><div><h2>{a.profileTitle}</h2><dl className="profile-list">{a.profile.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div><Img n="library" className="round-img"/></div></section>
<section><h2>{a.valuesTitle}</h2><div className="grid">{a.values.map(([t,x],i)=>{const I=vIcons[i];return <article className="card" key={t}><span className="icon-badge large"><I/></span><h3>{t}</h3><p>{x}</p></article>})}</div></section>
</>)}
export function NewsPage(){const{d,lang}=useLang();const n=newsContent[lang]||newsContent.en;
 useEffect(()=>{const go=()=>{const id=decodeURIComponent((window.location.hash||'').slice(1));if(!id)return;const el=document.getElementById(id);if(el)el.scrollIntoView({behavior:'auto',block:'start'})};
  const t1=setTimeout(go,60),t2=setTimeout(go,350);window.addEventListener('hashchange',go);
  return()=>{clearTimeout(t1);clearTimeout(t2);window.removeEventListener('hashchange',go)}},[]);
 return(<><Banner img="hero" title={d.news} sub={d.motto}/>
<section className="about-intro news-intro"><div className="split"><div><p className="about-kicker">{n.kicker}</p><h2>{n.title}</h2><p className="lead">{n.intro}</p><p>{n.intro2}</p></div><div className="about-photo"><Img n="hero" className="round-img"/></div></div>
<div className="grid about-stats news-stats">{n.stats.map(([a,b])=><div className="card stat" key={b}><strong>{a}</strong><span>{b}</span></div>)}</div></section>
<section className="band news-anchor" id="festival"><article className="news-feature"><div className="news-feature-img"><Img n="festival" sizes="(max-width:800px) 100vw, 50vw"/><span className="news-date-badge">11–13 · 01 · 2027</span></div><div className="news-feature-body"><p className="news-tag">{n.featuredTag}</p><h2>{n.featuredTitle}</h2><p className="card-meta">{n.featuredDate}</p><p>{n.featuredText}</p><ul className="news-points">{n.featuredPoints.map(x=><li key={x}><Icons.check/>{x}</li>)}</ul><Link className="btn btn-blue" href="/about">{n.featuredBtn}</Link></div></article></section>
<section className="news-anchor" id="rathna"><article className="news-feature news-feature-rev"><div className="news-feature-body"><p className="news-tag">{n.rathnaTag}</p><h2>{n.rathnaTitle}</h2><p className="card-meta">{n.rathnaDate}</p><p>{n.rathnaText}</p><Link className="btn btn-blue" href="/about">{n.rathnaBtn}</Link></div><div className="news-feature-img"><Img n="music-evening" sizes="(max-width:800px) 100vw, 50vw"/><span className="news-date-badge">13 · 01 · 2027 · 6.00</span></div></article>
<h2 className="news-h2">{n.daysTitle}</h2><div className="grid news-days">{n.days.map(([date,t,x])=><article className="card news-day" key={date}><span className="news-day-date">{date}</span><h3>{t}</h3><p>{x}</p></article>)}</div></section>
<section className="band"><h2>{n.updatesTitle}</h2><div className="grid news-updates">{n.updates.map(([icon,t,meta,x,href,btn],i)=>{const I=Icons[icon]||Icons.news;const uimg=['library','community','admissions','classroom'][i];return <article className="card news-update news-anchor" id={['pass-papers','feedback','admissions','learning'][i]} key={t}><Img n={uimg} className="news-update-img" sizes="(max-width:800px) 100vw, 50vw"/><div className="news-update-body"><span className="icon-badge"><I/></span><h3>{t}</h3><p className="card-meta">{meta}</p><p>{x}</p><Link className="news-link" href={href}>{btn} →</Link></div></article>})}</div>
</section>
<section className="news-cta"><img className="news-cta-logo" src="/logo-v2.webp" width="72" height="72" loading="lazy" decoding="async" alt=""/><h2>{n.ctaTitle}</h2><p className="lead">{n.ctaText}</p><div className="news-cta-btns"><Link className="btn btn-blue" href="/contact">{n.ctaBtn}</Link><Link className="btn news-cta-alt" href="/feedback">{n.ctaBtn2}</Link></div></section>
</>)}
export function AcademicsPage(){const{d,lang}=useLang();const a=academicsContent[lang]||academicsContent.en;const sIcons=[Icons.book,Icons.globe,Icons.cap,Icons.trophy];return(<><Banner img="library" title={d.academics} sub={d.motto}/>
<section className="about-intro"><div className="split"><div><p className="about-kicker">{a.kicker}</p><h2>{a.title}</h2><p className="lead">{a.intro}</p><p>{a.intro2}</p></div><div className="about-photo"><Img n="classroom" className="round-img"/><span className="about-badge">1–11</span></div></div>
<div className="grid about-stats">{a.stats.map(([n,l])=><div className="card stat" key={l}><strong>{n}</strong><span>{l}</span></div>)}</div></section>
<section className="band"><h2>{a.sectionsTitle}</h2><div className="grid vm-grid">{a.sections.map(([t,g,x])=><article className="card vm-card" key={t}><span className="icon-badge large"><Icons.cap/></span><h3>{t}</h3><p className="card-meta">{g}</p><p>{x}</p></article>)}</div></section>
<section><h2>{a.subjectsTitle}</h2><div className="grid">{a.subjectGroups.map(([g,list],i)=>{const I=sIcons[i];return <article className="card" key={g}><span className="icon-badge large"><I/></span><h3>{g}</h3><div className="chip-row">{list.map(x=><span className="chip" key={x}>{x}</span>)}</div></article>})}</div></section>
<section className="band"><div className="split"><div><h2>{a.olTitle}</h2><p className="lead">{a.olText}</p><Link className="btn btn-blue" href="/pass-papers/ol">{a.olBtn}</Link></div><Img n="library" className="round-img"/></div></section>
<section><h2>{a.supportTitle}</h2><div className="grid">{a.support.map(([t,x])=><article className="card" key={t}><span className="icon-badge large"><Icons.award/></span><h3>{t}</h3><p>{x}</p></article>)}</div></section>
</>)}
function PageIntro({c,img}){return <section className="about-intro news-intro"><div className="split"><div><p className="about-kicker">{c.kicker}</p><h2>{c.title}</h2><p className="lead">{c.intro}</p>{c.intro2&&<p>{c.intro2}</p>}</div><div className="about-photo"><Img n={img} className="round-img"/></div></div>{c.stats&&<div className="grid about-stats news-stats">{c.stats.map(([a,b])=><div className="card stat" key={b}><strong>{a}</strong><span>{b}</span></div>)}</div>}</section>}
function IconCards({items}){return <div className="grid pg-cards">{items.map(([icon,t,x])=>{const I=Icons[icon]||Icons.award;return <article className="card pg-card" key={t}><span className="icon-badge"><I/></span><h3>{t}</h3><p>{x}</p></article>})}</div>}
function PageCta({c,href1,href2}){return <section className="news-cta"><img className="news-cta-logo" src="/logo-v2.webp" width="72" height="72" loading="lazy" decoding="async" alt=""/><h2>{c.ctaTitle}</h2><p className="lead">{c.ctaText}</p><div className="news-cta-btns"><Link className="btn btn-blue" href={href1}>{c.ctaBtn}</Link><Link className="btn news-cta-alt" href={href2}>{c.ctaBtn2}</Link></div></section>}
export function AdmissionsPage(){const{d,lang}=useLang();const c=(pagesContent[lang]||pagesContent.en).admissions;return(<><Banner img="admissions" title={d.admissions} sub={d.motto}/>
<PageIntro c={c} img="admissions"/>
<section className="band"><h2>{c.stepsTitle}</h2><div className="grid pg-steps">{c.steps.map(([t,x],i)=><article className="card pg-step" key={t}><span className="pg-step-num">{i+1}</span><h3>{t}</h3><p>{x}</p></article>)}</div></section>
<section><h2>{c.whyTitle}</h2><IconCards items={c.why}/></section>
<PageCta c={c} href1="/contact" href2="/feedback"/></>)}
export function StaffPage(){const{d,lang}=useLang();const c=(pagesContent[lang]||pagesContent.en).staff;return(<><Banner img="classroom" title={d.staff} sub={d.motto}/>
<PageIntro c={c} img="community"/>
<section className="band"><h2>{c.rolesTitle}</h2><IconCards items={c.roles}/></section>
<section><h2>{c.valuesTitle}</h2><div className="grid pg-cards pg-cards-3">{c.values.map(([icon,t,x])=>{const I=Icons[icon]||Icons.sun;return <article className="card pg-card" key={t}><span className="icon-badge"><I/></span><h3>{t}</h3><p>{x}</p></article>})}</div></section>
<PageCta c={c} href1="/contact" href2="/about"/></>)}
export function GalleryPage(){const{d,lang}=useLang();const c=(pagesContent[lang]||pagesContent.en).gallery;return(<><Banner img="hero" title={d.gallery} sub={d.motto}/>
<section className="about-intro news-intro"><p className="about-kicker">{c.kicker}</p><h2>{c.title}</h2><p className="lead">{c.intro}</p>
<div className="grid pg-gallery">{c.items.map(([n,t,x])=><figure className="photo pg-photo" key={n}><Img n={n} sizes="(max-width:700px) 100vw, 50vw"/><figcaption><strong>{t}</strong><span>{x}</span></figcaption></figure>)}</div></section>
<PageCta c={c} href1="/news" href2="/contact"/></>)}
export function ContactPage(){const{d,lang}=useLang();const c=(pagesContent[lang]||pagesContent.en).contact;const si=lang==='si';return(<><Banner img="hero" title={d.contact} sub={d.motto}/>
<PageIntro c={c} img="community"/>
<section className="band pg-contact-band"><div className="pg-quick-contact" aria-label={si?'ඉක්මනින් අමතන්න':'Quick contact'}>
<a className="pg-quick-card pg-quick-wa" href="https://wa.me/94786696996" target="_blank" rel="noreferrer"><span className="pg-quick-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg></span><span className="pg-quick-text"><small>{si?'පණිවිඩයක් එවන්න':'Send a message'}</small><strong>WhatsApp</strong><span>078 669 6996</span></span><span className="pg-quick-arrow" aria-hidden="true">›</span></a>
<a className="pg-quick-card pg-quick-call" href="tel:+94786696996"><span className="pg-quick-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg></span><span className="pg-quick-text"><small>{si?'පාසල් කාර්යාලය අමතන්න':'Call the school office'}</small><strong>{si?'ඇමතුමක් ගන්න':'Call us'}</strong><span>078 669 6996</span></span><span className="pg-quick-arrow" aria-hidden="true">›</span></a>
</div><div className="grid pg-cards">{c.cards.map(([icon,t,x])=>{const I=Icons[icon]||Icons.pin;const isMail=x.includes('@');return <article className="card pg-card" key={t}><span className="icon-badge"><I/></span><h3>{t}</h3>{isMail?<p><a className="pg-mail" href={`mailto:${x}`}>{x}</a></p>:<p>{x}</p>}</article>})}</div>
<div className="news-cta-btns pg-contact-btns"><a className="btn btn-blue" href="mailto:janapadaschool@gmail.com">{c.emailBtn}</a><Link className="btn news-cta-alt" href="/feedback">{c.feedbackBtn}</Link></div></section>
<section><div className="split"><div><h2>{c.visitTitle}</h2><p className="lead">{c.visitText}</p><p className="contact-line"><span className="icon-badge"><Icons.pin/></span>{d.name}</p></div><Img n="hero" className="round-img"/></div></section>
</>)}

export function FeedbackPage(){const{d,lang}=useLang();const si=lang==='si';return(<>
<div className="fb-hero"><Img n="library" className="fb-hero-img" sizes="100vw" eager/><div className="fb-hero-shade"/>
<div className="fb-hero-in"><p className="fb-hero-pill"><span>{d.motto}</span></p>
<h1 className="fb-hero-title">{d.feedback||'Feedback'}</h1>
<div className="hero-rule" aria-hidden="true"><span/></div>
<p className="fb-hero-sub">{si?'අපගේ පාසල සහ ඔබේ අත්දැකීම ගැන ඔබේ අදහස් බෙදාගන්න.':'Share your thoughts about our school and your experience with us.'}</p>
</div></div>
<FeedbackSection hideHeader/></>)}

function LegalPage({kind}){const{lang}=useLang();const c=(legalContent[lang]||legalContent.en)[kind];return(<><Banner img="library" title={c.title} sub={c.updated}/><section className="legal"><div className="legal-intro"><p className="legal-kicker">{c.kicker}</p><p className="lead">{c.intro}</p>{c.summary&&<ul className="legal-summary">{c.summary.map(x=><li key={x}>{x}</li>)}</ul>}</div><div className="legal-list">{c.sections.map(([t,x],i)=><article key={t}><span className="legal-num" aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><h3>{t.replace(/^\d+\.\s*/,'')}</h3><p>{x}</p></div></article>)}</div></section></>)}
export function PrivacyPage(){return <LegalPage kind="privacy"/>}
export function TermsPage(){return <LegalPage kind="terms"/>}
