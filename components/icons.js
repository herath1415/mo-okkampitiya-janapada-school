const Svg=({children,size=18})=>(<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>);
export const Icons={
 home:()=>(<Svg><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/></Svg>),
 info:()=>(<Svg><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12.01" y2="8"/></Svg>),
 news:()=>(<Svg><path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v9a2 2 0 0 1-2 2"/><line x1="7" y1="9" x2="14" y2="9"/><line x1="7" y1="13" x2="14" y2="13"/></Svg>),
 book:()=>(<Svg><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></Svg>),
 cap:()=>(<Svg><path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><line x1="22" y1="9" x2="22" y2="14"/></Svg>),
 users:()=>(<Svg><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><path d="M16 5a3.5 3.5 0 0 1 0 6.6M17.5 15.3c2 .6 3.5 2.2 4 4.7"/></Svg>),
 image:()=>(<Svg><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 3 3 3-3 5 5"/></Svg>),
 mail:()=>(<Svg><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></Svg>),
 panel:()=>(<Svg><rect x="3" y="4" width="18" height="16" rx="3"/><line x1="9" y1="4" x2="9" y2="20"/></Svg>),
 chevLeft:()=>(<Svg size={16}><polyline points="15 6 9 12 15 18"/></Svg>),
 arrow:()=>(<Svg size={14}><polyline points="9 6 15 12 9 18"/></Svg>),
 close:()=>(<Svg size={16}><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></Svg>),
 globe:()=>(<Svg size={16}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></Svg>),
 check:()=>(<Svg size={14}><polyline points="4 12.5 9.5 18 20 6"/></Svg>),
};
export function navSections(d){return[
 {title:d.mainMenu,items:[{href:'#home',label:d.home,icon:'home'},{href:'#about',label:d.about,icon:'info'},{href:'#news',label:d.news,icon:'news',badge:d.newBadge}]},
 {title:d.schoolLife,items:[{href:'#academics',label:d.academics,icon:'book'},{href:'#admissions',label:d.admissions,icon:'cap'},{href:'#staff',label:d.staff,icon:'users'},{href:'#gallery',label:d.gallery,icon:'image'}]},
 {title:d.support,items:[{href:'#contact',label:d.contact,icon:'mail'}]},
];}
