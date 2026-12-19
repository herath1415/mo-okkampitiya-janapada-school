'use client';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useLang} from './Shell';
// Adapted from Website-N-TECH app/components/feedback/FeedbackSection.tsx:
// same logic (rating, reactions, replies, reply likes, own-delete 12h,
// pinned first, newest/top sort, 10-per-page show-more, 8s refresh,
// localStorage cache, optimistic reactions, profile + post count).
// Identity is a saved name + device id (school site is a static Worker,
// no Google OAuth client for this domain); data lives in its own KV store.
const REACTIONS=['👍','❤️','🙏','😲','😢','😡'];
const MAX_MESSAGE=1000,MAX_REPLY=500,PAGE_SIZE=10,REFRESH_MS=8000;
const CACHE_KEY='janapada_feedback_cache_v2',ID_KEY='janapada_feedback_id',NAME_KEY='janapada_feedback_name';
const T={
en:{tag:'JANAPADA SCHOOL COMMUNITY',title:'Feedback',sub:'Share your thoughts about our school and your experience with us.',namePh:'Your name',signInHint:'Enter your name to post, react and reply.',placeholder:'Write your feedback…',rate:'Rate',post:'Post feedback',react:'React',reacted:'Reacted',reply:'Reply',replyPh:'Write a reply…',like:'Like',replies:'replies',hideReplies:'Hide replies',showMore:'Show more',newest:'Newest',top:'Most reacted',pinned:'Pinned',delete:'Delete',empty:'No feedback yet. Be the first to share!',thanks:'Thanks! Your feedback is posted.',error:'Something went wrong. Please try again.',posts:'posts',profile:'Your profile',yourPosts:'posts by you',switchAccount:'Change name',logout:'Log out',cancel:'Cancel',delPostTitle:'Delete this post?',delPostMsg:'This post and all its replies will be removed permanently.',delReplyTitle:'Delete this reply?',delReplyMsg:'This reply will be removed permanently.',save:'Save'},
si:{tag:'ජනපද විද්‍යාල ප්‍රජාව',title:'අදහස් (Feedback)',sub:'අපගේ පාසල සහ ඔබේ අත්දැකීම ගැන ඔබේ අදහස් බෙදාගන්න.',namePh:'ඔබේ නම',signInHint:'පළ කිරීමට, react කිරීමට හෝ reply කිරීමට ඔබේ නම දාන්න.',placeholder:'ඔබේ අදහස ලියන්න…',rate:'ශ්‍රේණිය',post:'අදහස පළ කරන්න',react:'React',reacted:'React කළා',reply:'Reply',replyPh:'Reply එකක් ලියන්න…',like:'Like',replies:'replies',hideReplies:'replies සඟවන්න',showMore:'තවත් පෙන්වන්න',newest:'නවතම',top:'වැඩිම react',pinned:'Pinned',delete:'මකන්න',empty:'තවම අදහස් නැහැ. පළමුවැන්නා ඔබ වන්න!',thanks:'ස්තූතියි! ඔබේ අදහස පළ වුණා.',error:'යමක් වැරදී ගියා. නැවත උත්සාහ කරන්න.',posts:'පළකිරීම්',profile:'ඔබේ profile',yourPosts:'ඔබ දාපු posts',switchAccount:'නම මාරු කරන්න',logout:'Log out',cancel:'අවලංගු කරන්න',delPostTitle:'මෙම අදහස මකන්නද?',delPostMsg:'මෙම අදහසත්, එහි replies සියල්ලත් ස්ථිරවම ඉවත් වේ.',delReplyTitle:'මෙම reply එක මකන්නද?',delReplyMsg:'මෙම reply එක ස්ථිරවම ඉවත් වේ.',save:'සුරකින්න'}};
function timeAgo(ts,si){const s=Math.max(1,Math.floor((Date.now()-ts)/1000));if(s<60)return si?'දැන්':'now';const m=Math.floor(s/60);if(m<60)return m+(si?' විනාඩි':'m');const h=Math.floor(m/60);if(h<24)return h+(si?' පැය':'h');const d=Math.floor(h/24);if(d<30)return d+(si?' දින':'d');return new Date(ts).toLocaleDateString()}
function identity(){try{let id=localStorage.getItem(ID_KEY);if(!id){id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random());localStorage.setItem(ID_KEY,id)}return{id,name:localStorage.getItem(NAME_KEY)||''}}catch{return{id:'guest',name:''}}}
async function api(action,payload){const{id,name}=identity();const r=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,deviceId:id,name,...payload})});return r.json()}
function Avatar({name}){return <span className="fb-avatar" aria-hidden="true">{(name||'?').trim().charAt(0).toUpperCase()}</span>}
function Stars({value,onRate,rateLabel}){const[hover,setHover]=useState(0);return <span className="fb-stars" role={onRate?'radiogroup':undefined} aria-label={rateLabel}>{[1,2,3,4,5].map(n=><button key={n} type="button" disabled={!onRate} className={(hover||value)>=n?'on':''} onMouseEnter={()=>onRate&&setHover(n)} onMouseLeave={()=>setHover(0)} onClick={()=>onRate&&onRate(n)} aria-label={n+'★'}>★</button>)}</span>}
export default function FeedbackSection(){
 const{lang}=useLang();const t=T[lang]||T.en;const si=lang==='si';
 const[items,setItems]=useState([]);const[viewer,setViewer]=useState({loggedIn:false,name:'',postCount:0});
 const[sort,setSort]=useState('newest');const[total,setTotal]=useState(0);const[nextCursor,setNextCursor]=useState(null);const[hasMore,setHasMore]=useState(false);const[loadingMore,setLoadingMore]=useState(false);const expanded=useRef(false);
 const[pickerFor,setPickerFor]=useState(null);const[openThreads,setOpenThreads]=useState({});
 const[replyFor,setReplyFor]=useState(null);const[replyText,setReplyText]=useState('');
 const[message,setMessage]=useState('');const[rating,setRating]=useState(0);
 const[nameInput,setNameInput]=useState('');const[profileOpen,setProfileOpen]=useState(false);
 const[pendingDelete,setPendingDelete]=useState(null);const[notice,setNotice]=useState('');const[busy,setBusy]=useState(false);
 const timer=useRef(null);
 const load=useCallback(async()=>{try{const r=await api('list',{sort,limit:PAGE_SIZE});if(r.ok){setViewer(r.viewer);setTotal(r.total??r.items.length);
   if(expanded.current){setItems(prev=>{const ids=new Set(r.items.map(i=>i.id));return[...r.items,...prev.filter(i=>!ids.has(i.id))]})}
   else{setItems(r.items);setNextCursor(r.nextCursor);setHasMore(!!r.hasMore)}
   try{localStorage.setItem(CACHE_KEY,JSON.stringify({items:r.items,viewer:r.viewer,total:r.total}))}catch{}}}catch{}},[sort]);
 const loadMore=async()=>{if(loadingMore||!hasMore||!nextCursor)return;setLoadingMore(true);expanded.current=true;
  try{const r=await api('list',{sort,limit:PAGE_SIZE,cursor:nextCursor});if(r.ok){setItems(prev=>{const ids=new Set(prev.map(i=>i.id));return[...prev,...r.items.filter(i=>!ids.has(i.id))]});setNextCursor(r.nextCursor);setHasMore(!!r.hasMore);setTotal(r.total??total)}}catch{}setLoadingMore(false)};
 const changeSort=v=>{if(v===sort)return;expanded.current=false;setItems([]);setNextCursor(null);setHasMore(false);setSort(v)};
 useEffect(()=>{try{const c=JSON.parse(localStorage.getItem(CACHE_KEY)||'null');if(c){setItems(c.items||[]);setViewer(c.viewer||viewer);setTotal(c.total??(c.items||[]).length)}}catch{};setNameInput(identity().name);load();
  timer.current=setInterval(()=>{if(!document.hidden)load()},REFRESH_MS);return()=>clearInterval(timer.current)},[load]);
 const flash=m=>{setNotice(m);setTimeout(()=>setNotice(''),3500)};
 const saveName=()=>{const n=nameInput.trim().slice(0,60);if(n.length<2)return;try{localStorage.setItem(NAME_KEY,n)}catch{};load()};
 const sorted=items; // server-side sort + cursor pagination (10 per page)
 const act=async(action,payload,optimistic)=>{if(optimistic)setItems(optimistic);const r=await api(action,payload).catch(()=>({ok:false}));if(!r.ok)flash(t.error);await load();return r};
 const post=async e=>{e.preventDefault();if(message.trim().length<2||busy)return;setBusy(true);const r=await act('post',{message:message.trim().slice(0,MAX_MESSAGE),rating});setBusy(false);if(r.ok){setMessage('');setRating(0);flash(t.thanks)}};
 const react=(item,emoji)=>{setPickerFor(null);act('react',{id:item.id,emoji},items.map(i=>{if(i.id!==item.id)return i;const counts={...i.reactionCounts};let total=i.reactionTotal;if(i.myReaction){counts[i.myReaction]--;total--}let mine=null;if(i.myReaction!==emoji){counts[emoji]=(counts[emoji]||0)+1;total++;mine=emoji}return{...i,reactionCounts:counts,reactionTotal:total,myReaction:mine}}))};
 const confirmDelete=async()=>{const p=pendingDelete;setPendingDelete(null);await act(p.kind==='post'?'delete':'deleteReply',{id:p.id,replyId:p.replyId})};
 return(<section className="fb-section" aria-label={t.title}>
  <p className="fb-tag">{t.tag}</p><h2 className="fb-title">{t.title}</h2><p className="fb-sub">{t.sub}</p>
  <div className="fb-card fb-composer">
   {viewer.loggedIn?(<>
    <div className="fb-me"><button type="button" className="fb-me-btn" onClick={()=>setProfileOpen(!profileOpen)}><Avatar name={viewer.name}/><span>{viewer.name}</span><small>{viewer.postCount} {t.posts}</small></button>
    {profileOpen&&<div className="fb-profile"><strong>{t.profile}</strong><span>{viewer.postCount} {t.yourPosts}</span>
     <span className="fb-name-row"><input value={nameInput} maxLength={60} onChange={e=>setNameInput(e.target.value)} placeholder={t.namePh}/><button type="button" onClick={saveName}>{t.switchAccount}</button></span>
     <button type="button" onClick={()=>{try{localStorage.removeItem(NAME_KEY)}catch{};setNameInput('');setProfileOpen(false);load()}}>{t.logout}</button></div>}
    </div>
    <form onSubmit={post}><textarea value={message} maxLength={MAX_MESSAGE} onChange={e=>setMessage(e.target.value)} placeholder={t.placeholder} rows={3}/>
    <div className="fb-composer-row"><span className="fb-rate">{t.rate} <Stars value={rating} onRate={setRating} rateLabel={t.rate}/></span>
    <button className="btn btn-blue fb-post-btn" disabled={busy||message.trim().length<2}>{t.post}</button></div></form>
   </>):(<div className="fb-signin"><p>{t.signInHint}</p><span className="fb-name-row"><input value={nameInput} maxLength={60} onChange={e=>setNameInput(e.target.value)} placeholder={t.namePh} onKeyDown={e=>e.key==='Enter'&&saveName()}/><button type="button" className="btn btn-blue" onClick={saveName}>{t.save}</button></span></div>)}
  </div>
  <div className="fb-sort" role="tablist"><button type="button" className={sort==='newest'?'on':''} onClick={()=>changeSort('newest')}>{t.newest}</button><button type="button" className={sort==='top'?'on':''} onClick={()=>changeSort('top')}>{t.top}</button><span>{total} {t.posts}</span></div>
  {sorted.length===0?<p className="fb-empty">{t.empty}</p>:sorted.map(item=>(<article className="fb-card fb-item" key={item.id}>
   <div className="fb-head"><Avatar name={item.name}/><div><strong>{item.name}</strong>{item.pinned&&<span className="fb-pin">📌 {t.pinned}</span>}<small>{timeAgo(item.createdAt,si)}</small></div>
   {item.rating>0&&<Stars value={item.rating}/>}{item.canDelete&&<button type="button" className="fb-del" onClick={()=>setPendingDelete({kind:'post',id:item.id})}>{t.delete}</button>}</div>
   <p className="fb-msg">{item.message}</p>
   <div className="fb-actions">
    <span className="fb-react-wrap"><button type="button" className={item.myReaction?'on':''} onClick={()=>viewer.loggedIn?setPickerFor(pickerFor===item.id?null:item.id):flash(t.signInHint)}>{item.myReaction||'👍'} {item.myReaction?t.reacted:t.react}{item.reactionTotal>0?' · '+item.reactionTotal:''}</button>
    {pickerFor===item.id&&<span className="fb-picker">{REACTIONS.map(e=><button key={e} type="button" onClick={()=>react(item,e)}>{e}{item.reactionCounts[e]?' '+item.reactionCounts[e]:''}</button>)}</span>}</span>
    <button type="button" onClick={()=>{setReplyFor(replyFor===item.id?null:item.id);setOpenThreads(o=>({...o,[item.id]:true}))}}>{t.reply}</button>
    {item.replies.length>0&&<button type="button" onClick={()=>setOpenThreads(o=>({...o,[item.id]:!o[item.id]}))}>{openThreads[item.id]?t.hideReplies:item.replies.length+' '+t.replies}</button>}
   </div>
   {openThreads[item.id]&&<div className="fb-replies">{item.replies.map(r=>(<div className="fb-reply" key={r.id}><Avatar name={r.name}/><div><strong>{r.name}</strong> <small>{timeAgo(r.createdAt,si)}</small><p>{r.text}</p>
    <span className="fb-reply-actions"><button type="button" className={r.likedByMe?'on':''} onClick={()=>viewer.loggedIn?act('likeReply',{id:item.id,replyId:r.id}):flash(t.signInHint)}>{t.like}{r.likeCount>0?' · '+r.likeCount:''}</button>
    {r.canDelete&&<button type="button" onClick={()=>setPendingDelete({kind:'reply',id:item.id,replyId:r.id})}>{t.delete}</button>}</span></div></div>))}
   {replyFor===item.id&&(viewer.loggedIn?<form className="fb-reply-form" onSubmit={async e=>{e.preventDefault();if(!replyText.trim())return;const r=await act('reply',{id:item.id,text:replyText.trim().slice(0,MAX_REPLY)});if(r.ok){setReplyText('');setReplyFor(null)}}}><input value={replyText} maxLength={MAX_REPLY} onChange={e=>setReplyText(e.target.value)} placeholder={t.replyPh}/><button className="btn btn-blue">{t.reply}</button></form>:<p className="fb-hint">{t.signInHint}</p>)}
   </div>}
  </article>))}
  {hasMore&&<button type="button" className="btn fb-more" disabled={loadingMore} onClick={loadMore}>{loadingMore?'…':t.showMore}</button>}
  {pendingDelete&&<div className="fb-modal" role="dialog" aria-modal="true"><div className="fb-modal-box"><h3>{pendingDelete.kind==='post'?t.delPostTitle:t.delReplyTitle}</h3><p>{pendingDelete.kind==='post'?t.delPostMsg:t.delReplyMsg}</p><div><button type="button" onClick={()=>setPendingDelete(null)}>{t.cancel}</button><button type="button" className="danger" onClick={confirmDelete}>{t.delete}</button></div></div></div>}
  {notice&&<div className="fb-toast">{notice}</div>}
 </section>)}
