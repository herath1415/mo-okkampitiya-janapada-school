import Link from 'next/link';
export default function Footer({d}){
 return(
  <footer className="site-footer">
   <div aria-hidden="true" className="footer-glow"/>
   <div className="footer-in">
    <Link href="/" className="footer-brand" aria-label={`${d.name} — ${d.home}`}>
     <img src="/logo-v2.webp" alt="" width="38" height="38" className="footer-logo"/>
     <h2 className="footer-brand-title">JANAPADA<span>SCHOOL</span></h2>
    </Link>
    <p className="footer-desc">{d.footerDescription}</p>
   </div>
   <div className="footer-bottom">
    <p>&copy; {new Date().getFullYear()} <span className="footer-white">{d.name}</span>. {d.allRightsReserved}</p>
    <p className="footer-meta"><span>{d.motto}</span><span aria-hidden="true" className="footer-dot">·</span><span className="footer-legal"><Link href="/privacy">{d.privacy||'Privacy Policy'}</Link><span aria-hidden="true"> · </span><Link href="/terms">{d.terms||'Terms of Service'}</Link></span></p>
   </div>
  </footer>
 );
}
