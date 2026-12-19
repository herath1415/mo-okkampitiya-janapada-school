'use client';
import {useLang} from './Shell';
import Link from 'next/link';
import {Icons} from './icons';
import {aboutContent,academicsContent,legalContent,newsContent} from '../lib/content';
import FeedbackSection from './Feedback';
const imgs=['hero','classroom','sports','library'];
const src=n=>`/images/${n}.webp`;
const srcSet=n=>`/images/${n}-640.webp 640w, /images/${n}.webp 1200w`;
function Img({n,className='',sizes='(max-width:700px) 100vw, 50vw',eager=false}){return <img className={className} src={src(n)} srcSet={srcSet(n)} sizes={sizes} width="1200" height="800" loading={eager?'eager':'lazy'} decoding="async" fetchPriority={eager?'high':'auto'} alt=""/>}
function Banner({img,title,sub}){return(<div className="page-banner"><Img n={img} className="banner-img" sizes="100vw" eager/><div className="banner-shade"/><div className="banner-in"><h1>{title}</h1>{sub&&<p>{sub}</p>}</div></div>)}
const newsIcons=['calendar','cap','trophy'];
function NewsCards({d,withImg=false}){return <div className="grid">{d.newsItems.map(([a,b],i)=>{const I=Icons[newsIcons[i]];return <article className="card news-card" key={a}>{withImg&&<Img n={imgs[i%4]} sizes="(max-width:700px) 100vw, 33vw"/>}<div className="card-body"><span className="icon-badge"><I/></span><h3>{a}</h3><p className="card-meta">{b}</p><p>{d.newsDetail[i]}</p></div></article>})}</div>}
export function HomePage(){const{d}=useLang();const stats=[[Icons.award,d.years,d.yearsDetail],[Icons.sun,d.students,d.studentsText],[Icons.shield,d.values,d.valuesText]];return(<>
 <div className="hero"><Img n="hero" className="hero-img" sizes="100vw" eager/><div className="hero-shade"/><div className="hero-in"><img className="hero-logo" src="/logo.webp" width="92" height="92" alt=""/><p className="eyebrow"><span>{d.motto}</span></p><h1 className="hero-title" aria-label={d.name}><span className="hero-title-top">{d.nameTop}</span><span className="hero-title-main">{d.nameMain[0]} <em>{d.nameMain[1]}</em></span></h1><div className="hero-rule" aria-hidden="true"><span/></div><h2>{d.hero}</h2><p className="hero-sub">{d.sub}</p><Link className="btn" href="/about">{d.explore}</Link></div></div>
 <section className="welcome-section"><h2>{d.welcome}</h2><p className="lead">{d.welcomeText}</p>
 <div className="grid stats">{stats.map(([I,a,b])=><div className="card stat" key={a}><span className="icon-badge large"><I/></span><strong>{a}</strong><span>{b}</span></div>)}</div>
 <div className="grid">{imgs.slice(1).map((n,i)=><figure className="photo" key={n}><Img n={n} sizes="(max-width:700px) 100vw, 33vw"/><figcaption>{d.galleryCaptions[i+1]}</figcaption></figure>)}</div></section>
 <section className="band"><h2>{d.news}</h2><NewsCards d={d}/></section>
 <FeedbackSection/>
</>)}
export function AboutPage(){const{d,lang}=useLang();const a=aboutContent[lang]||aboutContent.en;const vIcons=[Icons.book,Icons.shield,Icons.sun];return(<><Banner img="classroom" title={d.about} sub={d.motto}/>
<section className="about-intro"><div className="split"><div><p className="about-kicker">{a.kicker}</p><h2>{a.title}</h2><p className="lead">{a.intro}</p><p>{a.intro2}</p></div><div className="about-photo"><Img n="hero" className="round-img"/><span className="about-badge">1952</span></div></div>
<div className="grid about-stats">{a.stats.map(([n,l])=><div className="card stat" key={l}><strong>{n}</strong><span>{l}</span></div>)}</div></section>
<section className="band"><div className="grid vm-grid"><article className="card vm-card"><span className="icon-badge large"><Icons.sun/></span><h3>{a.visionTitle}</h3><p className="vm-quote">{a.vision}</p></article><article className="card vm-card"><span className="icon-badge large"><Icons.award/></span><h3>{a.missionTitle}</h3><p>{a.mission}</p></article></div></section>
<section><h2>{a.timelineTitle}</h2><div className="timeline">{a.timeline.map(([y,t,x])=><article className="tl-item" key={y}><span className="tl-year">{y}</span><div className="card tl-card"><h3>{t}</h3><p>{x}</p></div></article>)}</div></section>
<section className="band"><div className="split"><div><h2>{a.profileTitle}</h2><dl className="profile-list">{a.profile.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div><Img n="library" className="round-img"/></div></section>
<section><h2>{a.valuesTitle}</h2><div className="grid">{a.values.map(([t,x],i)=>{const I=vIcons[i];return <article className="card" key={t}><span className="icon-badge large"><I/></span><h3>{t}</h3><p>{x}</p></article>})}</div></section>
</>)}
export function NewsPage(){const{d,lang}=useLang();const n=newsContent[lang]||newsContent.en;return(<><Banner img="hero" title={d.news} sub={d.motto}/>
<section className="about-intro news-intro"><div className="split"><div><p className="about-kicker">{n.kicker}</p><h2>{n.title}</h2><p className="lead">{n.intro}</p><p>{n.intro2}</p></div><div className="about-photo"><Img n="hero" className="round-img"/></div></div>
<div className="grid about-stats news-stats">{n.stats.map(([a,b])=><div className="card stat" key={b}><strong>{a}</strong><span>{b}</span></div>)}</div></section>
<section className="band"><article className="news-feature"><div className="news-feature-img"><Img n="festival" sizes="(max-width:800px) 100vw, 50vw"/><span className="news-date-badge">11–13 · 01 · 2027</span></div><div className="news-feature-body"><p className="news-tag">{n.featuredTag}</p><h2>{n.featuredTitle}</h2><p className="card-meta">{n.featuredDate}</p><p>{n.featuredText}</p><ul className="news-points">{n.featuredPoints.map(x=><li key={x}><Icons.check/>{x}</li>)}</ul><Link className="btn btn-blue" href="/about">{n.featuredBtn}</Link></div></article></section>
<section><article className="news-feature news-feature-rev"><div className="news-feature-body"><p className="news-tag">{n.rathnaTag}</p><h2>{n.rathnaTitle}</h2><p className="card-meta">{n.rathnaDate}</p><p>{n.rathnaText}</p><Link className="btn btn-blue" href="/about">{n.rathnaBtn}</Link></div><div className="news-feature-img"><Img n="music-evening" sizes="(max-width:800px) 100vw, 50vw"/><span className="news-date-badge">13 · 01 · 2027 · 6.00</span></div></article>
<h2 className="news-h2">{n.daysTitle}</h2><div className="grid news-days">{n.days.map(([date,t,x])=><article className="card news-day" key={date}><span className="news-day-date">{date}</span><h3>{t}</h3><p>{x}</p></article>)}</div></section>
<section className="band"><h2>{n.updatesTitle}</h2><div className="grid news-updates">{n.updates.map(([icon,t,meta,x,href,btn],i)=>{const I=Icons[icon]||Icons.news;const uimg=['library','community','admissions','classroom'][i];return <article className="card news-update" key={t}><Img n={uimg} className="news-update-img" sizes="(max-width:800px) 100vw, 50vw"/><div className="news-update-body"><span className="icon-badge"><I/></span><h3>{t}</h3><p className="card-meta">{meta}</p><p>{x}</p><Link className="news-link" href={href}>{btn} →</Link></div></article>})}</div>
<div className="card news-notice"><span className="icon-badge"><Icons.info/></span><div><h3>{n.noticeTitle}</h3><p>{n.noticeText}</p></div></div></section>
<section className="news-cta"><img className="news-cta-logo" src="/logo.webp" width="72" height="72" loading="lazy" decoding="async" alt=""/><h2>{n.ctaTitle}</h2><p className="lead">{n.ctaText}</p><div className="news-cta-btns"><Link className="btn btn-blue" href="/contact">{n.ctaBtn}</Link><Link className="btn news-cta-alt" href="/feedback">{n.ctaBtn2}</Link></div></section>
</>)}
export function AcademicsPage(){const{d,lang}=useLang();const a=academicsContent[lang]||academicsContent.en;const sIcons=[Icons.book,Icons.globe,Icons.cap,Icons.trophy];return(<><Banner img="library" title={d.academics} sub={d.motto}/>
<section className="about-intro"><div className="split"><div><p className="about-kicker">{a.kicker}</p><h2>{a.title}</h2><p className="lead">{a.intro}</p><p>{a.intro2}</p></div><div className="about-photo"><Img n="classroom" className="round-img"/><span className="about-badge">1–11</span></div></div>
<div className="grid about-stats">{a.stats.map(([n,l])=><div className="card stat" key={l}><strong>{n}</strong><span>{l}</span></div>)}</div></section>
<section className="band"><h2>{a.sectionsTitle}</h2><div className="grid vm-grid">{a.sections.map(([t,g,x])=><article className="card vm-card" key={t}><span className="icon-badge large"><Icons.cap/></span><h3>{t}</h3><p className="card-meta">{g}</p><p>{x}</p></article>)}</div></section>
<section><h2>{a.subjectsTitle}</h2><div className="grid">{a.subjectGroups.map(([g,list],i)=>{const I=sIcons[i];return <article className="card" key={g}><span className="icon-badge large"><I/></span><h3>{g}</h3><div className="chip-row">{list.map(x=><span className="chip" key={x}>{x}</span>)}</div></article>})}</div></section>
<section className="band"><div className="split"><div><h2>{a.olTitle}</h2><p className="lead">{a.olText}</p><Link className="btn btn-blue" href="/pass-papers/ol">{a.olBtn}</Link></div><Img n="library" className="round-img"/></div></section>
<section><h2>{a.supportTitle}</h2><div className="grid">{a.support.map(([t,x])=><article className="card" key={t}><span className="icon-badge large"><Icons.award/></span><h3>{t}</h3><p>{x}</p></article>)}</div></section>
</>)}
export function AdmissionsPage(){const{d}=useLang();return(<><Banner img="hero" title={d.admissions}/><section><p className="lead">{d.admissionsText}</p><div className="grid">{d.steps.map((s,i)=><div className="card step" key={s}><span>{i+1}</span><p>{s}</p></div>)}</div></section></>)}
export function StaffPage(){const{d}=useLang();const U=Icons.users;return(<><Banner img="classroom" title={d.staff}/><section><p className="lead">{d.staffText}</p><div className="grid">{d.staffCards.map(([a,b])=><div className="card staff-card" key={a}><div className="avatar"><U/></div><h3>{a}</h3><p>{b}</p></div>)}</div></section></>)}
export function GalleryPage(){const{d}=useLang();return(<><Banner img="sports" title={d.gallery}/><section><p className="lead">{d.galleryText}</p><div className="grid gallery-grid">{imgs.map((n,i)=><figure className="photo" key={n}><Img n={n} sizes="(max-width:700px) 100vw, 50vw"/><figcaption>{d.galleryCaptions[i]}</figcaption></figure>)}</div></section></>)}
export function ContactPage(){const{d}=useLang();const P=Icons.pin;return(<><Banner img="hero" title={d.contact}/><section><div className="split"><div className="card"><h3>{d.office}</h3><p className="lead">{d.name}</p><p className="contact-line"><span className="icon-badge"><P/></span>{d.address}</p><p>{d.contactText}</p></div><Img n="hero" className="round-img"/></div></section></>)}

export function FeedbackPage(){const{d,lang}=useLang();const si=lang==='si';return(<>
<div className="fb-hero"><Img n="library" className="fb-hero-img" sizes="100vw" eager/><div className="fb-hero-shade"/>
<div className="fb-hero-in"><p className="fb-hero-pill"><span>{d.motto}</span></p>
<h1 className="fb-hero-title">{d.feedback||'Feedback'}</h1>
<div className="hero-rule" aria-hidden="true"><span/></div>
<p className="fb-hero-sub">{si?'අපගේ පාසල සහ ඔබේ අත්දැකීම ගැන ඔබේ අදහස් බෙදාගන්න.':'Share your thoughts about our school and your experience with us.'}</p>
</div></div>
<FeedbackSection hideHeader/></>)}

function LegalPage({kind}){const{lang}=useLang();const c=(legalContent[lang]||legalContent.en)[kind];return(<><Banner img="library" title={c.title} sub={c.updated}/><section className="legal"><p className="lead">{c.intro}</p>{c.sections.map(([t,x])=><article key={t}><h3>{t}</h3><p>{x}</p></article>)}</section></>)}
export function PrivacyPage(){return <LegalPage kind="privacy"/>}
export function TermsPage(){return <LegalPage kind="terms"/>}
