import Link from 'next/link';
export default function Footer({d}){
 return(
  <footer className="site-footer">
   <div aria-hidden="true" className="footer-glow"/>
   <div className="footer-in">
    <Link href="/" className="footer-brand" aria-label={`${d.name} — ${d.home}`}>
     <h2 className="footer-brand-title">JANAPADA<span>SCHOOL</span></h2>
    </Link>
    <p className="footer-desc">{d.footerDescription}</p>
   </div>
   <div className="footer-bottom">
    <p>&copy; {new Date().getFullYear()} <span className="footer-white">{d.name}</span>. {d.allRightsReserved}</p>
    <p>{d.motto}</p>
   </div>
  </footer>
 );
}
