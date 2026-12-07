/* Phase 3: reusable, native-scroll cinematic engine. No site design here. */
export const BEATS = Object.freeze([
  { title: 'Precision in every reflection.', time: 1.5 },
  { title: 'Every surface matters.', time: 3.7 },
  { title: 'Clarity in every line.', time: 6.7 },
  { title: 'See what the light reveals.', time: 9.6 },
  { title: 'Finish with precision.', time: 13.8 }
]);
// Hold the view for a short scroll interval while the virtual camera explores it.
const anchors = [[0,.75],[.07,1.3],[.10,1.5],[.14,1.5],[.20,2.5],[.26,3.55],[.30,3.7],[.34,3.85],[.40,5.25],[.46,6.6],[.50,6.7],[.54,6.8],[.60,8.35],[.66,9.5],[.70,9.6],[.76,9.7],[.80,11.3],[.86,13.4],[.90,13.8],[.94,14],[1,15]];
const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function timeForProgress(p){
  p=clamp(p); for(let i=1;i<anchors.length;i++){
    const [a,t]=anchors[i-1],[b,u]=anchors[i];
    if(p<=b)return t+(u-t)*(p-a)/(b-a);
  } return anchors.at(-1)[1];
}
export function initFilm({video,story,desktopUrl,mobileUrl,poster,onBeat=()=>{},onProgress=()=>{}}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(max-width: 780px) and (orientation: portrait)');
  const controller=new AbortController(), signal=controller.signal;
  let lastProgress=0, raf=0, objectUrl, ready=false, busy=false, pending=null, target=0, lastBeat=-1, disposed=false, failed=false;
  const state=(name)=>{video.dataset.state=name;poster?.setAttribute('data-film-state',name)};
  function fail(){if(disposed)return;failed=true;ready=false;busy=false;pending=null;state('fallback');video.style.opacity='0';if(poster)poster.style.opacity='1';}
  function reveal(){if(failed||disposed)return;state('ready');onProgress(lastProgress,displayedProgress(lastProgress));video.style.opacity='1';if(poster)poster.style.opacity='0';}
  function seek(t){
    if(!ready||failed||disposed)return;
    t=clamp(t,0,Math.max(0,video.duration-1/24));target=t;
    if(busy||video.seeking){pending=t;return}
    if(Math.abs(video.currentTime-t)<1/48){if(video.readyState>=2)reveal();return}
    busy=true;
    try{video.currentTime=t}catch{fail()}
  }
  function displayedProgress(p){
    if(!ready||failed||video.dataset.state!=='ready')return p;
    const t=video.currentTime;if(Math.abs(t-timeForProgress(p))<.055)return p;
    for(let i=1;i<anchors.length;i++){const [a,x]=anchors[i-1],[b,y]=anchors[i];if(t<=y){return y===x?Math.max(a,Math.min(b,p)):a+(b-a)*clamp((t-x)/(y-x));}}
    return 1;
  }
  function update(){
    raf=0;if(disposed)return;
    const r=story.getBoundingClientRect();const progress=clamp(-r.top/Math.max(1,r.height-story.querySelector('.story-stage').getBoundingClientRect().height));lastProgress=progress;
    const i=Math.min(BEATS.length-1,Math.floor(progress*BEATS.length));
    if(i!==lastBeat){lastBeat=i;onBeat(BEATS[i],i)}
    onProgress(progress,displayedProgress(progress));target=timeForProgress(progress);seek(target);
  }
  const queue=()=>{if(!raf&&!disposed)raf=requestAnimationFrame(update)};
  const listen=(el,event,handler,opts={})=>el.addEventListener(event,handler,{...opts,signal});
  listen(window,'scroll',queue,{passive:true});listen(window,'resize',queue,{passive:true});
  listen(video,'seeked',()=>{busy=false;onProgress(lastProgress,displayedProgress(lastProgress));if(pending!==null){const t=pending;pending=null;seek(t)}else if(video.readyState>=2)reveal()});
  listen(video,'loadeddata',()=>{if(!busy&&!video.seeking&&Math.abs(video.currentTime-target)<1/48)reveal()});
  listen(video,'error',fail);
  listen(reduced,'change',()=>{if(reduced.matches){controller.abort();dispose()}else queue()});
  function dispose(){disposed=true;controller.abort();cancelAnimationFrame(raf);video.pause();video.removeAttribute('src');video.load();if(objectUrl)URL.revokeObjectURL(objectUrl);video.style.opacity='0';if(poster)poster.style.opacity='1';state('fallback')}
  state('loading');update();
  const loaded=(async()=>{
    if(reduced.matches||navigator.connection?.saveData){fail();return false}
    try{
      const res=await fetch(mobile.matches&&mobileUrl?mobileUrl:desktopUrl,{signal});if(!res.ok)throw Error('Film unavailable');
      const blob=await res.blob();if(!blob.size)throw Error('Empty film');if(disposed)return false;
      objectUrl=URL.createObjectURL(blob);
      video.muted=true;video.playsInline=true;video.preload='auto';
      listen(video,'loadedmetadata',()=>{ready=true;queue()},{once:true});
      video.src=objectUrl;video.load();return true;
    }catch{fail();return false}
  })();
  return {loaded,dispose,seek,refresh:queue,get target(){return target},get busy(){return busy},get ready(){return ready},get beat(){return lastBeat}};
}
