'use client';
import { useEffect, useState } from 'react';

const t = {
  en: {
    name: 'MO/Okkampitiya Janapada School',
    short: 'Janapada School',
    motto: 'Knowledge · Discipline · Service',
    nav: [['about','About'],['news','News & Events'],['academics','Academics'],['admissions','Admissions'],['staff','Staff'],['gallery','Gallery'],['contact','Contact']],
    heroKicker: 'Inspiring Lifelong Learning',
    hero: 'Building Knowledge, Character & a Better Tomorrow',
    heroText: 'A caring school community in Okkampitiya, growing with discipline, values and service — and celebrating 75 years in 2027.',
    cta1: 'Admissions', cta2: 'Upcoming Festival',
    stats: [['75','Years celebrated in 2027'],['11–13 Jan','Janapada Prathibha Festival 2027'],['EN / සිං','Two-language website']],
    about: 'About Us',
    aboutText: 'MO/Okkampitiya Janapada School provides quality education with discipline, values and service to the community. We help every child grow in knowledge, character, creativity and confidence.',
    values: [['Knowledge','Strong foundations in language, mathematics, science and ICT.'],['Discipline','Respect, responsibility and good habits in daily school life.'],['Service','Kindness and leadership in serving the school and village community.']],
    news: 'News & Events',
    newsItems: [
      ['11–13 January 2027','Janapada Prathibha Arts Festival 2027','Three days of arts and culture celebrating 75 years of the school.'],
      ['Admissions','New Student Admissions','Applications for new students — please visit the school office for details.'],
      ['School Life','Sports, Arts & Achievements','Sports meets, aesthetic programmes and student achievements through the year.'],
    ],
    academics: 'Academics',
    academicsText: 'Primary and secondary education with a balanced focus on studies, technology, sports and the arts.',
    subjects: ['Primary Education','Secondary Education','Mathematics','Science','English','ICT','Aesthetic Subjects','Sports'],
    admissions: 'Admissions',
    steps: [['1','Visit the school office','Come to the school office during school hours.'],['2','Bring the documents','Birth certificate copy and other documents requested by the office.'],['3','Complete the application','Fill in the admission application with the office staff.']],
    staff: 'Our Staff',
    staffText: 'Our principal, teachers and non-academic staff work together for every child.',
    staffRoles: ['Principal','Teachers','Non-Academic Staff'],
    gallery: 'Gallery',
    galleryText: 'School identity, events, sports, arts and achievements.',
    contact: 'Contact Us',
    contactText: 'MO/Okkampitiya Janapada School, Okkampitiya, Sri Lanka. For admissions and school matters, please visit the school office during school hours.',
    footer: 'Knowledge · Discipline · Service',
  },
  si: {
    name: 'මො/ඔක්කම්පිටිය ජනපද විද්‍යාලය',
    short: 'ජනපද විද්‍යාලය',
    motto: 'දැනුම · විනය · සේවය',
    nav: [['about','අප ගැන'],['news','පුවත් සහ උත්සව'],['academics','අධ්‍යාපනය'],['admissions','සිසුන් බඳවා ගැනීම'],['staff','කාර්ය මණ්ඩලය'],['gallery','ඡායාරූප'],['contact','අප අමතන්න']],
    heroKicker: 'ජීවිත කාලය පුරා ඉගෙනීමට අනුබලය',
    hero: 'දැනුම, චරිතය සහ හොඳ හෙටක් ගොඩනැගීම',
    heroText: 'විනය, වටිනාකම් සහ සේවය සමඟ වැඩෙන ඔක්කම්පිටියේ පාසල් ප්‍රජාව — 2027 දී වසර 75ක් සමරමින්.',
    cta1: 'සිසුන් බඳවා ගැනීම', cta2: 'ඉදිරි උත්සවය',
    stats: [['75','2027 දී සමරන වසර ගණන'],['ජනවාරි 11–13','ජනපද ප්‍රතිභා කලා මංගල්‍යය 2027'],['සිං / EN','භාෂා දෙකෙන්ම වෙබ් අඩවිය']],
    about: 'අප ගැන',
    aboutText: 'මො/ඔක්කම්පිටිය ජනපද විද්‍යාලය විනය, වටිනාකම් සහ සේවය සමඟ ගුණාත්මක අධ්‍යාපනයක් ලබා දෙයි. සෑම දරුවෙකුම දැනුමෙන්, චරිතයෙන්, නිර්මාණශීලීත්වයෙන් සහ ආත්ම විශ්වාසයෙන් වැඩීමට අපි උපකාර කරමු.',
    values: [['දැනුම','භාෂාව, ගණිතය, විද්‍යාව සහ තොරතුරු තාක්ෂණය පිළිබඳ ශක්තිමත් පදනමක්.'],['විනය','දෛනික පාසල් ජීවිතයේ ගෞරවය, වගකීම සහ හොඳ පුරුදු.'],['සේවය','පාසලට සහ ගමේ ප්‍රජාවට සේවය කිරීමේ කරුණාව සහ නායකත්වය.']],
    news: 'පුවත් සහ උත්සව',
    newsItems: [
      ['2027 ජනවාරි 11–13','ජනපද ප්‍රතිභා කලා මංගල්‍යය 2027','පාසලට වසර 75ක් පිරීම නිමිති කරගත් කලා උත්සව දින තුනක්.'],
      ['බඳවා ගැනීම','නව සිසුන් බඳවා ගැනීම','නව සිසුන් සඳහා අයදුම්පත් — විස්තර සඳහා පාසල් කාර්යාලයට පැමිණෙන්න.'],
      ['පාසල් ජීවිතය','ක්‍රීඩා, කලා සහ ජයග්‍රහණ','වසර පුරා ක්‍රීඩා උත්සව, සෞන්දර්ය වැඩසටහන් සහ සිසු ජයග්‍රහණ.'],
    ],
    academics: 'අධ්‍යාපනය',
    academicsText: 'අධ්‍යයනය, තාක්ෂණය, ක්‍රීඩා සහ කලාව සමබරව අවධානය යොමු කරමින් ප්‍රාථමික සහ ද්විතීයික අධ්‍යාපනය.',
    subjects: ['ප්‍රාථමික අධ්‍යාපනය','ද්විතීයික අධ්‍යාපනය','ගණිතය','විද්‍යාව','ඉංග්‍රීසි','තොරතුරු තාක්ෂණය','සෞන්දර්ය විෂයන්','ක්‍රීඩා'],
    admissions: 'සිසුන් බඳවා ගැනීම',
    steps: [['1','පාසල් කාර්යාලයට පැමිණෙන්න','පාසල් වේලාවන් තුළ පාසල් කාර්යාලයට පැමිණෙන්න.'],['2','ලේඛන රැගෙන එන්න','උප්පැන්න සහතිකයේ පිටපත සහ කාර්යාලය ඉල්ලන අනෙකුත් ලේඛන.'],['3','අයදුම්පත සම්පූර්ණ කරන්න','කාර්යාල කාර්ය මණ්ඩලය සමඟ බඳවා ගැනීමේ අයදුම්පත පුරවන්න.']],
    staff: 'අපගේ කාර්ය මණ්ඩලය',
    staffText: 'අපගේ විදුහල්පතිතුමා, ගුරු මණ්ඩලය සහ අනධ්‍යයන කාර්ය මණ්ඩලය සෑම දරුවෙකු වෙනුවෙන්ම එකට වැඩ කරති.',
    staffRoles: ['විදුහල්පති','ගුරු මණ්ඩලය','අනධ්‍යයන කාර්ය මණ්ඩලය'],
    gallery: 'ඡායාරූප',
    galleryText: 'පාසල් අනන්‍යතාවය, උත්සව, ක්‍රීඩා, කලා සහ ජයග්‍රහණ.',
    contact: 'අප අමතන්න',
    contactText: 'මො/ඔක්කම්පිටිය ජනපද විද්‍යාලය, ඔක්කම්පිටිය, ශ්‍රී ලංකාව. බඳවා ගැනීම් සහ පාසල් කටයුතු සඳහා පාසල් වේලාවන් තුළ කාර්යාලයට පැමිණෙන්න.',
    footer: 'දැනුම · විනය · සේවය',
  },
};

