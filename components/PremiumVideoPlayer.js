'use client';
/* Adapted from Maligavila PremiumVideoPlayer.tsx (same component design/behaviour:
   custom controls, tap layer, double-tap seek, moving watermark, auto-hide controls,
   seek bar, volume, fullscreen) — ported to plain JS + YouTube IFrame API because
   this site has no react-player/framer-motion/lucide deps. Watermark: janapadaschool.lk */
import {useCallback,useEffect,useRef,useState} from 'react';
let ytPromise=null;
function loadYT(){if(window.YT&&window.YT.Player)return Promise.resolve(window.YT);if(ytPromise)return ytPromise;ytPromise=new Promise(res=>{const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{if(prev)prev();res(window.YT)};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)});return ytPromise}
const fmt=t=>{if(!t||isNaN(t))return'00:00';const m=Math.floor(t/60),s=Math.floor(t%60);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')};
export default function PremiumVideoPlayer({videoId,title}){
 const[playing,setPlaying]=useState(false);const[muted,setMuted]=useState(true);const[ended,setEnded]=useState(false);const[started,setStarted]=useState(false);const[volume,setVolume]=useState(80);
 const[ready,setReady]=useState(false);const[time,setTime]=useState(0);const[duration,setDuration]=useState(0);
 const[controls,setControls]=useState(true);const[buffering,setBuffering]=useState(true);const[skip,setSkip]=useState(null);
 const[wm,setWm]=useState({top:'15%',left:'15%'});
 const playerRef=useRef(null);const boxRef=useRef(null);const mountRef=useRef(null);const hideRef=useRef(null);const lastTap=useRef(0);const tapTimer=useRef(null);
 useEffect(()=>{const i=setInterval(()=>setWm({top:(Math.floor(Math.random()*70)+10)+'%',left:(Math.floor(Math.random()*60)+10)+'%'}),4500);return()=>clearInterval(i)},[]);
 useEffect(()=>{let dead=false;setReady(false);setBuffering(true);setTime(0);setDuration(0);
  setPlaying(false);setEnded(false);setStarted(false);setMuted(true);
  loadYT().then(YT=>{if(dead||!mountRef.current)return;mountRef.current.innerHTML='';const el=document.createElement('div');mountRef.current.appendChild(el);
   playerRef.current=new YT.Player(el,{videoId,width:'100%',height:'100%',playerVars:{autoplay:1,controls:0,rel:0,modestbranding:1,playsinline:1,disablekb:1,fs:0,iv_load_policy:3,origin:window.location.origin},
    events:{onReady:e=>{setReady(true);setDuration(e.target.getDuration()||0);try{e.target.setPlaybackQuality('hd1080')}catch(_){} try{e.target.mute()}catch(_){} e.target.playVideo()},
     onStateChange:e=>{setPlaying(e.data===1);setBuffering(e.data===3);setEnded(e.data===0);if(e.data===1){setStarted(true);setBuffering(false);setDuration(playerRef.current.getDuration()||0)}if(e.data===2||e.data===5||e.data===-1)setBuffering(false)}}})}).catch(()=>{});
  const tick=setInterval(()=>{const p=playerRef.current;if(p&&p.getCurrentTime){try{setTime(p.getCurrentTime()||0)}catch(_){}}},500);
  return()=>{dead=true;clearInterval(tick);try{playerRef.current&&playerRef.current.destroy()}catch(_){} playerRef.current=null}},[videoId]);
 const interact=useCallback(()=>{setControls(true);clearTimeout(hideRef.current);hideRef.current=setTimeout(()=>setControls(false),2500)},[]);
 useEffect(()=>{if(playing)interact();else{setControls(true);clearTimeout(hideRef.current)}},[playing,interact]);
 const togglePlay=e=>{e&&e.stopPropagation();const p=playerRef.current;if(!p||!p.playVideo)return;if(playing){p.pauseVideo()}else{try{p.unMute();p.setVolume(volume||80)}catch(_){} setMuted(false);if(ended){try{p.seekTo(0,true)}catch(_){}} p.playVideo()}interact()};
 const toggleMute=e=>{e.stopPropagation();const p=playerRef.current;if(!p)return;if(muted||volume===0){p.unMute();if(volume===0){setVolume(50);p.setVolume(50)}setMuted(false)}else{p.mute();setMuted(true)}interact()};
 const onTap=e=>{e.stopPropagation();const now=Date.now();const r=boxRef.current.getBoundingClientRect();const right=(e.clientX-r.left)>r.width/2;
  if(now-lastTap.current<300){clearTimeout(tapTimer.current);const p=playerRef.current;if(p&&p.seekTo){const nt=Math.max(0,Math.min(duration,time+(right?10:-10)));p.seekTo(nt,true);setTime(nt);setSkip(right?'right':'left');setTimeout(()=>setSkip(null),600)}interact()}
  else{tapTimer.current=setTimeout(()=>{if(!playing){togglePlay()}else{setControls(c=>!c);if(!controls)interact()}},300)}
  lastTap.current=now};
 const fullscreen=async e=>{e.stopPropagation();const el=boxRef.current;if(!el)return;try{
   if(document.fullscreenElement){await document.exitFullscreen();try{screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock()}catch(_){}}
   else{const req=el.requestFullscreen||el.webkitRequestFullscreen;if(req)await req.call(el);try{await screen.orientation.lock('landscape')}catch(_){}}
  }catch(_){} interact()};
 return(<div ref={boxRef} className="vl-player" onMouseMove={interact} onTouchStart={interact} aria-label={title||'Video player'}>
  <div className="vl-video"><div ref={mountRef} className="vl-mount"/><div className="vl-topfade"/></div>
  <div className="vl-tap" onClick={onTap}/>
  <div className="vl-watermark" style={{top:wm.top,left:wm.left}}>janapadaschool.lk</div>
  {ready&&!playing&&<div className="vl-pause-cover"><span className="vl-pause-top"/><span className="vl-pause-bottom"/><button type="button" className="vl-big-play" onClick={togglePlay} aria-label="Play">▶</button></div>}
  {ready&&playing&&muted&&<button type="button" className="vl-unmute" onClick={e=>{e.stopPropagation();const pl=playerRef.current;if(pl){pl.unMute();pl.setVolume(volume||80)}setMuted(false);interact()}}>🔊 Tap for sound</button>}
  {(!ready||buffering)&&<div className="vl-loading"><span className="vl-spinner"/></div>}
  {skip&&<div className={`vl-skip ${skip}`}>{skip==='left'?'‹‹':'››'}<small>10 Sec</small></div>}
  {controls&&ready&&<div className="vl-controls" onClick={e=>{e.stopPropagation();interact()}}>
   <div className="vl-times"><span>{fmt(time)}</span><span>{fmt(duration)}</span></div>
   <div className="vl-seek"><div className="vl-seek-fill" style={{width:(duration?(time/duration)*100:0)+'%'}}/>
    <input type="range" min="0" max={duration||0} step="any" value={time} aria-label="Seek" onClick={e=>e.stopPropagation()} onChange={e=>{const v=parseFloat(e.target.value);setTime(v);playerRef.current&&playerRef.current.seekTo(v,true)}}/></div>
   <div className="vl-row">
    <button type="button" onClick={togglePlay} aria-label={playing?'Pause':'Play'}>{playing?'❚❚':'▶'}</button>
    <button type="button" onClick={toggleMute} aria-label={muted?'Unmute':'Mute'}>{muted||volume===0?'Mute':'Sound'}</button>
    <input className="vl-vol" type="range" min="0" max="100" value={muted?0:volume} aria-label="Volume" onClick={e=>e.stopPropagation()} onChange={e=>{const v=parseFloat(e.target.value);setVolume(v);setMuted(v===0);const p=playerRef.current;if(p){p.setVolume(v);v===0?p.mute():p.unMute()}}}/>
    <span className="vl-spacer"/>
    <button type="button" onClick={fullscreen} aria-label="Fullscreen">Full</button>
   </div></div>}
 </div>)}
