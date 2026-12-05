
/* Native scroll equivalent of the supplied 70/55/40/10 four-layer recipe.
   The existing film scrubber remains independent of this presentation layer. */
(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const sections=[...document.querySelectorAll('[data-parallax-layers]')].map(el=>({el,mode:el.dataset.depthMode,layers:[...el.querySelectorAll('[data-parallax-layer]')]}));
  const speeds=[.70,.55,.40,.10];
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  let scheduled=0;
  function paint(){
    scheduled=0;
    const h=innerHeight;
    for(const {el,mode,layers} of sections){
      const r=el.getBoundingClientRect();
      if(reduced.matches){layers.forEach(l=>l.style.setProperty('--depth-y','0px'));continue}
      if(r.bottom<0||r.top>h)continue;
      // Hero follows start "0% 0%" to end "100% 0%"; chapters use a restrained centred travel.
      const progress=mode==='hero'?clamp(-r.top/r.height,0,1):clamp((h/2-(r.top+r.height/2))/h,-.65,.65);
      const distance=mode==='hero'?r.height:Math.min(h*.18,140);
      layers.forEach(l=>{const speed=speeds[Number(l.dataset.parallaxLayer)-1]||0;l.style.setProperty('--depth-y',(progress*distance*speed).toFixed(2)+'px')});
    }
  }
  function queue(){if(!scheduled)scheduled=requestAnimationFrame(paint)}
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});reduced.addEventListener('change',queue);queue();
  const frame=document.querySelector('.compare-frame'),slider=frame?.querySelector('.compare-input');
  if(slider){const update=()=>{frame.style.setProperty('--split',slider.value+'%');slider.setAttribute('aria-valuetext',slider.value+' percent before, '+(100-Number(slider.value))+' percent after')};slider.addEventListener('input',update);update()}
})();
