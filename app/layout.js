import './globals.css';
import Shell from '../components/Shell';
export const viewport={width:'device-width',initialScale:1,maximumScale:1,userScalable:false};
export const metadata={title:'MO/Okkampitiya Janapada School',description:'Knowledge | Discipline | Service',manifest:'/manifest.webmanifest',icons:{icon:[{url:'/favicon.ico',sizes:'any'},{url:'/icon-192.png',type:'image/png',sizes:'192x192'},{url:'/icon-512.png',type:'image/png',sizes:'512x512'}],shortcut:'/favicon.ico',apple:[{url:'/apple-touch-icon.png',sizes:'180x180',type:'image/png'}]}};
// Runs before first paint: applies the saved theme + language instantly so a
// refresh never flashes or flips mode. Theme ("dark:<ts>"/"light:<ts>") is
// kept in BOTH localStorage and a cookie; the newest timestamp wins (dark
// wins a legacy tie), both stores are rewritten to the winner (self-heal),
// and the Worker reads the cookie to serve HTML already in the saved mode.
// On error the server-rendered data-theme is kept — never forced to light.
const boot="try{var de=document.documentElement;function P(v){var m=/^(dark|light)(?::(\\d+))?$/.exec(v||'');return m?{t:m[1],ts:+m[2]||0}:null}var a=null,b=null;try{a=P(localStorage.getItem('school-theme'))}catch(e){}var cm=document.cookie.match(/(?:^|; )school-theme=([^;]+)/);if(cm)b=P(decodeURIComponent(cm[1]));var w=a&&b?(a.ts===b.ts?(a.t==='dark'?a:b):(a.ts>b.ts?a:b)):(a||b);var th=w?w.t:(de.dataset.theme==='dark'?'dark':'light');var val=th+':'+(w?w.ts:Date.now());de.dataset.theme=th;de.style.background=th==='dark'?'#0a1626':'#f4f9ff';de.style.colorScheme=th;try{localStorage.setItem('school-theme',val)}catch(e){}try{document.cookie='school-theme='+val+';path=/;max-age=31536000;SameSite=Lax;Secure'}catch(e){}var l=null;try{l=localStorage.getItem('school-lang')}catch(e){}de.dataset.lang=(l==='si')?'si':'en';de.lang=de.dataset.lang;if(de.dataset.lang==='si')de.classList.add('lang-pending')}catch(e){}";
export default function RootLayout({children}){return(<html lang="en" suppressHydrationWarning><head><link rel="preload" as="image" href="/images/hero-tie-v6-640.webp" imageSrcSet="/images/hero-tie-v6-480.webp 480w, /images/hero-tie-v6-640.webp 640w, /images/hero-tie-v6-800.webp 800w, /images/hero-tie-v6.webp 1200w" imageSizes="100vw" fetchPriority="high"/><script dangerouslySetInnerHTML={{__html:boot}}/></head><body><Shell>{children}</Shell></body></html>)}
