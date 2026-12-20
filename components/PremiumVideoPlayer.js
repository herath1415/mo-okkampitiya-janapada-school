'use client';
/* Adapted from Maligavila PremiumVideoPlayer.tsx (custom controls, tap layer,
   double-tap seek, moving watermark, auto-hide controls, seek bar, volume,
   fullscreen + landscape lock) — ported to plain JS + YouTube IFrame API.
   Controls use original YouTube-style SVG icons; native YouTube title/share/
   branding stay covered by top/bottom gradients. No muted autoplay and no
   "tap for sound" pill: playback starts with sound from the user's tap.
   Watermark: janapadaschool.lk (tiny, moving). */
import {useCallback,useEffect,useRef,useState} from 'react';
let ytPromise=null;
function loadYT(){if(window.YT&&window.YT.Player)return Promise.resolve(window.YT);if(ytPromise)return ytPromise;ytPromise=new Promise(res=>{const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{if(prev)prev();res(window.YT)};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)});return ytPromise}
const fmt=t=>{if(!t||isNaN(t))return'0:00';t=Math.floor(t);const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;const mm=h?String(m).padStart(2,'0'):String(m);return(h?h+':':'')+mm+':'+String(s).padStart(2,'0')};
const I={
 play:<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72c0 .8.87 1.3 1.56.88l10.5-6.86a1.03 1.03 0 0 0 0-1.76L9.56 4.26A1.03 1.03 0 0 0 8 5.14z"/></svg>,
 pause:<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>,
 vol:<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M4 9.5v5h3.8L13 19V5L7.8 9.5H4z"/><path d="M15.6 8.6a4.6 4.6 0 0 1 0 6.8l-1-1.1a3.2 3.2 0 0 0 0-4.6l1-1.1zM18 6a8 8 0 0 1 0 12l-1-1.1a6.6 6.6 0 0 0 0-9.8L18 6z"/></svg>,
 mute:<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M4 9.5v5h3.8L13 19V5L7.8 9.5H4z"/><path d="M16 9.2l5 5.6-1.2 1-5-5.6 1.2-1zM20 9.2l1.2 1-5 5.6-1.2-1 5-5.6z" transform="translate(-1.2 0)"/></svg>,
 full:<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M4 9V4h5v2H6v3H4zm11-5h5v5h-2V6h-3V4zM4 15h2v3h3v2H4v-5zm14 0h2v5h-5v-2h3v-3z"/></svg>,
 gear:<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94L14.4 2.81c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>,
 exitFull:<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M9 4v5H4V7h3V4h2zm11 5h-5V4h2v3h3v2zM9 20H7v-3H4v-2h5v5zm11-5v2h-3v3h-2v-5h5z"/></svg>,
};
export default function PremiumVideoPlayer({videoId,title,nextLesson,nextLabel,replayLabel,onNext,startAt=0,onProgress}){
 const[playing,setPlaying]=useState(false);const[muted,setMuted]=useState(false);const[ended,setEnded]=useState(false);const[started,setStarted]=useState(false);
 const[volume,setVolume]=useState(80);const[ready,setReady]=useState(false);
 const[time,setTime]=useState(startAt||0);const[duration,setDuration]=useState(0);
 const[controls,setControls]=useState(true);const[buffering,setBuffering]=useState(false);const[loader,setLoader]=useState(false);const[skip,setSkip]=useState(null);const[mask,setMask]=useState(false);const maskTimer=useRef(null);const[qCover,setQCover]=useState(null);const qCoverRef=useRef(null);const qTimers=useRef([]);const skipTotal=useRef(0);const skipTimer=useRef(null);
 const[isFull,setIsFull]=useState(false);const[scrub,setScrub]=useState(null);
 const[quality,setQuality]=useState('hd1080');const[actualQuality,setActualQuality]=useState('');const[speed,setSpeed]=useState(1);const[menu,setMenu]=useState(null);const qualityRef=useRef('hd1080');const speedRef=useRef(1);const menuRef=useRef(null);menuRef.current=menu;const controlsRef=useRef(true);
 const stageRef=useRef(null);const lastFit=useRef({w:0,h:0,s:0});const fitRef=useRef(null);const scrollSave=useRef(null);
 /* YouTube caps quality by the iframe's layout size: a phone-width (~360px)
    iframe gets stuck at 360p even when 1080p is requested (setPlaybackQuality
    and vq are ignored by modern YouTube). So render the iframe on a large
    internal stage sized for the selected quality (1920px wide for Full HD)
    and CSS-scale it down to fit the container. YT sees a 1920x1080 player
    and selects HD/Full HD; bandwidth can still cap it, which the menu shows
    honestly via actualQuality. Stage height adds top/bottom bands so YT
    title/share chrome stays cropped outside the visible 16:9 window. */
 const STAGE_W={tiny:256,small:426,medium:640,large:854,hd720:1280,hd1080:1920,default:1920};
 const stageW=STAGE_W[quality]||1920;const stageH=Math.round(stageW*9/16)+Math.round(stageW/6);
 const[wm,setWm]=useState({top:'15%',left:'15%'});
 const playerRef=useRef(null);const boxRef=useRef(null);const mountRef=useRef(null);
 const hideRef=useRef(null);const scrubRef=useRef(null);const pendingPlay=useRef(false);const lastTap=useRef(0);const tapTimer=useRef(null);const playingRef=useRef(false);
 playingRef.current=playing;const progRef=useRef(onProgress);progRef.current=onProgress;const lastSave=useRef(0);const startRef=useRef(startAt||0);
 /* Beautiful loading only when really buffering: show after 350ms so an
    instant skip/seek/refresh never flashes a spinner over playing video. */
 useEffect(()=>{if(!buffering){setLoader(false);return}const t=setTimeout(()=>setLoader(true),350);return()=>clearTimeout(t)},[buffering]);
 const clearQTimers=()=>{qTimers.current.forEach(clearTimeout);qTimers.current=[]};
 const fadeQCover=()=>{if(!qCoverRef.current)return;clearQTimers();qCoverRef.current='leaving';setQCover('leaving');qTimers.current.push(setTimeout(()=>{qCoverRef.current=null;setQCover(null)},520))};
 const showQCover=()=>{clearQTimers();qCoverRef.current='show';setQCover('show');qTimers.current.push(setTimeout(()=>fadeQCover(),9000))};
 useEffect(()=>{const i=setInterval(()=>{if(document.hidden)return;setWm({top:(Math.floor(Math.random()*70)+10)+'%',left:(Math.floor(Math.random()*60)+10)+'%'})},4500);return()=>clearInterval(i)},[]);
 /* Stabilized fit (2026-12-20 shaking fix): transform applied directly via
    ref (no React state / re-render), rAF-debounced, and ignored when the box
    changed by <=2px (mobile URL-bar show/hide fires resize storms that made
    the whole page flicker/shake until touch). Fullscreen = big change, applied. */
 useEffect(()=>{const el=boxRef.current;if(!el)return;let raf=0;
  const apply=()=>{raf=0;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
   const sc=Math.max(r.width/stageW,r.height/(stageW*9/16));
   const L=lastFit.current;
   if(Math.abs(r.width-L.w)<=2&&Math.abs(r.height-L.h)<=2&&Math.abs(sc-L.s)<0.002)return;
   lastFit.current={w:r.width,h:r.height,s:sc};
   if(stageRef.current)stageRef.current.style.transform=`translate(-50%,-50%) scale(${sc})`};
  const fit=()=>{if(!raf)raf=requestAnimationFrame(apply)};
  fitRef.current=(force)=>{if(force)lastFit.current={w:0,h:0,s:0};fit()};
  apply();let ro=null;try{ro=new ResizeObserver(()=>{if(!document.hidden)fit()});ro.observe(el)}catch(_){window.addEventListener('resize',fit)}
  /* Return-from-another-app fix: while hidden, ignore resize storms and
     pause CSS animations (vl-hidden); on visible/pageshow/focus refit
     ONCE after layout settles (only if size actually changed >2px, via
     apply()'s guard) instead of repainting repeatedly = no shaking. */
  let settle=0;const onVis=()=>{el.classList.toggle('vl-hidden',document.hidden);
   if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;clearTimeout(settle);return}
   clearTimeout(settle);settle=setTimeout(()=>{requestAnimationFrame(apply)},140)};
  const onShow=()=>{if(document.hidden)return;clearTimeout(settle);settle=setTimeout(()=>{requestAnimationFrame(apply)},140)};
  document.addEventListener('visibilitychange',onVis);window.addEventListener('pageshow',onShow);window.addEventListener('focus',onShow);
  return()=>{if(raf)cancelAnimationFrame(raf);clearTimeout(settle);document.removeEventListener('visibilitychange',onVis);window.removeEventListener('pageshow',onShow);window.removeEventListener('focus',onShow);if(ro)ro.disconnect();else window.removeEventListener('resize',fit)}},[stageW]);
 useEffect(()=>{const save=()=>{const p=playerRef.current;if(p&&p.getCurrentTime&&progRef.current){try{const t=p.getCurrentTime()||0;if(t>3)progRef.current(t)}catch(_){}}};window.addEventListener('beforeunload',save);document.addEventListener('visibilitychange',save);return()=>{window.removeEventListener('beforeunload',save);document.removeEventListener('visibilitychange',save);save()}},[]);
 useEffect(()=>{const f=()=>{const full=!!(document.fullscreenElement||document.webkitFullscreenElement);setIsFull(full);
   /* Fullscreen exit restore: orientation unlock, scroll back to where the
      user was, and force stage refit repeatedly while layout settles
      (exit animation + rotation) so player never stays black/small. */
   if(!full){try{screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock()}catch(_){}
    const restore=()=>{if(scrollSave.current!==null){window.scrollTo(0,scrollSave.current)}if(fitRef.current)fitRef.current(true)};
    requestAnimationFrame(restore);[60,250,600,1100].forEach(ms=>setTimeout(restore,ms));
    setTimeout(()=>{scrollSave.current=null},1300)}
   else if(fitRef.current){[60,300,700].forEach(ms=>setTimeout(()=>fitRef.current&&fitRef.current(true),ms))}};
  document.addEventListener('fullscreenchange',f);document.addEventListener('webkitfullscreenchange',f);
  return()=>{document.removeEventListener('fullscreenchange',f);document.removeEventListener('webkitfullscreenchange',f)}},[]);
 useEffect(()=>{let dead=false;setReady(false);setBuffering(false);setTime(startRef.current||0);setDuration(0);
  setPlaying(false);setEnded(false);setMuted(false);setControls(true);setStarted(false);setMenu(null);clearQTimers();qCoverRef.current=null;setQCover(null);clearTimeout(maskTimer.current);setMask(false);skipTotal.current=0;
  loadYT().then(YT=>{if(dead||!mountRef.current)return;mountRef.current.innerHTML='';const el=document.createElement('div');mountRef.current.appendChild(el);
   playerRef.current=new YT.Player(el,{videoId,width:'100%',height:'100%',playerVars:{autoplay:0,controls:0,rel:0,modestbranding:1,playsinline:1,disablekb:1,fs:0,iv_load_policy:3,vq:qualityRef.current,start:Math.floor(startRef.current||0),origin:window.location.origin},
    events:{onReady:e=>{try{const fr=e.target.getIframe&&e.target.getIframe();if(fr){fr.setAttribute('allowfullscreen','');fr.setAttribute('webkitallowfullscreen','');fr.setAttribute('mozallowfullscreen','');fr.setAttribute('allow','accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen')}}catch(_){}
     setReady(true);setDuration(e.target.getDuration()||0);if(startRef.current>3){try{e.target.cueVideoById({videoId,startSeconds:startRef.current,suggestedQuality:qualityRef.current})}catch(_){}}try{e.target.setPlaybackQuality(qualityRef.current)}catch(_){} try{e.target.setPlaybackRate(speedRef.current)}catch(_){} try{e.target.unMute();e.target.setVolume(80)}catch(_){} if(pendingPlay.current){pendingPlay.current=false;try{e.target.loadVideoById({videoId,startSeconds:startRef.current||0,suggestedQuality:qualityRef.current})}catch(_){}}},
     onStateChange:e=>{try{const t=e.target.getCurrentTime()||0;if((e.data===2||e.data===0)&&progRef.current)progRef.current(e.data===0?0:t)}catch(_){} setPlaying(e.data===1);setBuffering(e.data===3);setEnded(e.data===0);
      if(e.data===1){setStarted(true);setBuffering(false);if(qCoverRef.current==='show'){clearQTimers();qTimers.current.push(setTimeout(()=>fadeQCover(),950))}try{setDuration(playerRef.current.getDuration()||0)}catch(_){}}
      if(e.data===2||e.data===5||e.data===-1||e.data===0)setBuffering(false)},onPlaybackQualityChange:e=>{if(e.data)setActualQuality(e.data)}}})}).catch(()=>{});
  const tick=setInterval(()=>{if(document.hidden||scrubRef.current!==null)return;const p=playerRef.current;if(p&&p.getCurrentTime){try{const t=p.getCurrentTime()||0,d=p.getDuration()||0;let pst=-1;try{pst=p.getPlayerState()}catch(_){} if(pst===1)setTime(prev=>Math.abs(prev-t)>0.35?t:prev);try{const aq=p.getPlaybackQuality&&p.getPlaybackQuality();if(aq)setActualQuality(prev=>prev===aq?prev:aq)}catch(_){}if(progRef.current&&Date.now()-lastSave.current>5000&&t>3){lastSave.current=Date.now();progRef.current(t)} if(d>30&&t>=d-0.4&&p.getPlayerState&&p.getPlayerState()===1){p.pauseVideo();setPlaying(false);setEnded(true)}}catch(_){}}},400);
  return()=>{dead=true;clearInterval(tick);clearTimeout(tapTimer.current);try{playerRef.current&&playerRef.current.destroy()}catch(_){} playerRef.current=null}},[videoId]);
 const showControls=useCallback(()=>{controlsRef.current=true;setControls(true);clearTimeout(hideRef.current);
  hideRef.current=setTimeout(()=>{if(playingRef.current&&!menuRef.current){controlsRef.current=false;setControls(false)}},3200)},[]);
 useEffect(()=>{if(!menu)return;const f=e=>{if(boxRef.current&&!e.target.closest('.vl-topbar'))setMenu(null)};document.addEventListener('pointerdown',f);return()=>document.removeEventListener('pointerdown',f)},[menu]);
 useEffect(()=>{if(playing)showControls();else{controlsRef.current=true;setControls(true);clearTimeout(hideRef.current)}},[playing,showControls]);
 const togglePlay=e=>{e&&e.stopPropagation();const p=playerRef.current;
  /* Brief poster mask (no spinner/circle) hides YouTube's grey centre bezel on play/pause. */
  clearTimeout(maskTimer.current);setMask(true);maskTimer.current=setTimeout(()=>setMask(false),1050);
  if(!ready||!p||!p.playVideo){pendingPlay.current=true;setBuffering(true);showControls();return}
  let state=-1;try{state=p.getPlayerState()}catch(_){}
  if(state===1){p.pauseVideo()}
  else{try{p.unMute();p.setVolume(volume||80)}catch(_){} setMuted(false);
   if(ended||state===0){try{p.loadVideoById({videoId,startSeconds:0,suggestedQuality:qualityRef.current})}catch(_){try{p.seekTo(0,true);p.playVideo()}catch(__){}} setTime(0)}
   else if(state===-1||state===5){try{p.loadVideoById({videoId,startSeconds:time||startRef.current||0,suggestedQuality:qualityRef.current})}catch(_){p.playVideo()}}
   else p.playVideo();
   setTimeout(()=>{try{if(playerRef.current&&playerRef.current.getPlayerState()!==1&&playerRef.current.getPlayerState()!==3)playerRef.current.playVideo()}catch(_){}},600)}
  showControls()};
 const toggleMute=e=>{e.stopPropagation();const p=playerRef.current;if(!p)return;
  if(muted||volume===0){p.unMute();if(volume===0){setVolume(50);p.setVolume(50)}setMuted(false)}
  else{p.mute();setMuted(true)}showControls()};
 const onTap=e=>{e.stopPropagation();if(e.cancelable)e.preventDefault();if(menuRef.current){setMenu(null);showControls();return}const now=Date.now();const r=boxRef.current.getBoundingClientRect();const x=(e.clientX-r.left)/r.width;const y=(e.clientY-r.top)/r.height;const right=x>0.5;
  if(now-lastTap.current<350){clearTimeout(tapTimer.current);lastTap.current=0;const p=playerRef.current;
   if(p&&p.seekTo){let cur=time;try{cur=p.getCurrentTime()||time}catch(_){} let dur=duration;try{dur=p.getDuration()||duration}catch(_){} const nt=Math.max(0,Math.min(dur||cur+10,cur+(right?10:-10)));try{p.seekTo(nt,true)}catch(_){} setTime(nt);skipTotal.current+=10;setSkip({dir:right?'right':'left',total:skipTotal.current,key:now});clearTimeout(skipTimer.current);skipTimer.current=setTimeout(()=>{setSkip(null);skipTotal.current=0},720)}showControls();return}
  lastTap.current=now;
  if(!controlsRef.current){showControls();tapTimer.current=setTimeout(()=>{},360)}
  else tapTimer.current=setTimeout(()=>{if(!menuRef.current){clearTimeout(hideRef.current);controlsRef.current=false;setControls(false)}},360)};
 const fullscreen=async e=>{e.stopPropagation();e.preventDefault();const el=boxRef.current;if(!el)return;if(!(document.fullscreenElement||document.webkitFullscreenElement))scrollSave.current=window.scrollY;
  const lockLandscape=async()=>{try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape')}catch(_){}};
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement){
    if(document.exitFullscreen)await document.exitFullscreen();
    else if(document.webkitExitFullscreen)document.webkitExitFullscreen();
    try{screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock()}catch(_){}
   }else if(el.requestFullscreen){
    try{await el.requestFullscreen({navigationUI:'hide'})}catch(_){await el.requestFullscreen()}
    await lockLandscape();
   }else if(el.webkitRequestFullscreen){
    el.webkitRequestFullscreen();await lockLandscape();
   }else if(el.msRequestFullscreen){
    el.msRequestFullscreen();await lockLandscape();
   }else{
    /* iOS Safari fallback: native fullscreen on the YouTube iframe */
    const fr=el.querySelector('iframe');
    if(fr&&fr.webkitEnterFullscreen)fr.webkitEnterFullscreen();
    else if(fr&&fr.requestFullscreen)await fr.requestFullscreen();
   }
  }catch(_){
   try{const fr=el.querySelector('iframe');if(fr&&fr.webkitEnterFullscreen)fr.webkitEnterFullscreen()}catch(__){}
  }
  showControls()};
 const QUALITIES=[['default','Auto'],['tiny','144p'],['small','240p'],['medium','360p'],['large','480p'],['hd720','720p HD'],['hd1080','1080p Full HD']];
 const SPEEDS=[0.25,0.5,0.75,1,1.25,1.5,1.75,2];
 const qLabel=q=>(QUALITIES.find(x=>x[0]===q)||[])[1]||'Auto';
 const pickQuality=(e,q)=>{e.stopPropagation();setQuality(q);qualityRef.current=q;const p=playerRef.current;setMenu(null);showControls();
  if(!p)return;let cur=time,state=-1;try{cur=p.getCurrentTime()||time}catch(_){} try{state=p.getPlayerState()}catch(_){}
  const wasPlaying=state===1||state===3;setBuffering(wasPlaying);
  /* Quality reload makes YouTube go black and flash its title/avatar +
     big pause circle. Cover ONLY this switch with our poster (subtle,
     no spinner on it), painted BEFORE the reload starts, then fade it
     out once playback is stable. Paused: cover stays as the poster with
     our centre play button instead of a black screen. */
  if(started)showQCover();
  try{p.setPlaybackQuality&&p.setPlaybackQuality(q)}catch(_){}
  /* setPlaybackQuality alone is ignored by modern YouTube; reloading/cueing
     at the same time with suggestedQuality (+ vq) is what actually switches. */
  const reload=()=>{try{if(wasPlaying)p.loadVideoById({videoId,startSeconds:cur,suggestedQuality:q,vq:q});
      else p.cueVideoById({videoId,startSeconds:cur,suggestedQuality:q,vq:q})}catch(_){}};
  if(started)requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(reload,40)));else reload();
  try{p.setPlaybackRate(speedRef.current)}catch(_){}
  [800,2000,4000].forEach(ms=>setTimeout(()=>{try{const pp=playerRef.current;if(!pp)return;const aq=pp.getPlaybackQuality&&pp.getPlaybackQuality();if(aq)setActualQuality(aq);
    if(aq&&aq!==q&&q!=='default'){try{pp.setPlaybackQuality(q)}catch(_){}}}catch(_){}},ms))};
 const pickSpeed=(e,v)=>{e.stopPropagation();setSpeed(v);speedRef.current=v;const p=playerRef.current;try{p&&p.setPlaybackRate(v)}catch(_){} setMenu(null);showControls()};
 const pct=duration?Math.min(100,(time/duration)*100):0;
 return(<div ref={boxRef} className="vl-player" onMouseMove={showControls} aria-label={title||'Video player'}>
  <div ref={stageRef} className="vl-video" style={{width:stageW+'px',height:stageH+'px'}}><div ref={mountRef} className="vl-mount"/></div>
  <div className="vl-tap" onPointerUp={onTap}/>
  <div className={`vl-chrome-top${(!playing||buffering)&&started&&!ended?' on':''}`}/>
  <div className={`vl-chrome-bot${(!playing||buffering)&&started&&!ended?' on':''}`}/>
  <div className="vl-watermark" style={{top:wm.top,left:wm.left}}>janapadaschool.lk</div>
  {!started&&!ended&&<button type="button" className="vl-poster" onClick={togglePlay} aria-label="Play video">
   <img src={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`} srcSet={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg 320w, https://i.ytimg.com/vi/${videoId}/hqdefault.jpg 480w, https://i.ytimg.com/vi/${videoId}/sddefault.jpg 640w, https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg 1280w`} sizes="(max-width:640px) 100vw, 920px" onError={e=>{const im=e.currentTarget;if(im.dataset.fb)return;im.dataset.fb=1;im.removeAttribute('srcset');im.src=`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}} onLoad={e=>{const im=e.currentTarget;if(im.naturalWidth&&im.naturalWidth<=120&&!im.dataset.fb){im.dataset.fb=1;im.removeAttribute('srcset');im.src=`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}}} alt=""/>
   <span className="vl-poster-shade"/>
   <span className="vl-poster-play">{I.play}</span>
  </button>}
  {ended?(<div className="vl-end-cover">
   <img src={`https://i.ytimg.com/vi/${(nextLesson&&nextLesson.id)||videoId}/maxresdefault.jpg`} onError={e=>{if(!e.currentTarget.src.includes('mqdefault'))e.currentTarget.src=`https://i.ytimg.com/vi/${(nextLesson&&nextLesson.id)||videoId}/mqdefault.jpg`}} alt=""/>
   <div className="vl-end-in">
    {nextLesson&&<><small>{nextLabel||'Next lesson'}</small><strong>{nextLesson.title}</strong></>}
    <div className="vl-end-btns">
     <button type="button" className="vl-end-replay" onClick={togglePlay}>{replayLabel||'Replay'}</button>
     {nextLesson&&onNext&&<button type="button" className="vl-end-next" onClick={e=>{e.stopPropagation();onNext()}}>{nextLabel||'Next lesson'} →</button>}
    </div>
   </div>
  </div>):started&&controls&&!buffering&&<button type="button" className="vl-center-btn" onClick={togglePlay} onPointerUp={e=>e.stopPropagation()} aria-label={playing?'Pause':'Play'}>{playing?I.pause:I.play}</button>}
  {qCover&&started&&!ended&&<div className={`vl-qcover2${qCover==='leaving'?' leaving':''}`} aria-hidden="true">
   <img src={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`} onError={e=>{const im=e.currentTarget;if(!im.dataset.fb){im.dataset.fb=1;im.src=`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}}} alt=""/>
   <span className="vl-qcover2-shade"/></div>}
  {mask&&!ended&&<div className="vl-qcover2 vl-maskcover" aria-hidden="true"><img src={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`} onError={e=>{const im=e.currentTarget;if(!im.dataset.fb){im.dataset.fb=1;im.src=`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}}} alt=""/><span className="vl-qcover2-shade"/></div>}
  {loader&&started&&!ended&&<div className="vl-loader" role="status" aria-label="Loading"><span className="vl-loader-ring"/><span className="vl-loader-dot"/></div>}
  {skip&&<div key={skip.key} className={`vl-skip ${skip.dir}`}><span className="vl-skip-ripple"/><span className="vl-skip-in"><span className="vl-skip-ic">{[0,1,2].map(i=><span key={i} className="vl-chev" style={{animationDelay:(i*0.09)+'s'}}>{skip.dir==='left'?'‹':'›'}</span>)}</span><small>{skip.total} seconds</small></span></div>}
  {(controls||menu)&&<div className="vl-topbar" onClick={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}>
   <button type="button" className={`vl-icbtn vl-gear${menu?' open':''}`} onClick={e=>{e.stopPropagation();setMenu(menu?null:'main');showControls()}} aria-label="Settings">{I.gear}</button>
   {menu&&<div key={menu} className={`vl-settings vl-settings-${menu}`} onClick={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}>
    {menu==='main'&&<>
     <button type="button" className="vl-set-row" onClick={e=>{e.stopPropagation();setMenu('quality');showControls()}}><span>Quality</span><span className="vl-set-val">{qLabel(quality)} ›</span></button>
     <button type="button" className="vl-set-row" onClick={e=>{e.stopPropagation();setMenu('speed');showControls()}}><span>Playback speed</span><span className="vl-set-val">{speed===1?'Normal':speed+'x'} ›</span></button>
    </>}
    {menu==='quality'&&<>
     <button type="button" className="vl-set-head" onClick={e=>{e.stopPropagation();setMenu('main');showControls()}}>‹ Quality{actualQuality&&actualQuality!==quality?<small className="vl-set-now">playing {qLabel(actualQuality)}</small>:null}</button>
     {QUALITIES.map(([q,label])=><button key={q} type="button" className={`vl-set-row${quality===q?' active':''}`} onClick={e=>pickQuality(e,q)}><span className="vl-set-check">{quality===q?'●':''}</span><span>{label}</span></button>)}
    </>}
    {menu==='speed'&&<>
     <button type="button" className="vl-set-head" onClick={e=>{e.stopPropagation();setMenu('main');showControls()}}>‹ Playback speed</button>
     {SPEEDS.map(v=><button key={v} type="button" className={`vl-set-row${speed===v?' active':''}`} onClick={e=>pickSpeed(e,v)}><span className="vl-set-check">{speed===v?'●':''}</span><span>{v===1?'Normal':v+'x'}</span></button>)}
    </>}
   </div>}
  </div>}
  {controls&&<div className="vl-controls" onClick={e=>{e.stopPropagation();showControls()}}>
   <div className="vl-row">
    {/* Paused/poster: only the centre play button shows — bottom play is a
        duplicate, so hide it (visibility keeps row layout from shifting).
        While playing, bottom shows Pause as usual. */}
    <button type="button" className="vl-icbtn" style={{visibility:'hidden'}} tabIndex={-1} aria-hidden="true" onClick={togglePlay} aria-label={playing?'Pause':'Play'}>{playing?I.pause:I.play}</button>
    <button type="button" className="vl-icbtn" onClick={toggleMute} aria-label={muted?'Unmute':'Mute'}>{muted||volume===0?I.mute:I.vol}</button>
    <input className="vl-vol" type="range" min="0" max="100" value={muted?0:volume} aria-label="Volume" onClick={e=>e.stopPropagation()} onChange={e=>{const v=parseFloat(e.target.value);setVolume(v);setMuted(v===0);const p=playerRef.current;if(p){p.setVolume(v);v===0?p.mute():p.unMute()}showControls()}}/>
    <span className="vl-time">{fmt(time)} / {fmt(duration)}</span>
    <span className="vl-spacer"/>
    <button type="button" className="vl-icbtn" onClick={fullscreen} aria-label="Fullscreen">{isFull?I.exitFull:I.full}</button>
   </div>
   <div className="vl-seek"><div className="vl-seek-track"/><div className="vl-seek-fill" style={{width:pct+'%'}}/><span className="vl-seek-thumb" style={{left:pct+'%'}}/>
    <input type="range" min="0" max={duration||0} step="any" value={scrub!==null?scrub:time} aria-label="Seek" onClick={e=>e.stopPropagation()} onInput={e=>{const v=parseFloat(e.target.value);scrubRef.current=v;setScrub(v);setTime(v);showControls()}} onPointerDown={e=>{e.stopPropagation();clearTimeout(hideRef.current)}} onPointerUp={e=>{const v=parseFloat(e.target.value);scrubRef.current=null;setScrub(null);setTime(v);playerRef.current&&playerRef.current.seekTo(v,true);showControls()}} onPointerCancel={e=>{const v=scrubRef.current;scrubRef.current=null;setScrub(null);if(v!==null){setTime(v);playerRef.current&&playerRef.current.seekTo(v,true)}showControls()}} onTouchEnd={e=>{const v=scrubRef.current;if(v!==null){scrubRef.current=null;setScrub(null);setTime(v);playerRef.current&&playerRef.current.seekTo(v,true)}showControls()}} onKeyUp={e=>{const v=parseFloat(e.target.value);scrubRef.current=null;setScrub(null);playerRef.current&&playerRef.current.seekTo(v,true)}}/></div>
  </div>}
 </div>)}
