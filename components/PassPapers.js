'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {useLang} from './Shell';
import {Icons} from './icons';
import {papersContent} from '../lib/content';
import data from '../lib/passpapers.json';
const PAPERS=data.papers, SUBJECTS=data.subjects;
const GRADES=[6,7,8,9,10,11];
const byGrade=g=>PAPERS.filter(p=>p.g===g);
const subjectsOf=g=>[...new Set(byGrade(g).map(p=>p.s))].sort((a,b)=>SUBJECTS[a].en.localeCompare(SUBJECTS[b].en));
function Banner({title,sub}){return(<div className="page-banner"><img className="banner-img" src="/images/library.webp" srcSet="/images/library-640.webp 640w, /images/library.webp 1200w" sizes="100vw" width="1200" height="800" alt=""/><div className="banner-shade"/><div className="banner-in"><h1>{title}</h1>{sub&&<p>{sub}</p>}</div></div>)}
function useP(){const{lang}=useLang();return{lang,p:papersContent[lang]||papersContent.en}}
function SearchBar({q,setQ,p}){return(<div className="pp-search"><Icons.search/><input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={p.search} aria-label={p.search}/>{q&&<button type="button" onClick={()=>setQ('')} aria-label="Clear"><Icons.close/></button>}</div>)}
function PaperRow({paper,lang,p}){
 const subj=SUBJECTS[paper.s][lang]||SUBJECTS[paper.s].en;
 return(<a className="pp-paper" href={paper.u} target="_blank" rel="noopener noreferrer">
  <span className="icon-badge"><Icons.news/></span>
  <span className="pp-paper-main"><strong>{paper.t}</strong><small>{p.grade} {paper.g} · {subj} · {paper.y} · {paper.m} · {paper.src}</small></span>
  <span className="pp-dl"><Icons.download/><span>{p.download}</span></span></a>)}
function SearchResults({q,grade,subject,lang,p}){
 const tokens=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const results=useMemo(()=>{
  if(!tokens.length)return[];
  return PAPERS.filter(x=>{
   if(grade&&x.g!==grade)return false;
   if(subject&&x.s!==subject)return false;
   const hay=`grade ${x.g} ${x.g} ${SUBJECTS[x.s].en} ${SUBJECTS[x.s].si} ${x.y} ${x.t} ${x.k} ${x.m}`.toLowerCase();
   return tokens.every(t=>hay.includes(t));
  }).slice(0,60);
 },[q,grade,subject]);
 if(!tokens.length)return null;
 return(<div className="pp-results"><p className="pp-count">{results.length} {p.results}</p>
  {results.length?results.map((x,i)=><PaperRow key={x.u+i} paper={x} lang={lang} p={p}/>):<p className="lead">{p.noResults}</p>}</div>)}
export function PassPapersHome(){
 const{lang,p}=useP();const[q,setQ]=useState('');
 return(<><Banner title={p.title} sub={p.sub}/><section>
  <SearchBar q={q} setQ={setQ} p={p}/>
  {q.trim()?<SearchResults q={q} lang={lang} p={p}/>:<>
  <p className="lead">{p.intro}</p><h2>{p.chooseGrade}</h2>
  <div className="pp-grades">{GRADES.map(g=>{const list=byGrade(g);return(
   <Link key={g} href={`/pass-papers/${g}`} className="pp-grade card">
    <span className="pp-grade-num">{g}</span>
    <strong>{p.grade} {g}{g===11?` · ${p.ol}`:''}</strong>
    <small>{list.length} {p.papers} · {subjectsOf(g).length} {p.subjects}</small>
   </Link>)})}</div></>}
 </section></>)}
export function PassPapersGrade({grade}){
 const{lang,p}=useP();const[q,setQ]=useState('');const g=Number(grade);
 return(<><Banner title={`${p.grade} ${g}${g===11?` · ${p.ol}`:''}`} sub={p.title}/><section>
  <Link className="pp-back" href="/pass-papers">{p.backGrades}</Link>
  <SearchBar q={q} setQ={setQ} p={p}/>
  {q.trim()?<SearchResults q={q} grade={g} lang={lang} p={p}/>:<>
  <h2>{p.chooseSubject}</h2>
  <div className="pp-subjects">{subjectsOf(g).map(s=>{const list=byGrade(g).filter(x=>x.s===s);const years=[...new Set(list.map(x=>x.y))];
   return(<Link key={s} href={`/pass-papers/${g}/${s}`} className="pp-subject card">
    <span className="icon-badge"><Icons.book/></span>
    <span className="pp-paper-main"><strong>{SUBJECTS[s][lang]||SUBJECTS[s].en}</strong><small>{list.length} {p.papers} · {years.length} {p.years}</small></span>
    <Icons.arrow/></Link>)})}</div></>}
 </section></>)}
export function PassPapersSubject({grade,subject}){
 const{lang,p}=useP();const[q,setQ]=useState('');const g=Number(grade);
 const list=byGrade(g).filter(x=>x.s===subject);
 const years=[...new Set(list.map(x=>x.y))].sort((a,b)=>b-a);
 const name=SUBJECTS[subject]?SUBJECTS[subject][lang]||SUBJECTS[subject].en:subject;
 return(<><Banner title={`${p.grade} ${g} · ${name}`} sub={p.title}/><section>
  <Link className="pp-back" href={`/pass-papers/${g}`}>{p.backSubjects}</Link>
  <SearchBar q={q} setQ={setQ} p={p}/>
  {q.trim()?<SearchResults q={q} grade={g} subject={subject} lang={lang} p={p}/>:
  years.map(y=>(<div className="pp-year" key={y}><h2 className="pp-year-title">{y}</h2>
   {list.filter(x=>x.y===y).map((x,i)=><PaperRow key={x.u+i} paper={x} lang={lang} p={p}/>)}</div>))}
 </section></>)}
