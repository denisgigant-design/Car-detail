(()=>{'use strict';
const canvas=document.getElementById('hero-ray'),story=document.querySelector('.story'),stage=document.querySelector('.story-stage');
if(!canvas||!story||!stage)return;
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false});
if(!gl){canvas.hidden=true;return;}
const vs=`precision highp float;attribute vec4 a;uniform float t,aspect,dpr,scale,mode,scroll,energy;varying float alpha,kind;varying vec3 tint;
const float PI=3.14159265;
vec3 surface(float s,float v,float tm){float q=abs(s);float tip=pow(q,1.05);float front=.78-.95*q+.20*sin(PI*q)+.19*exp(-((q-.155)/.065)*((q-.155)/.065))-.16*exp(-(q/.066)*(q/.066));float back=-1.02+.82*pow(q,.75)+.03*q;float z=mix(front,back,v);float wave=sin(tm*1.35-q*2.15+v*.65);float y=(.80+.20*energy)*pow(q,1.68)*wave+.15*pow(q,1.3)*sin(tm*1.35-q*2.5+v*2.4);y+=.19*exp(-q*q*23.)*sin(PI*v)-.09*q*sin(PI*v);float x=s*2.24*(1.-.065*wave*wave*tip);return vec3(x,y,z);}
vec3 project(vec3 p){
float settled=smoothstep(.43,.50,scroll);
float a=scroll*2.*PI+.10*sin(t*.30)*(1.-settled);
float frontness=.5+.5*sin(a);
float yaw=.88+a+.12*sin(t*.31);
float cy=cos(yaw),sy=sin(yaw);
float roll=.07*sin(t*.53)+.13*sin(a)+.08*energy;
p.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.xy;
float xx=p.x*cy-p.z*sy,zz=p.x*sy+p.z*cy;
float elev=.58+.10*sin(a);
float yy=p.y*cos(elev)-zz*sin(elev);
float depth=zz*cos(elev)+p.y*sin(elev);
float perspective=7.6/(7.6-depth);
float localScale=scale*(.78+.22*frontness);
float orbitX=.54*cos(a);
float orbitY=.07+.17*sin(a)+.035*sin(t*.42)*(1.-settled);
return vec3(xx*perspective*localScale/aspect+orbitX,yy*perspective*localScale+orbitY,0.);
}
void main(){float s=a.x,v=a.y,r=a.z;kind=mode;vec3 p;alpha=1.;tint=vec3(.39,.89,1.);float q=abs(s);float flicker=.78+.22*sin(t*2.7+r*84.);float edge=pow(v,5.);
if(mode<.5){p=surface(s,v,t);alpha=(.014+.085*edge+.055*pow(q,2.))*(.8+.2*sin(t+q*7.));tint=mix(vec3(.015,.22,.33),vec3(.19,.75,.9),edge*.75);}
else if(mode<1.5){p=surface(s,v,t);alpha=(.13+.16*edge+.13*q)*flicker;tint=vec3(.36,.88,1.);}
else if(mode<2.5){p=surface(s,v,t);alpha=(.20+.68*edge)*flicker;gl_PointSize=(.65+1.25*r+1.5*edge)*dpr;tint=mix(vec3(.16,.65,.86),vec3(.78,1.,1.),edge);}
else if(mode<3.5){p=surface(s,v,t);alpha=(.08+.24*r)*(.48+.52*edge);gl_PointSize=(6.+20.*r+12.*q)*dpr;tint=vec3(.18,.75,.95);}
else if(mode<4.5){float age=fract(a.w+t*(.075+.035*r));float ts=t-age*3.;p=surface(s,.82+.18*v,ts);float spread=age*age;p.z-=age*(.65+1.7*r)*(1.+energy*.55);p.y+=age*(.13+.65*v)+sin(r*132.+t*.4)*spread*.26;p.x+=sign(s)*spread*(.1+.44*r)+sin(r*59.)*age*.45;alpha=pow(1.-age,1.8)*(.12+.48*r)*(.55+.45*q)*(1.+energy*.35);gl_PointSize=(.65+1.3*r)*dpr;tint=mix(vec3(.16,.61,.8),vec3(.62,.95,1.),1.-age);}
else if(mode<5.5){float k=s;p=vec3(.13*sin(k*7.-t*1.15)*k,.12*sin(k*5.-t*1.2)*k,-1.0-k*1.32);alpha=(1.-k*.78)*.65;tint=vec3(.51,.91,1.);}
else if(mode<6.5){p=surface(s,v,t);alpha=.65+.26*sin(t*1.7+q*4.);gl_PointSize=(1.7+2.7*pow(q,2.))*dpr;tint=vec3(.74,1.,1.);}
else{float x=s,y=v,z=r;float drift=.045*sin(t*.21+r*23.);vec2 xy=vec2(x+drift,y+.035*cos(t*.27+r*43.));gl_Position=vec4(xy,0.,1.);gl_PointSize=(.45+1.4*pow(z,4.))*dpr;alpha=(.03+.20*pow(z,2.))*(.65+.35*sin(t*.7+a.w*50.));tint=vec3(.24,.57,.72);return;}
gl_Position=vec4(project(p),1.);}`;
const fs=`precision mediump float;varying float alpha,kind;varying vec3 tint;void main(){float a=alpha;if((kind>1.5&&kind<5.)||kind>5.5){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;if(kind>2.5&&kind<3.5){a*=exp(-r*4.8)*.105;}else{a*=exp(-r*3.4);}}gl_FragColor=vec4(tint,a*.86);}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
let program;try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}catch(e){canvas.hidden=true;console.error(e);return;}
gl.useProgram(program);const loc=gl.getAttribLocation(program,'a'),U={};for(const k of ['t','aspect','dpr','scale','mode','scroll','energy'])U[k]=gl.getUniformLocation(program,k);gl.enableVertexAttribArray(loc);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
let seed=523773;function rand(){seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;}const layers=[];function add(data,mode,type){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);layers.push({b,n:data.length/4,mode,type});}function pt(arr,s,v,r=rand(),w=rand()){arr.push(s,v,r,w);}
const mobile=matchMedia('(max-width:700px)').matches,quality=mobile?.58:1;
let dust=[];for(let i=0;i<1800*quality;i++){const x=rand()*2-1,y=rand()*2-1;const cl=Math.sin(x*11+y*7)*Math.sin(y*12-x*4);if(rand()>.27+.42*Math.max(0,cl))continue;pt(dust,x,y,rand(),rand());}add(dust,7,gl.POINTS);
const N=70,M=17,grid=[];for(let i=0;i<=N;i++){grid[i]=[];for(let j=0;j<=M;j++){let s=i/N*2-1,v=j/M;if(i>0&&i<N&&j>0&&j<M){s+=(rand()-.5)*.016;v+=(rand()-.5)*.038;}grid[i][j]=[s,v,rand(),rand()];}}
let faces=[],wire=[];const push=(arr,...vertices)=>vertices.forEach(v=>arr.push(...v));for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=grid[i][j],b=grid[i+1][j],c=grid[i][j+1],d=grid[i+1][j+1];push(faces,a,b,c,b,d,c);if(j>7||Math.abs(i/N*2-1)>.55||rand()<.31)push(wire,a,b,a,c,b,c);if(j===M-1)push(wire,c,d);if(i===N-1)push(wire,b,d);}add(faces,0,gl.TRIANGLES);add(wire,1,gl.LINES);
let skin=[],glow=[],rim=[],trail=[],tail=[];for(let i=0;i<14500*quality;i++){let s=rand()*2-1,v=1-Math.pow(rand(),2.15);if(i<2500*quality)v=rand();pt(skin,s,v);}add(skin,2,gl.POINTS);
for(let i=0;i<300*quality;i++){let s=rand()*2-1;pt(glow,s,.92+rand()*.08);}add(glow,3,gl.POINTS);
for(let i=0;i<1100;i++){let s=i/1099*2-1;pt(rim,s,.965+rand()*.035);if(i%5===0)pt(rim,s,0);}add(rim,6,gl.POINTS);
for(let i=0;i<15500*quality;i++){let s=rand()*2-1;if(i%3===0)s=Math.sign(s)*Math.pow(Math.abs(s),.52);pt(trail,s,rand(),rand(),rand());}add(trail,4,gl.POINTS);
for(let i=0;i<=170;i++)pt(tail,i/170,0,0,0);add(tail,5,gl.LINE_STRIP);
let ratio=1,w=0,h=0;function resize(){ratio=Math.min(devicePixelRatio||1,mobile?1.4:1.75);w=Math.round(canvas.clientWidth*ratio);h=Math.round(canvas.clientHeight*ratio);if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}}new ResizeObserver(resize).observe(canvas);resize();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let elapsed=2.3,last=performance.now(),p=0,previous=0,energy=0,visible=true;
new IntersectionObserver(es=>{visible=es[0].isIntersecting;}).observe(story);
document.addEventListener('visibilitychange',()=>{last=performance.now();});
function render(now){const dt=Math.max(.001,Math.min(.05,(now-last)/1000));last=now;if(visible&&!document.hidden&&w&&h){const rect=story.getBoundingClientRect(),span=Math.max(1,rect.height-stage.getBoundingClientRect().height),film=document.getElementById('film'),target=film&&!film.paused&&Number.isFinite(film.duration)&&film.duration>0?Math.max(0,Math.min(1,film.currentTime/film.duration)):Math.max(0,Math.min(1,-rect.top/span));p+=(target-p)*(1-Math.exp(-dt*9));const motion=Math.min(1,Math.abs(p-previous)/dt*3);previous=p;energy+=(motion-energy)*(1-Math.exp(-dt*5));if(!reduced.matches)elapsed+=dt*(p>=.50?.42:1+1.4*energy+.35*p);else{p=0;energy=0;elapsed=2.3;}gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(U.t,elapsed);const asp=w/Math.max(h,1);gl.uniform1f(U.aspect,asp);gl.uniform1f(U.dpr,ratio);gl.uniform1f(U.scale,Math.min(.32,asp*.19));const stop=.50,start=.42;const u=Math.max(0,Math.min(1,(p-start)/(stop-start)));const orbit=p<=start?p:p>=stop?stop:start+(stop-start)*(u+u*u-u*u*u);gl.uniform1f(U.scroll,orbit);gl.uniform1f(U.energy,energy);for(const l of layers){gl.bindBuffer(gl.ARRAY_BUFFER,l.b);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);gl.uniform1f(U.mode,l.mode);gl.drawArrays(l.type,0,l.n);}}requestAnimationFrame(render);}requestAnimationFrame(render);
})();