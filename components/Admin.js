'use client';
import {useCallback,useEffect,useState} from 'react';
import {useLang} from './Shell';
import Toast,{Notice} from './Toast';

const empty={id:'',titleEn:'',titleSi:'',textEn:'',textSi:'',imageUrl:'',linkUrl:'',active:true,sortOrder:0};
export default function AdminPage(){
 const{lang}=useLang();const si=lang==='si';
 const[user,setUser]=useState(undefined);const[ads,setAds]=useState([]);const[form,setForm]=useState(empty);
 const[msg,setMsg]=useState(null);const[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
  const r=await fetch('/api/admin/ads',{credentials:'same-origin',cache:'no-store'});
  const j=await r.json().catch(()=>({}));
  if(r.ok&&Array.isArray(j.ads))setAds(j.ads);else setMsg({text:j.error||'Could not load ads.',type:'error'});
 },[]);
 useEffect(()=>{let live=true;
  fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{
   if(!live)return;const u=j&&j.user?j.user:null;setUser(u);
   if(u&&u.isAdmin)load();
  }).catch(()=>{if(live)setUser(null)});
  return()=>{live=false}},[load]);
 const set=(k,v)=>setForm(f=>({...f,[k]:v}));
 async function act(body,okText){
  setBusy(true);setMsg(null);
  try{
   const r=await fetch('/api/admin/ads',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
   const j=await r.json().catch(()=>({}));
   if(!r.ok||!j.ok)throw new Error(j.error||'Request failed.');
   setMsg({text:okText,type:'success'});await load();return true;
  }catch(e){setMsg({text:e.message||'Request failed.',type:'error'});return false}
  finally{setBusy(false)}
 }
 async function save(e){e.preventDefault();
  if(await act({action:form.id?'update':'create',ad:form},si?'සුරකින ලදී.':'Saved.'))setForm(empty);
 }
 if(user===undefined)return <section className="admin-wrap"><p className="lead">{si?'පරීක්ෂා කරමින්…':'Checking…'}</p></section>;
 if(!user)return(<section className="admin-wrap"><div className="card admin-gate"><h1>Admin</h1>
  <Notice type="info">{si?'මෙම පිටුව පාසල් admin ගිණුම් සඳහා පමණි. කරුණාකර admin Google ගිණුමෙන් ඇතුළු වන්න.':'This page is only for school admin accounts. Please sign in with an admin Google account.'}</Notice>
  <a className="btn btn-blue" href="/api/auth/google/login?return_to=/admin">{si?'Google එකෙන් ඇතුළු වන්න':'Sign in with Google'}</a></div></section>);
 if(!user.isAdmin)return(<section className="admin-wrap"><div className="card admin-gate"><h1>{si?'ප්‍රවේශය නැත':'Access denied'}</h1>
  <Notice type="warning">{si?`${user.email} යනු admin ගිණුමක් නොවේ.`:`${user.email} is not an admin account.`}</Notice>
  <a className="btn btn-blue" href="/api/auth/logout?return_to=/admin">{si?'වෙනත් ගිණුමකින් ඇතුළු වන්න':'Sign in with another account'}</a></div></section>);
 return(<section className="admin-wrap">
  <div className="admin-head"><div><h1>Admin · {si?'නිවේදන / Ads':'Announcements / Ads'}</h1><p>{user.email}</p></div>
  <a className="btn admin-logout" href="/api/auth/logout?return_to=/admin">Logout</a></div>
  <Toast notice={msg} onClose={()=>setMsg(null)}/>
  <form className="card admin-form" onSubmit={save}>
   <h2>{form.id?(si?'නිවේදනය සංස්කරණය කරන්න':'Edit announcement'):(si?'අලුත් නිවේදනයක් දාන්න':'Add announcement')}</h2>
   <div className="admin-grid">
    <label>Title (English)<input value={form.titleEn} onChange={e=>set('titleEn',e.target.value)} maxLength={140}/></label>
    <label>මාතෘකාව (සිංහල)<input value={form.titleSi} onChange={e=>set('titleSi',e.target.value)} maxLength={140}/></label>
    <label>Text (English)<textarea rows={3} value={form.textEn} onChange={e=>set('textEn',e.target.value)} maxLength={500}/></label>
    <label>විස්තරය (සිංහල)<textarea rows={3} value={form.textSi} onChange={e=>set('textSi',e.target.value)} maxLength={500}/></label>
    <label>Image URL<input value={form.imageUrl} onChange={e=>set('imageUrl',e.target.value)} placeholder="/images/festival-tie-v7-640.webp" maxLength={600}/></label>
    <label>Link URL<input value={form.linkUrl} onChange={e=>set('linkUrl',e.target.value)} placeholder="/news" maxLength={600}/></label>
    <label>{si?'පිළිවෙළ (Order)':'Order'}<input type="number" value={form.sortOrder} onChange={e=>set('sortOrder',e.target.value)}/></label>
    <label className="admin-check"><input type="checkbox" checked={!!form.active} onChange={e=>set('active',e.target.checked)}/> {si?'මුල් පිටුවේ පෙන්වන්න (Active)':'Show on home (Active)'}</label>
   </div>
   <div className="admin-actions"><button className="btn btn-blue" disabled={busy} type="submit">{busy?'…':(si?'සුරකින්න':'Save')}</button>
   {form.id&&<button className="btn admin-plain" type="button" onClick={()=>setForm(empty)}>{si?'අවලංගු කරන්න':'Cancel'}</button>}</div>
  </form>
  <h2 className="admin-list-title">{si?'දැනට ඇති නිවේදන':'Current announcements'} ({ads.length})</h2>
  <div className="admin-list">{ads.map(a=>(
   <article className="card admin-item" key={a.id}>
    {a.imageUrl&&<img src={a.imageUrl} alt="" loading="lazy"/>}
    <div className="admin-item-body"><strong>{a.titleEn||a.titleSi}</strong>
     {(a.textEn||a.textSi)&&<p>{a.textEn||a.textSi}</p>}
     <span className={a.active?'admin-on':'admin-off'}>{a.active?'Active':'Hidden'} · Order {a.sortOrder}</span></div>
    <div className="admin-item-btns">
     <button type="button" disabled={busy} onClick={()=>{setForm({...empty,...a});window.scrollTo({top:0,behavior:'smooth'})}}>{si?'සංස්කරණය':'Edit'}</button>
     <button type="button" disabled={busy} onClick={()=>act({action:'update',ad:{...a,active:!a.active}},si?'සුරකින ලදී.':'Saved.')}>{a.active?(si?'සඟවන්න':'Hide'):(si?'පෙන්වන්න':'Show')}</button>
     <button type="button" className="danger" disabled={busy} onClick={()=>{if(window.confirm(si?'මෙම නිවේදනය මකා දමන්නද?':'Delete this announcement?'))act({action:'delete',id:a.id},si?'මකා දමන ලදී.':'Deleted.')}}>{si?'මකන්න':'Delete'}</button>
    </div>
   </article>))}
   {!ads.length&&<p className="lead">{si?'තවම නිවේදන නැත.':'No announcements yet.'}</p>}
  </div>
 </section>);
}
