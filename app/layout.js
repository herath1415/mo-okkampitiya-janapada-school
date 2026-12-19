import './globals.css';
import Shell from '../components/Shell';
export const viewport={width:'device-width',initialScale:1,maximumScale:1,userScalable:false};
export const metadata={title:'MO/Okkampitiya Janapada School',description:'Knowledge | Discipline | Service'};
export default function RootLayout({children}){return(<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{var de=document.documentElement;de.dataset.theme=localStorage.getItem('school-theme')==='dark'?'dark':'light';var l=localStorage.getItem('school-lang');de.dataset.lang=(l==='si')?'si':'en';de.lang=de.dataset.lang;if(de.dataset.lang==='si')de.classList.add('lang-pending')}catch(e){document.documentElement.dataset.theme='light'}"}}/></head><body><Shell>{children}</Shell></body></html>)}
