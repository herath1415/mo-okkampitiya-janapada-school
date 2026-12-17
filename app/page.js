'use client';
import {useState,useEffect} from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Hero from '../components/Hero';
import {About,News,Academics,Admissions,Staff,Gallery,Contact,Footer} from '../components/Sections';
import {t} from '../lib/content';
export default function Home(){const[lang,setLang]=useState('en');const[dark,setDark]=useState(false);const[open,setOpen]=useState(false);const d=t[lang];
useEffect(()=>{document.body.classList.toggle('dark',dark)},[dark]);
return(<main><Sidebar d={d} open={open} setOpen={setOpen}/><Header d={d} lang={lang} setLang={setLang} dark={dark} setDark={setDark}/><Hero d={d}/><About d={d}/><News d={d}/><Academics d={d}/><Admissions d={d}/><Staff d={d}/><Gallery d={d}/><Contact d={d}/><Footer d={d}/></main>)}
