import './globals.css';
import Shell from '../components/Shell';
export const viewport={width:'device-width',initialScale:1,maximumScale:1,userScalable:false};
export const metadata={title:'MO/Okkampitiya Janapada School',description:'Knowledge | Discipline | Service'};
// Runs before first paint: applies the saved theme + language instantly so a
// refresh never flashes or flips mode. Theme is kept in BOTH localStorage and
// a cookie; the Worker reads the cookie and serves the HTML already in the
// saved mode, and this script keeps the two stores in sync.
const boot="try{var de=document.documentElement;var th=localStorage.getItem('school-theme');if(th!=='dark'&&th!=='light'){var m=document.cookie.match(/(?:^|; )school-theme=(dark|light)/);th=m?m[1]:'light';try{localStorage.setItem('school-theme',th)}catch(e){}}de.dataset.theme=th;de.style.background=th==='dark'?'#0a1626':'#f4f9ff';de.style.colorScheme=th;if(document.cookie.indexOf('school-theme='+th)===-1)document.cookie='school-theme='+th+';path=/;max-age=31536000;SameSite=Lax';var l=localStorage.getItem('school-lang');de.dataset.lang=(l==='si')?'si':'en';de.lang=de.dataset.lang;if(de.dataset.lang==='si')de.classList.add('lang-pending')}catch(e){document.documentElement.dataset.theme='light'}";
export default function RootLayout({children}){return(<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:boot}}/></head><body><Shell>{children}</Shell></body></html>)}
