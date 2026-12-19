import './globals.css';
import Shell from '../components/Shell';
export const metadata={title:'MO/Okkampitiya Janapada School',description:'Knowledge | Discipline | Service'};
export default function RootLayout({children}){return(<html lang="en"><body><Shell>{children}</Shell></body></html>)}
