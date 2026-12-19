import './globals.css';
import Shell from '../components/Shell';
export const metadata={title:'MO/Okkampitiya Janapada School',description:'Knowledge | Discipline | Service'};
export default function RootLayout({children}){return(<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('school-theme')==='dark'?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}"}}/></head><body><Shell>{children}</Shell></body></html>)}