export default function Home() {
  const [lang, setLang] = useState('en');
  useEffect(() => { const s = localStorage.getItem('school-lang'); if (s === 'si' || s === 'en') setLang(s); }, []);
  const switchLang = () => { const n = lang === 'en' ? 'si' : 'en'; setLang(n); localStorage.setItem('school-lang', n); };
  const d = t[lang];
  return (
    <main>
      <header>
        <a className="brand" href="#top"><img src="/logo.webp" alt={d.name} /><span><strong>{d.name}</strong><small>{d.motto}</small></span></a>
        <nav>{d.nav.map(([id, label]) => <a key={id} href={'#' + id}>{label}</a>)}</nav>
        <button onClick={switchLang}>{lang === 'en' ? 'සිංහල' : 'English'}</button>
      </header>

      <div className="hero" id="top">
        <img className="heroCover" src="/cover.webp" alt="MO/OKKAMPITIYA JANAPADA SCHOOL" />
        <div className="heroText">
          <p className="kicker">{d.heroKicker}</p>
          <h1>{d.hero}</h1>
          <p>{d.heroText}</p>
          <div className="cta"><a className="btn gold" href="#admissions">{d.cta1}</a><a className="btn outline" href="#news">{d.cta2}</a></div>
        </div>
      </div>

      <div className="stats">{d.stats.map(([n, l]) => <div key={l}><strong>{n}</strong><span>{l}</span></div>)}</div>

      <section id="about"><h2>{d.about}</h2><p className="lead">{d.aboutText}</p>
        <div className="grid">{d.values.map(([h, p]) => <div className="card" key={h}><h3>{h}</h3><p>{p}</p></div>)}</div>
      </section>

      <section id="news" className="alt"><h2>{d.news}</h2>
        <div className="grid">{d.newsItems.map(([date, h, p]) => <div className="card" key={h}><span className="date">{date}</span><h3>{h}</h3><p>{p}</p></div>)}</div>
      </section>

      <section id="academics"><h2>{d.academics}</h2><p className="lead">{d.academicsText}</p>
        <div className="chips">{d.subjects.map(s => <span key={s}>{s}</span>)}</div>
      </section>

      <section id="admissions" className="alt"><h2>{d.admissions}</h2>
        <div className="grid">{d.steps.map(([n, h, p]) => <div className="card step" key={n}><span className="num">{n}</span><h3>{h}</h3><p>{p}</p></div>)}</div>
      </section>

      <section id="staff"><h2>{d.staff}</h2><p className="lead">{d.staffText}</p>
        <div className="grid">{d.staffRoles.map(r => <div className="card center" key={r}><img className="miniLogo" src="/logo.webp" alt="" /><h3>{r}</h3></div>)}</div>
      </section>

      <section id="gallery" className="alt"><h2>{d.gallery}</h2><p className="lead">{d.galleryText}</p>
        <div className="gallery"><img src="/cover.webp" alt={d.name} /><img src="/logo.webp" alt={d.name} /></div>
      </section>

      <section id="contact"><h2>{d.contact}</h2><p className="lead">{d.contactText}</p></section>

      <footer><img src="/logo.webp" alt="" /><p>{d.name} © 2026</p><small>{d.footer}</small></footer>
    </main>
  );
}
