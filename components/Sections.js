export function About({d}){return(<section id="about"><h2>{d.about}</h2><p>{d.aboutText}</p></section>)}
export function News({d}){return(<section id="news"><h2>{d.news}</h2><div className="grid">{d.newsItems.map(([a,b])=><div className="card" key={a}><h3>{a}</h3><p>{b}</p></div>)}</div></section>)}
export function Academics({d}){return(<section id="academics"><h2>{d.academics}</h2><div className="grid">{d.subjects.map(s=><div className="card" key={s}>{s}</div>)}</div></section>)}
export function Admissions({d}){return(<section id="admissions"><h2>{d.admissions}</h2><ol>{d.steps.map(s=><li key={s}>{s}</li>)}</ol></section>)}
export function Staff({d}){return(<section><h2>{d.staff}</h2><p>{d.staffText}</p></section>)}
export function Gallery({d}){return(<section><h2>{d.gallery}</h2><div className="grid"><img src="/cover.webp" alt="school"/><img src="/logo.webp" alt="logo"/></div></section>)}
export function Contact({d}){return(<section id="contact"><h2>{d.contact}</h2><p>{d.address}</p></section>)}
export function Footer({d}){return(<footer>{d.name} © 2026</footer>)}
