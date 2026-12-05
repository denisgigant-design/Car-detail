const desktopMovie={folder:'film/desktop',count:17},mobileMovie={folder:'film/mobile',count:10};
const assets={"img/hero.webp":"img/hero.webp","img/paint-after.webp":"img/paint-after.webp","img/beat-5.jpg":"img/beat-5.jpg","img/beat-3.jpg":"img/beat-3.jpg","img/beat-1.jpg":"img/beat-1.jpg","img/rear.webp":"img/rear.webp","img/beat-4.jpg":"img/beat-4.jpg","img/paint-before.webp":"img/paint-before.webp","img/beat-2.jpg":"img/beat-2.jpg"};
async function loadFilmParts(source,signal){
 const chunks=new Array(source.count);let next=0;
 await Promise.all(Array.from({length:Math.min(5,source.count)},async()=>{while(next<source.count){const i=next++;const res=await fetch(source.folder+'/part-'+String(i).padStart(2,'0')+'.bin',{signal});if(!res.ok)throw Error('Film part unavailable: '+i);chunks[i]=await res.arrayBuffer();}}));
 return new Blob(chunks,{type:'video/mp4'});
}
/* Phase 3: reusable, native-scroll cinematic engine. No site design here. */
const BEATS = Object.freeze([
  { title: 'Precision in every reflection.', time: 1.5 },
  { title: 'Every surface matters.', time: 3.7 },
  { title: 'Clarity in every line.', time: 6.7 },
  { title: 'See what the light reveals.', time: 9.6 },
  { title: 'Finish with precision.', time: 13.8 }
]);
const anchors = [[0,.75], ...BEATS.map((b,i)=>[(i+.5)/BEATS.length,b.time]), [1,15]];
const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function timeForProgress(p){
  p=clamp(p); for(let i=1;i<anchors.length;i++){
    const [a,t]=anchors[i-1],[b,u]=anchors[i];
    if(p<=b)return t+(u-t)*(p-a)/(b-a);
  } return anchors.at(-1)[1];
}
function initFilm({video,story,desktopUrl,mobileUrl,poster,onBeat=()=>{},onProgress=()=>{}}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mobile=matchMedia('(max-width: 768px), (pointer: coarse)');
  const controller=new AbortController(), signal=controller.signal;
  let raf=0, objectUrl, ready=false, busy=false, pending=null, target=0, lastBeat=-1, disposed=false, failed=false;
  const state=(name)=>{video.dataset.state=name;poster?.setAttribute('data-film-state',name)};
  function fail(){if(disposed)return;failed=true;ready=false;busy=false;pending=null;state('fallback');video.style.opacity='0';if(poster)poster.style.opacity='1';}
  function reveal(){if(failed||disposed)return;state('ready');video.style.opacity='1';if(poster)poster.style.opacity='0';}
  function seek(t){
    if(!ready||failed||disposed)return;
    t=clamp(t,0,Math.max(0,video.duration-1/24));target=t;
    if(busy||video.seeking){pending=t;return}
    if(Math.abs(video.currentTime-t)<1/48){if(video.readyState>=2)reveal();return}
    busy=true;
    try{video.currentTime=t}catch{fail()}
  }
  function update(){
    raf=0;if(disposed)return;
    const r=story.getBoundingClientRect();const progress=clamp(-r.top/Math.max(1,r.height-innerHeight));
    const i=Math.min(BEATS.length-1,Math.floor(progress*BEATS.length));
    if(i!==lastBeat){lastBeat=i;onBeat(BEATS[i],i)}
    onProgress(progress);target=timeForProgress(progress);seek(target);
  }
  const queue=()=>{if(!raf&&!disposed)raf=requestAnimationFrame(update)};
  const listen=(el,event,handler,opts={})=>el.addEventListener(event,handler,{...opts,signal});
  listen(window,'scroll',queue,{passive:true});listen(window,'resize',queue,{passive:true});
  listen(video,'seeked',()=>{busy=false;if(pending!==null){const t=pending;pending=null;seek(t)}else if(video.readyState>=2)reveal()});
  listen(video,'loadeddata',()=>{if(!busy&&!video.seeking&&Math.abs(video.currentTime-target)<1/48)reveal()});
  listen(video,'error',fail);
  listen(reduced,'change',()=>{if(reduced.matches){controller.abort();dispose()}else queue()});
  function dispose(){disposed=true;controller.abort();cancelAnimationFrame(raf);video.pause();video.removeAttribute('src');video.load();if(objectUrl)URL.revokeObjectURL(objectUrl);video.style.opacity='0';if(poster)poster.style.opacity='1';state('fallback')}
  state('loading');update();
  const loaded=(async()=>{
    if(reduced.matches||navigator.connection?.saveData){fail();return false}
    try{
      const blob=await loadFilmParts(mobile.matches&&mobileUrl?mobileUrl:desktopUrl,signal);if(!blob.size)throw Error('Empty film');if(disposed)return false;
      objectUrl=URL.createObjectURL(blob);
      video.muted=true;video.playsInline=true;video.preload='auto';
      listen(video,'loadedmetadata',()=>{ready=true;queue()},{once:true});
      video.src=objectUrl;video.load();return true;
    }catch{fail();return false}
  })();
  return {loaded,dispose,seek,refresh:queue,get target(){return target},get busy(){return busy},get ready(){return ready},get beat(){return lastBeat}};
}

