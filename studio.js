
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), lite=matchMedia('(max-width: 740px), (pointer: coarse)');
 const scenes=[...document.querySelectorAll('.studio-atmos')].map(canvas=>({canvas,ctx:canvas.getContext('2d'),on:false,points:[],w:0,h:0})).filter(s=>s.ctx);
 let frame=0,last=0,px=0,py=0,scroll=scrollY,boost=0;
 const observer=new IntersectionObserver(entries=>{for(const e of entries){const s=scenes.find(s=>s.canvas===e.target);if(s)s.on=e.isIntersecting}wake()});
 for(const s of scenes)observer.observe(s.canvas);
 function wake(){if(!frame&&!document.hidden&&!reduced.matches&&scenes.some(s=>s.on))frame=requestAnimationFrame(paint)}
 function resize(s){const r=s.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio,lite.matches?1:1.5);if(!r.width||!r.height)return false;const w=Math.round(r.width*d),h=Math.round(r.height*d);if(w!==s.w||h!==s.h){s.canvas.width=s.w=w;s.canvas.height=s.h=h;s.points=Array.from({length:lite.matches?26:64},()=>({x:Math.random()*w,y:Math.random()*h,v:.3+Math.random()*1.1,a:.08+Math.random()*.25,l:2+Math.random()*8}))}return true}
 function paint(now){frame=0;const dt=Math.min(2,(now-(last||now))/16.67);last=now;if(document.hidden||reduced.matches)return;const y=scrollY;boost=Math.min(2,boost*.9+Math.abs(y-scroll)*.012);scroll=y;
  for(const s of scenes){if(!s.on||!resize(s))continue;const{ctx,w,h}=s;ctx.clearRect(0,0,w,h);for(const p of s.points){p.y+=(p.v+boost)*dt;p.x+=(px*.22+.09)*dt;if(p.y>h+12){p.y=-12;p.x=Math.random()*w}if(p.x>w)p.x=0;if(p.x<0)p.x=w;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-px*1.5,p.y-p.l*(1+boost*.3));ctx.strokeStyle='rgba(92,211,247,'+p.a+')';ctx.lineWidth=.7;ctx.stroke()}
   if(!lite.matches){const gx=w*(.5+px*.27),gy=h*(.5+py*.25),g=ctx.createRadialGradient(gx,gy,0,gx,gy,w*.34);g.addColorStop(0,'rgba(39,160,214,.045)');g.addColorStop(1,'rgba(39,160,214,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)}
  }wake()
 }
 addEventListener('pointermove',e=>{px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1},{passive:true});addEventListener('resize',wake,{passive:true});document.addEventListener('visibilitychange',wake);reduced.addEventListener('change',()=>{if(reduced.matches)scenes.forEach(s=>s.ctx.clearRect(0,0,s.w,s.h));else wake()});
 for(const card of document.querySelectorAll('[data-tilt]')){card.addEventListener('pointermove',e=>{if(lite.matches||reduced.matches)return;const r=card.getBoundingClientRect();card.style.setProperty('--tilt-x',((.5-(e.clientY-r.top)/r.height)*6).toFixed(2)+'deg');card.style.setProperty('--tilt-y',(((e.clientX-r.left)/r.width-.5)*6).toFixed(2)+'deg')});card.addEventListener('pointerleave',()=>{card.style.setProperty('--tilt-x','0deg');card.style.setProperty('--tilt-y','0deg')})}
 const form=document.querySelector('.brief-form');if(!form)return;const count=document.getElementById('brief-count'),status=document.getElementById('brief-status'),submit=form.querySelector('button[type=submit]');
 const chosen=()=>[...form.querySelectorAll('[name=service]:checked')].map(x=>x.value);
 function update(){const n=chosen().length;count.textContent=n+' service'+(n===1?'':'s')+' selected';submit.disabled=n===0;status.textContent=''}
 form.addEventListener('change',update);form.addEventListener('submit',e=>{e.preventDefault();const services=chosen();if(!services.length)return;const vehicle=form.elements.vehicle.value.trim(),notes=form.elements.notes.value.trim();const body=['GREG’S DETAILS | DETAIL PLAN','',vehicle?'Vehicle: '+vehicle:'Vehicle: Not specified','',...services.map(x=>'- '+x),'',notes?'Notes: '+notes:'','This is a saved service brief, not a confirmed booking.'].join('\n');const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='gregs-details-plan.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);status.textContent='Your detail plan has been prepared for download.'});update();
})();
