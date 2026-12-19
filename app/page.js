'use client';
import {useState,useEffect} from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';
import Hero from '../components/Hero';
import {About,News,Academics,Admissions,Staff,Gallery,Contact} from '../components/Sections';
import {t} from '../lib/content';
export default function Home(){
 const[lang,setLang]=useState('en');
 const[drawerOpen,setDrawerOpen]=useState(false);
 const[collapsed,setCollapsed]=useState(false);
 const[active,setActive]=useState('#home');
 const d=t[lang];
 useEffect(()=>{try{setCollapsed(localStorage.getItem('school-sb')==='mini')}catch{}},[]);
 useEffect(()=>{document.documentElement.dataset.sb=collapsed?'mini':'full'},[collapsed]);
 useEffect(()=>{
  const ids=['home','about','news','academics','admissions','staff','gallery','contact'];
  const obs=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting)setActive('#'+e.target.id)})},{rootMargin:'-40% 0px -55% 0px'});
  ids.forEach(id=>{const el=document.getElementById(id);if(el)obs.observe(el)});
  return()=>obs.disconnect();
 },[]);
 return(<main>
  <Sidebar d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed} active={active} setActive={setActive}/>
  <Header d={d} lang={lang} setLang={setLang} drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} collapsed={collapsed} setCollapsed={setCollapsed}/>
  <Hero d={d}/><About d={d}/><News d={d}/><Academics d={d}/><Admissions d={d}/><Staff d={d}/><Gallery d={d}/><Contact d={d}/>
  <Footer d={d}/>
 </main>);
}
