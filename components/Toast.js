'use client';
const ICONS={
 success:<path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>,
 error:<><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/></>,
 warning:<><path d="M12 7v6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/><circle cx="12" cy="16.6" r="1.35" fill="currentColor"/></>,
 info:<><circle cx="12" cy="8" r="1.45" fill="currentColor"/><path d="M12 11.5V17" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/></>
};
export function ToastIcon({type='info'}){return <span className="site-toast-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15">{ICONS[type]||ICONS.info}</svg></span>}
export default function Toast({notice,onClose}){
 if(!notice||!notice.text)return null;
 const type=['success','error','warning','info'].includes(notice.type)?notice.type:'info';
 return <div className={`site-toast site-toast-${type}`} role={type==='error'?'alert':'status'} aria-live={type==='error'?'assertive':'polite'}>
  <ToastIcon type={type}/><span className="site-toast-text">{notice.text}</span>
  {onClose&&<button type="button" className="site-toast-close" aria-label="Close" onClick={onClose}>×</button>}
 </div>;
}
export function Notice({type='info',children}){return <p className={`site-notice site-notice-${type}`} role={type==='error'?'alert':'status'}><ToastIcon type={type}/><span>{children}</span></p>}
