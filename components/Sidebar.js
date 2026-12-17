export default function Sidebar({d,open,setOpen}){return(<>
<button className="menuBtn" onClick={()=>setOpen(!open)}>☰</button>
<aside className={open?'sidebar open':'sidebar'}>
<img src="/logo.webp" alt="logo" width="90"/><h3>{d.name}</h3>
<a href="#about">{d.about}</a><a href="#news">{d.news}</a><a href="#academics">{d.academics}</a><a href="#admissions">{d.admissions}</a><a href="#contact">{d.contact}</a>
</aside></>)}
