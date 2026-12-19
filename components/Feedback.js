'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useLang} from './Shell';
// Adapted from Website-N-TECH app/components/feedback/FeedbackSection.tsx:
// same logic (rating, reactions, replies, reply likes, own-delete 12h,
// pinned first, newest/top sort, 10-per-page show-more, 8s refresh,
// localStorage cache, optimistic reactions, profile + post count).
// Identity: Google login via the Worker's OAuth flow (NextAuth-style;
// static export cannot run NextAuth). Name+device fallback only until
// the Google client secrets are configured on the Worker.
const REACTIONS=['👍','❤️','🙏','😲','😢','😡'];
const MAX_MESSAGE=1000,MAX_REPLY=500,PAGE_SIZE=10,REFRESH_MS=8000;
const CACHE_KEY='janapada_feedback_cache_v3',ID_KEY='janapada_feedback_id',NAME_KEY='janapada_feedback_name';
const T={
en:{tag:'JANAPADA SCHOOL COMMUNITY',title:'Feedback',sub:'Share your thoughts about our school and your experience with us.',namePh:'Your name',signInHint:'Sign in with Google to post, react and reply.',google:'Continue with Google',placeholder:'Write your feedback…',rate:'Rate',post:'Post feedback',react:'React',reacted:'Reacted',reply:'Reply',replyPh:'Write a reply…',like:'Like',replies:'replies',hideReplies:'Hide replies',showMore:'Show more',newest:'Newest',top:'Most reacted',pinned:'Pinned',delete:'Delete',empty:'No feedback yet. Be the first to share!',thanks:'Thanks! Your feedback is posted.',error:'Something went wrong. Please try again.',posts:'posts',profile:'Your profile',yourPosts:'posts by you',switchAccount:'Change name',logout:'Log out',cancel:'Cancel',delPostTitle:'Delete this post?',delPostMsg:'This post and all its replies will be removed permanently.',delReplyTitle:'Delete this reply?',delReplyMsg:'This reply will be removed permanently.',save:'Save',edit:'Edit',edited:'Feedback updated.'},
si:{tag:'ජනපද විද්‍යාල ප්‍රජාව',title:'අදහස් (Feedback)',sub:'අපගේ පාසල සහ ඔබේ අත්දැකීම ගැන ඔබේ අදහස් බෙදාගන්න.',namePh:'ඔබේ නම',signInHint:'පළ කිරීමට, react කිරීමට හෝ reply කිරීමට Google එකෙන් sign in වෙන්න.',google:'Google එකෙන් ඉදිරියට යන්න',placeholder:'ඔබේ අදහස ලියන්න…',rate:'ශ්‍රේණිය',post:'අදහස පළ කරන්න',react:'React',reacted:'React කළා',reply:'Reply',replyPh:'Reply එකක් ලියන්න…',like:'Like',replies:'replies',hideReplies:'replies සඟවන්න',showMore:'තවත් පෙන්වන්න',newest:'නවතම',top:'වැඩිම react',pinned:'Pinned',delete:'මකන්න',empty:'තවම අදහස් නැහැ. පළමුවැන්නා ඔබ වන්න!',thanks:'ස්තූතියි! ඔබේ අදහස පළ වුණා.',error:'යමක් වැරදී ගියා. නැවත උත්සාහ කරන්න.',posts:'පළකිරීම්',profile:'ඔබේ profile',yourPosts:'ඔබ දාපු posts',switchAccount:'නම මාරු කරන්න',logout:'Log out',cancel:'අවලංගු කරන්න',delPostTitle:'මෙම අදහස මකන්නද?',delPostMsg:'මෙම අදහසත්, එහි replies සියල්ලත් ස්ථිරවම ඉවත් වේ.',delReplyTitle:'මෙම reply එක මකන්නද?',delReplyMsg:'මෙම reply එක ස්ථිරවම ඉවත් වේ.',save:'සුරකින්න',edit:'සංස්කරණය',edited:'අදහස යාවත්කාලීන වුණා.'}};
function timeAgo(ts,si){const s=Math.max(1,Math.floor((Date.now()-ts)/1000));if(s<60)return si?'දැන්':'now';const m=Math.floor(s/60);if(m<60)return m+(si?' විනාඩි':'m');const h=Math.floor(m/60);if(h<24)return h+(si?' පැය':'h');const d=Math.floor(h/24);if(d<30)return d+(si?' දින':'d');const mo=Math.floor(d/30);if(mo<12)return mo+(si?' මාස':'mo');const y=Math.floor(mo/12);return y+(si?' අවුරුදු':'y')}
function identity(){try{let id=localStorage.getItem(ID_KEY);if(!id){id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random());localStorage.setItem(ID_KEY,id)}return{id,name:localStorage.getItem(NAME_KEY)||''}}catch{return{id:'guest',name:''}}}
function readCache(sort){try{return JSON.parse(localStorage.getItem(CACHE_KEY+'_'+sort)||'null')}catch{return null}}
function writeCache(sort,data){try{localStorage.setItem(CACHE_KEY+'_'+sort,JSON.stringify(data))}catch{}}
async function api(action,payload){const{id,name}=identity();const r=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,deviceId:id,name,...payload})});return r.json()}
const BlueTick=()=>(<svg className="fb-blue-tick" viewBox="0 0 24 24" role="img" aria-label="Admin"><path d="M12 1.8l2.5 2 3.1-.5 1 3 3 1-.5 3.1 2 2.5-2 2.5.5 3.1-3 1-1 3-3.1-.5-2.5 2-2.5-2-3.1.5-1-3-3-1 .5-3.1-2-2.5 2-2.5-.5-3.1 3-1 1-3 3.1.5z" fill="#1d9bf0"/><path d="M10.6 15.6l-3-3 1.4-1.4 1.6 1.6 4.4-4.4 1.4 1.4z" fill="#fff"/></svg>);
function Avatar({name,picture,admin}){const inner=picture?<img className="fb-avatar fb-avatar-img" src={picture} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"/>:<span className="fb-avatar" aria-hidden="true">{(name||'?').trim().charAt(0).toUpperCase()}</span>;return admin?<span className="fb-avatar-wrap fb-admin-ring">{inner}</span>:inner}
const GoogleG=()=>(<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>);
function Stars({value,onRate,rateLabel}){const[hover,setHover]=useState(0);return <span className="fb-stars" role={onRate?'radiogroup':undefined} aria-label={rateLabel}>{[1,2,3,4,5].map(n=><button key={n} type="button" disabled={!onRate} className={(hover||value)>=n?'on':''} onMouseEnter={()=>onRate&&setHover(n)} onMouseLeave={()=>setHover(0)} onClick={()=>onRate&&onRate(n)} aria-label={n+'★'}>★</button>)}</span>}
export default function FeedbackSection({hideHeader=false}={}){
 const{lang}=useLang();const t=T[lang]||T.en;const si=lang==='si';
 const[items,setItems]=useState(()=>typeof window==='undefined'?[]:(readCache('newest')?.items||[]));const[viewer,setViewer]=useState(()=>typeof window==='undefined'?{loggedIn:false,name:'',postCount:0}:(readCache('newest')?.viewer||{loggedIn:false,name:'',postCount:0}));
 const[sort,setSort]=useState('newest');const[total,setTotal]=useState(()=>typeof window==='undefined'?0:(readCache('newest')?.total||0));const[nextCursor,setNextCursor]=useState(()=>typeof window==='undefined'?null:(readCache('newest')?.nextCursor??null));const[hasMore,setHasMore]=useState(()=>typeof window==='undefined'?false:!!readCache('newest')?.hasMore);const[loadingMore,setLoadingMore]=useState(false);const expanded=useRef(false);
 const[pickerFor,setPickerFor]=useState(null);const[openThreads,setOpenThreads]=useState({});
 const[replyFor,setReplyFor]=useState(null);const[replyText,setReplyText]=useState('');
 const[message,setMessage]=useState('');const[rating,setRating]=useState(0);
 const[nameInput,setNameInput]=useState('');const[profileOpen,setProfileOpen]=useState(false);
 const[pendingDelete,setPendingDelete]=useState(null);const[editFor,setEditFor]=useState(null);const[editText,setEditText]=useState('');const[editRating,setEditRating]=useState(0);const[editReplyFor,setEditReplyFor]=useState(null);const[editReplyText,setEditReplyText]=useState('');const[notice,setNotice]=useState('');const[busy,setBusy]=useState(false);
 const timer=useRef(null);const sigRef=useRef('');const inFlight=useRef(false);const noticeTimer=useRef(null);
 const load=useCallback(async()=>{if(inFlight.current)return;inFlight.current=true;try{const r=await api('list',{sort,limit:PAGE_SIZE});if(r.ok){
   const sig=JSON.stringify([r.items,r.viewer,r.total,r.nextCursor,r.hasMore]);
   writeCache(sort,{items:r.items,viewer:r.viewer,total:r.total,nextCursor:r.nextCursor,hasMore:!!r.hasMore});
   if(sig!==sigRef.current){sigRef.current=sig;setViewer(r.viewer);setTotal(r.total??r.items.length);
    if(expanded.current){setItems(prev=>{const ids=new Set(r.items.map(i=>i.id));return[...r.items,...prev.filter(i=>!ids.has(i.id))]})}
    else{setItems(r.items);setNextCursor(r.nextCursor);setHasMore(!!r.hasMore)}}}}catch{}finally{inFlight.current=false}},[sort]);
 const loadMore=async()=>{if(loadingMore||!hasMore||!nextCursor)return;setLoadingMore(true);expanded.current=true;
  try{const r=await api('list',{sort,limit:PAGE_SIZE,cursor:nextCursor});if(r.ok){setItems(prev=>{const ids=new Set(prev.map(i=>i.id));return[...prev,...r.items.filter(i=>!ids.has(i.id))]});setNextCursor(r.nextCursor);setHasMore(!!r.hasMore);setTotal(r.total??total)}}catch{}setLoadingMore(false)};
 const changeSort=v=>{if(v===sort)return;expanded.current=false;sigRef.current='';const c=readCache(v);setItems(c?.items||[]);setTotal(c?.total||0);setNextCursor(c?.nextCursor??null);setHasMore(!!c?.hasMore);if(c?.viewer)setViewer(c.viewer);setSort(v)};
 useEffect(()=>{setNameInput(identity().name);load();
  timer.current=setInterval(()=>{if(!document.hidden)load()},REFRESH_MS);return()=>clearInterval(timer.current)},[load]);
 const flash=m=>{setNotice(m);clearTimeout(noticeTimer.current);noticeTimer.current=setTimeout(()=>setNotice(''),4500)};
 const saveName=()=>{const n=nameInput.trim().slice(0,60);if(n.length<2)return;try{localStorage.setItem(NAME_KEY,n)}catch{};load()};
 const sorted=items; // server-side sort + cursor pagination (10 per page)
 const act=async(action,payload,optimistic)=>{if(optimistic)setItems(optimistic);const r=await api(action,payload).catch(()=>({ok:false}));if(!r.ok)flash(t.error);await load();return r};
 const post=async e=>{e.preventDefault();const msg=message.trim().slice(0,MAX_MESSAGE);if(msg.length<2||busy)return;setBusy(true);
  const temp={id:'temp-'+Date.now(),name:viewer.name,picture:viewer.picture,authorAdmin:!!viewer.isAdmin,rating,message:msg,createdAt:Date.now(),pinned:false,canDelete:false,reactionCounts:{},reactionTotal:0,myReaction:null,replies:[]};
  if(sort==='newest')setItems(prev=>[temp,...prev]);setTotal(t=>t+1);setMessage('');setRating(0);
  const r=await api('post',{message:msg,rating}).catch(()=>({ok:false}));setBusy(false);
  if(r.ok){flash(t.thanks);sigRef.current='';load()}else{setItems(prev=>prev.filter(i=>i.id!==temp.id));setTotal(t=>Math.max(0,t-1));setMessage(msg);flash(t.error)}};
 const react=(item,emoji)=>{setPickerFor(null);act('react',{id:item.id,emoji},items.map(i=>{if(i.id!==item.id)return i;const counts={...i.reactionCounts};let total=i.reactionTotal;if(i.myReaction){counts[i.myReaction]--;total--}let mine=null;if(i.myReaction!==emoji){counts[emoji]=(counts[emoji]||0)+1;total++;mine=emoji}return{...i,reactionCounts:counts,reactionTotal:total,myReaction:mine}}))};
 const confirmDelete=async()=>{const p=pendingDelete;setPendingDelete(null);await act(p.kind==='post'?'delete':'deleteReply',{id:p.id,replyId:p.replyId})};
 return(<section className="fb-section" aria-label={t.title}>
  {!hideHeader&&<div className="fb-head-block"><p className="fb-tag">{t.tag}</p><h2 className="fb-title">{t.title}</h2><div className="fb-title-rule" aria-hidden="true"><span/></div><p className="fb-sub">{t.sub}</p></div>}
  <div className="fb-card fb-composer">
   {viewer.loggedIn?(<>
    <div className="fb-me"><button type="button" className="fb-me-btn" onClick={()=>setProfileOpen(!profileOpen)}><Avatar name={viewer.name} picture={viewer.picture} admin={viewer.isAdmin}/><span className="fb-name-inline">{viewer.name}{viewer.isAdmin&&<BlueTick/>}</span><small>{viewer.postCount} {t.posts}</small></button>
    {profileOpen&&<div className="fb-profile"><strong>{t.profile}</strong><span>{viewer.postCount} {t.yourPosts}</span>
     {viewer.google?(<>{viewer.email&&<span className="fb-email">{viewer.email}</span>}
     <button type="button" onClick={()=>{window.location.href='/api/auth/logout?return_to='+encodeURIComponent(window.location.pathname)}}>{t.logout}</button></>)
     :(<><span className="fb-name-row"><input value={nameInput} maxLength={60} onChange={e=>setNameInput(e.target.value)} placeholder={t.namePh}/><button type="button" onClick={saveName}>{t.switchAccount}</button></span>
     <button type="button" onClick={()=>{try{localStorage.removeItem(NAME_KEY)}catch{};setNameInput('');setProfileOpen(false);load()}}>{t.logout}</button></>)}</div>}
    </div>
    <form onSubmit={post}><textarea value={message} maxLength={MAX_MESSAGE} onChange={e=>setMessage(e.target.value)} placeholder={t.placeholder} rows={3}/>
    <div className="fb-composer-row"><span className="fb-rate">{t.rate} <Stars value={rating} onRate={setRating} rateLabel={t.rate}/></span>
    <button className="btn btn-blue fb-post-btn" disabled={busy||message.trim().length<2}>{t.post}</button></div></form>
   </>):(<div className="fb-signin"><p>{t.signInHint}</p>{viewer.google
     ?<a className="fb-google-btn" href={'/api/auth/google/login?return_to='+encodeURIComponent(typeof window!=='undefined'?window.location.pathname:'/feedback')}><GoogleG/>{t.google}</a>
     :<span className="fb-name-row"><input value={nameInput} maxLength={60} onChange={e=>setNameInput(e.target.value)} placeholder={t.namePh} onKeyDown={e=>e.key==='Enter'&&saveName()}/><button type="button" className="btn btn-blue" onClick={saveName}>{t.save}</button></span>}</div>)}
  </div>
  <div className="fb-sort" role="tablist"><button type="button" className={sort==='newest'?'on':''} onClick={()=>changeSort('newest')}>{t.newest}</button><button type="button" className={sort==='top'?'on':''} onClick={()=>changeSort('top')}>{t.top}</button><span>{total} {t.posts}</span></div>
  {sorted.length===0?<p className="fb-empty">{t.empty}</p>:sorted.map(item=>(<article className="fb-card fb-item" key={item.id}>
   <div className="fb-head"><Avatar name={item.name} picture={item.picture} admin={item.authorAdmin}/><div className="fb-head-main"><strong className="fb-name fb-name-inline"><span className="fb-name-text">{item.name}</span>{item.authorAdmin&&<BlueTick/>}</strong><small className="fb-meta"><span>{timeAgo(item.createdAt,si)}</span>{item.rating>0&&<span className="fb-head-stars"><Stars value={item.rating}/></span>}{item.pinned&&<span className="fb-pin">📌 {t.pinned}</span>}</small></div>
   {viewer.isAdmin&&<button type="button" className="fb-del" onClick={()=>act('pin',{id:item.id})}>{item.pinned?'Unpin':'Pin'}</button>}{(item.canEdit||viewer.isAdmin)&&<button type="button" className="fb-del" onClick={()=>{setEditFor(editFor===item.id?null:item.id);setEditText(item.message);setEditRating(item.rating||0)}}>{t.edit}</button>}{item.canDelete&&<button type="button" className="fb-del" onClick={()=>setPendingDelete({kind:'post',id:item.id})}>{t.delete}</button>}</div>
   {editFor===item.id?<form className="fb-edit-form" onSubmit={async e=>{e.preventDefault();if(editText.trim().length<2)return;const r=await act('edit',{id:item.id,message:editText.trim().slice(0,MAX_MESSAGE),rating:editRating});if(r.ok){setEditFor(null);flash(t.edited)}}}><textarea value={editText} maxLength={MAX_MESSAGE} onChange={e=>setEditText(e.target.value)} rows={3}/><div className="fb-composer-row"><span className="fb-rate">{t.rate} <Stars value={editRating} onRate={setEditRating} rateLabel={t.rate}/></span><span className="fb-edit-btns"><button type="button" className="btn" onClick={()=>setEditFor(null)}>{t.cancel}</button><button className="btn btn-blue">{t.save}</button></span></div></form>:<p className="fb-msg">{item.message}</p>}
   <div className="fb-actions">
    <span className="fb-react-wrap"><button type="button" className={item.myReaction?'on':''} onClick={()=>viewer.loggedIn?setPickerFor(pickerFor===item.id?null:item.id):flash(t.signInHint)}>{item.myReaction||'👍'} {item.myReaction?t.reacted:t.react}{item.reactionTotal>0?' · '+item.reactionTotal:''}</button>
    {pickerFor===item.id&&<><span className="fb-picker-backdrop" aria-hidden="true" onClick={()=>setPickerFor(null)} onTouchStart={()=>setPickerFor(null)}/><span className="fb-picker" role="menu">{REACTIONS.map((e,idx)=><button key={e} type="button" style={{'--i':idx}} className={item.myReaction===e?'on':''} onClick={()=>react(item,e)}>{e}{item.reactionCounts[e]?' '+item.reactionCounts[e]:''}</button>)}</span></>}</span>
    <button type="button" onClick={()=>{setReplyFor(replyFor===item.id?null:item.id);setOpenThreads(o=>({...o,[item.id]:true}))}}>{t.reply}</button>
    {item.replies.length>0&&<button type="button" onClick={()=>setOpenThreads(o=>({...o,[item.id]:!o[item.id]}))}>{openThreads[item.id]?t.hideReplies:item.replies.length+' '+t.replies}</button>}
   </div>
   {openThreads[item.id]&&<div className="fb-replies">{item.replies.map(r=>(<div className="fb-reply" key={r.id}><Avatar name={r.name} picture={r.picture} admin={r.authorAdmin}/><div><strong className="fb-name-inline">{r.name}{r.authorAdmin&&<BlueTick/>}</strong> <small>{timeAgo(r.createdAt,si)}</small>{editReplyFor===r.id?<form className="fb-reply-form" onSubmit={async e=>{e.preventDefault();if(!editReplyText.trim())return;const res=await act('editReply',{id:item.id,replyId:r.id,text:editReplyText.trim().slice(0,MAX_REPLY)});if(res.ok){setEditReplyFor(null);flash(t.edited)}}}><input value={editReplyText} maxLength={MAX_REPLY} onChange={e=>setEditReplyText(e.target.value)}/><button className="btn btn-blue">{t.save}</button></form>:<p>{r.text}</p>}
    <span className="fb-reply-actions"><button type="button" className={r.likedByMe?'on':''} onClick={()=>viewer.loggedIn?act('likeReply',{id:item.id,replyId:r.id}):flash(t.signInHint)}>{t.like}{r.likeCount>0?' · '+r.likeCount:''}</button>
    {(r.canEdit||viewer.isAdmin)&&<button type="button" onClick={()=>{setEditReplyFor(editReplyFor===r.id?null:r.id);setEditReplyText(r.text)}}>{t.edit}</button>}{r.canDelete&&<button type="button" onClick={()=>setPendingDelete({kind:'reply',id:item.id,replyId:r.id})}>{t.delete}</button>}</span></div></div>))}
   {replyFor===item.id&&(viewer.loggedIn?<form className="fb-reply-form" onSubmit={async e=>{e.preventDefault();if(!replyText.trim())return;const r=await act('reply',{id:item.id,text:replyText.trim().slice(0,MAX_REPLY)});if(r.ok){setReplyText('');setReplyFor(null)}}}><input value={replyText} maxLength={MAX_REPLY} onChange={e=>setReplyText(e.target.value)} placeholder={t.replyPh}/><button className="btn btn-blue">{t.reply}</button></form>:<p className="fb-hint">{t.signInHint}</p>)}
   </div>}
  </article>))}
  {hasMore&&<button type="button" className="btn fb-more" disabled={loadingMore} onClick={loadMore}>{loadingMore?'…':t.showMore}</button>}
  {pendingDelete&&<div className="fb-modal" role="dialog" aria-modal="true"><div className="fb-modal-box"><h3>{pendingDelete.kind==='post'?t.delPostTitle:t.delReplyTitle}</h3><p>{pendingDelete.kind==='post'?t.delPostMsg:t.delReplyMsg}</p><div><button type="button" onClick={()=>setPendingDelete(null)}>{t.cancel}</button><button type="button" className="danger" onClick={confirmDelete}>{t.delete}</button></div></div></div>}
  {notice&&<div className="fb-toast" role="status" aria-live="polite"><span className="fb-toast-icon">✓</span>{notice}</div>}
 </section>)}