// Restrained cyan atmosphere. No external runtime required; sleeps offscreen.
function initAtmosphere(canvas,story){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),lite=matchMedia('(max-width:780px),(pointer:coarse)');const ctx=canvas.getContext('2d');if(!ctx)return;
 let visible=true,frame=0,last=0,particles=[],w=0,h=0,ratio=1,x=0,y=0,previous=scrollY,boost=0,ambientX=0,ambientY=0;
 function resize(){const r=canvas.getBoundingClientRect();ratio=Math.min(devicePixelRatio,lite.matches?1:1.5);w=r.width;h=r.height;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);particles=Array.from({length:lite.matches?26:78},()=>({x:Math.random()*w,y:Math.random()*h,s:.14+Math.random()*.6,a:.045+Math.random()*.16,l:1+Math.random()*4}));wake()}
 function wake(){if(!frame&&visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw)}
 function draw(t){frame=0;if(!visible||document.hidden||reduced.matches)return;const dt=Math.min(2,(t-(last||t))/16.7);last=t;boost=Math.min(2,boost*.92+Math.abs(scrollY-previous)*.012);previous=scrollY;ambientX+=(x-ambientX)*.03;ambientY+=(y-ambientY)*.03;ctx.clearRect(0,0,w,h);for(const p of particles){p.y-=(p.s+boost*.5)*dt;p.x+=(ambientX*.1+.06)*dt;if(p.y<0){p.y=h;p.x=Math.random()*w}if(p.x>w)p.x=0;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-ambientX,p.y+p.l+boost);ctx.strokeStyle=`rgba(57,213,255,${p.a})`;ctx.lineWidth=.65;ctx.stroke()}if(!lite.matches&&w>0){const cx=w*(.5+ambientX*.25),cy=h*(.52+ambientY*.23),g=ctx.createRadialGradient(cx,cy,0,cx,cy,w*.4);g.addColorStop(0,'rgba(39,155,202,.035)');g.addColorStop(1,'rgba(39,155,202,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}wake()}
 new IntersectionObserver(e=>{visible=e[0].isIntersecting;last=0;wake()}).observe(story);addEventListener('pointermove',e=>{x=e.clientX/innerWidth*2-1;y=e.clientY/innerHeight*2-1},{passive:true});addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',wake);reduced.addEventListener('change',()=>{ctx.clearRect(0,0,w,h);wake()});resize();
}

const story=document.querySelector('.story'),poster=document.querySelector('#poster'),video=document.querySelector('#bgv');
const labels=['Automotive detailing','Exterior care','Lens restoration','Paint correction','The finish'];
const titles=['Precision in<br>every reflection.','Every surface<br>matters.','Clarity in<br>every line.','See what the<br>light reveals.','Finish with<br>precision.'];
const descriptions=['Care you can see. A finish worth a closer look.','Clean lines begin with careful attention to the bodywork.','A closer look at the contours and clarity of the rear lamps.','Direct light exposes fine marks in the paint.','A clearer reflection shows the difference in the finish.'];
const buttons=[...document.querySelectorAll('[data-beat]')];
let activeBeat=0;const status=document.querySelector('#film-status');
function showBeat(_,i){activeBeat=i;document.querySelector('#beat-label').textContent=labels[i];document.querySelector('#beat-title').innerHTML=titles[i];document.querySelector('#beat-description').textContent=descriptions[i];document.querySelector('#mobile-description').textContent=descriptions[i];buttons.forEach((b,j)=>{b.classList.toggle('active',i===j);if(i===j)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});if(video.dataset.state==='fallback')poster.src=i===0?assets["img/hero.webp"]:assets[`img/beat-${i+1}.jpg`]}
const film=initFilm({video,poster,story,desktopUrl:desktopMovie,mobileUrl:mobileMovie,onBeat:showBeat,onProgress:p=>buttons.forEach((b,i)=>b.style.setProperty('--fill',Math.max(0,Math.min(1,p*5-i))))});
function syncFilmState(){const s=video.dataset.state;if(s==='fallback'){status.textContent='Still-image experience';poster.src=activeBeat===0?assets["img/hero.webp"]:assets[`img/beat-${activeBeat+1}.jpg`]}else if(s==='ready'){status.textContent='Scroll-controlled film'}else status.textContent='Preparing film'}
new MutationObserver(syncFilmState).observe(video,{attributes:true,attributeFilter:['data-state']});syncFilmState();
buttons.forEach((b,i)=>b.addEventListener('click',()=>{const r=story.getBoundingClientRect();const end=story.offsetHeight-innerHeight;window.scrollTo({top:scrollY+r.top+(i+.5)/5*end,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}));
initAtmosphere(document.querySelector('#atmos'),story);
const services={wash:{name:'Exterior wash',title:'Start at the surface.',text:'Careful washing removes surface grime and brings the lines of the bodywork back into view.',image:assets["img/hero.webp"],alt:'Finished exterior of the Mercedes',caption:'Exterior finish · campaign imagery',points:['Bodywork','Edges and recesses','Surface grime']},cabin:{name:'Interior care',title:'Where you feel the detail.',text:'Attention to carpets, seats and frequently touched cabin surfaces, including the places that are easily missed.',caption:'Cabin care · schematic illustration',points:['Seats and seams','Carpets','Cabin touchpoints']},paint:{name:'Paint correction',title:'Read the reflection.',text:'Assess visible swirl marks and polishing needs. Compare the bonnet images below to understand the difference in appearance.',image:assets["img/paint-before.webp"],alt:'Bonnet showing fine swirl marks in reflected light',caption:'Paint inspection · campaign imagery',points:['Visible swirl marks','Paint assessment','Reflections']},lenses:{name:'Lens restoration',title:'Clarity in every line.',text:'Attention to the outer lens surface, where haze can soften the appearance of the details within the light.',image:assets["img/rear.webp"],alt:'Rear Mercedes view showing illuminated taillights',caption:'Rear light detail · campaign imagery',points:['Headlights','Taillights','Lens clarity']}};
const tabs=[...document.querySelectorAll('[role=tab]')],panel=document.querySelector('#service-panel'),image=document.querySelector('#service-image'),diagram=document.querySelector('#cabin-diagram'),add=document.querySelector('#add-service');let selection='wash';
function choose(key,focus=false){selection=key;const s=services[key];tabs.forEach(t=>{const on=t.dataset.service===key;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;if(on){panel.setAttribute('aria-labelledby',t.id);if(focus)t.focus()}});image.hidden=!s.image;diagram.hidden=!!s.image;if(s.image){image.src=s.image;image.alt=s.alt}document.querySelector('#service-caption').textContent=s.caption;document.querySelector('#service-kicker').textContent=s.name;document.querySelector('#service-title').textContent=s.title;document.querySelector('#service-text').textContent=s.text;document.querySelector('#service-points').replaceChildren(...s.points.map(p=>{const li=document.createElement('li');li.textContent=p;return li}));updateAdd()}
tabs.forEach((t,i)=>{t.addEventListener('click',()=>choose(t.dataset.service));t.addEventListener('keydown',e=>{let j;if(['ArrowDown','ArrowRight'].includes(e.key))j=(i+1)%tabs.length;else if(['ArrowUp','ArrowLeft'].includes(e.key))j=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')j=0;else if(e.key==='End')j=tabs.length-1;else return;e.preventDefault();choose(tabs[j].dataset.service,true)})});
const form=document.querySelector('#detail-form'),checks=[...form.querySelectorAll('[name=service]')],count=document.querySelector('#selection-count'),message=document.querySelector('#plan-status'),submit=form.querySelector('button[type=submit]');
const chosen=()=>checks.filter(c=>c.checked).map(c=>c.value);
function updateAdd(){const name=services[selection].name,on=chosen().includes(name);add.replaceChildren(document.createTextNode(on?'View '+name.toLowerCase()+' in plan':'Add '+name.toLowerCase()+' to plan'),Object.assign(document.createElement('span'),{textContent:on?'↗':'+'}));}
function updateForm(){const n=chosen().length;count.textContent=n+' service'+(n===1?'':'s')+' selected';submit.disabled=!n;updateAdd()}
form.addEventListener('change',()=>{updateForm();message.textContent=''});add.addEventListener('click',()=>{const c=checks.find(c=>c.value===services[selection].name);if(c)c.checked=true;updateForm();document.querySelector('#plan').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})});
form.addEventListener('submit',e=>{e.preventDefault();if(!chosen().length)return;const data=new FormData(form),body=['Greg’s Details | Service brief','Vehicle: '+(data.get('vehicle').trim()||'Not specified'),'','Selected services:',...chosen().map(s=>'• '+s),'','Notes: '+(data.get('notes').trim()||'None'),'','This is a saved service brief, not an enquiry or confirmed appointment.'].join('\n');const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='gregs-details-plan.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);message.textContent='Your service brief is ready to save.'});updateForm();
const compare=document.querySelector('#compare'),range=document.querySelector('#compare-range');function setSplit(v){v=Math.max(0,Math.min(100,Math.round(v)));range.value=v;compare.style.setProperty('--split',v+'%');range.setAttribute('aria-valuetext',v+'% before, '+(100-v)+'% after')};range.addEventListener('input',()=>setSplit(range.value));let dragging=false;range.addEventListener('pointerdown',e=>{dragging=true;const r=range.getBoundingClientRect();setSplit((e.clientX-r.left)/r.width*100)});range.addEventListener('pointermove',e=>{if(dragging){const r=range.getBoundingClientRect();setSplit((e.clientX-r.left)/r.width*100)}});window.addEventListener('pointerup',()=>dragging=false);range.addEventListener('pointercancel',()=>dragging=false);setSplit(50);
const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#nav');function closeMenu(){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu')};menu.addEventListener('click',()=>{if(nav.classList.contains('open'))closeMenu();else{nav.classList.add('open');menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Close menu')}});nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches)for(const card of document.querySelectorAll('[data-tilt]')){card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();card.style.setProperty('--rx',((.5-(e.clientY-r.top)/r.height)*6)+'deg');card.style.setProperty('--ry',(((e.clientX-r.left)/r.width-.5)*6)+'deg')});card.addEventListener('pointerleave',()=>{card.style.setProperty('--rx','0deg');card.style.setProperty('--ry','0deg')})}
window.__film=film;
