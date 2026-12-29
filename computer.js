/* Cartoon computer that comes apart while you scroll. Drawn in code with Three.js; markup lives in index.html (#inside). */
{
const pc=document.getElementById('inside'), one$=s=>pc.querySelector(s), all$=s=>[...pc.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion:reduce)');
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const probe=document.createElement('canvas');
if(probe.getContext('webgl2')||probe.getContext('webgl')){
  pc.classList.add('live');
  const lib=document.createElement('script');
  lib.src='https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
  lib.onload=()=>{try{start(window.THREE)}catch(e){console.error(e);pc.classList.remove('live')}};
  lib.onerror=()=>pc.classList.remove('live');
  document.head.append(lib);
}
function start(T){
const gl=new T.WebGLRenderer({canvas:one$('canvas'),antialias:true,alpha:true}), stage=one$('.pc-stage'), wires=one$('.pc-wires'), disc=one$('.pc-disc');
gl.outputEncoding=T.sRGBEncoding;
const scene=new T.Scene, cam=new T.PerspectiveCamera(28,1,.5,200), root=new T.Group; scene.add(root);
scene.add(new T.AmbientLight(0xffffff,.42)); const sun=new T.DirectionalLight(0xffffff,.75); sun.position.set(-4,7,8); scene.add(sun);

/* ---------- drawing: stepped flat colour + ink outline ---------- */
const steps=new T.DataTexture(new Uint8Array([130,205,255]),3,1,T.LuminanceFormat); steps.minFilter=steps.magFilter=T.NearestFilter; steps.needsUpdate=true;
const mats={}, paint=c=>mats[c]??=new T.MeshToonMaterial({color:new T.Color(c).convertSRGBToLinear(),gradientMap:steps});
const ink=new T.MeshBasicMaterial({color:0x010102,side:T.BackSide});
const hulls=new Map;
function hull(g,t){ // inflated copy of the shape, seen from behind: the black line
  const k=g.uuid+t; if(hulls.has(k))return hulls.get(k);
  const h=(g.index?g.toNonIndexed():g.clone()), p=h.attributes.position, n=h.attributes.normal, m={};
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*500)).join();
  for(let i=0;i<p.count;i++){const a=m[key(i)]??=new Map,nk=[n.getX(i),n.getY(i),n.getZ(i)].map(v=>v.toFixed(1)).join();a.set(nk,new T.Vector3().fromBufferAttribute(n,i))}
  const q=[]; for(let i=0;i<p.count;i++){const v=new T.Vector3; m[key(i)].forEach(a=>v.add(a)); v.normalize(); q.push(p.getX(i)+v.x*t,p.getY(i)+v.y*t,p.getZ(i)+v.z*t)}
  h.setAttribute('position',new T.Float32BufferAttribute(q,3)); hulls.set(k,h); return h}
function put(parent,g,c,x=0,y=0,z=0,t=.035){const m=new T.Mesh(g,paint(c)); if(t)m.add(new T.Mesh(hull(g,t),ink)); m.position.set(x,y,z); parent.add(m); return m}
function outline(s,w,h,r){const x=w/2-r,y=h/2-r,n=5;for(let c=0;c<4;c++)for(let i=0;i<=n;i++){const a=(c+i/n)*Math.PI/2,X=(c==1||c==2?-x:x)+Math.cos(a)*r,Y=(c>1?-y:y)+Math.sin(a)*r;s[c+i?'lineTo':'moveTo'](X,Y)}return s}
function slab(w,h,d,r=.1,hole){const b=Math.min(.05,d/4,w/4,h/4),s=outline(new T.Shape,w-2*b,h-2*b,Math.max(.005,Math.min(r,Math.min(w,h)/2-b-.004)));if(hole)s.holes.push(outline(new T.Path,...hole));
  const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:6});g.translate(0,0,-(d-2*b)/2);return g}
const tube=(r,d,n=28)=>new T.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2);

/* ---------- parts: in = assembled, out = taken apart ---------- */
const parts={}; function part(id,inn,out,o={}){const g=new T.Group;root.add(g);return (parts[id]={g,in:new T.Vector3(...inn),out:new T.Vector3(...out),...o}).g}
const cream='#fff1d6',coral='#ff7a66',green='#14936a',gold='#ffc94a',navy='#1b2440',blue='#5b86f5',white='#ffffff',steel='#c3cfdf';

const kb=part('keyboard',[0,-2.15,2.5],[0,-2.7,4.6],{w:4.4,h:2.2,pose:[.85,.25]});
{const k=new T.Group;k.rotation.x=-Math.PI/2+.12;kb.add(k);
 put(k,slab(4.2,1.5,.28,.2),cream);
 const key=slab(.29,.25,.2,.06),bar=slab(1.7,.25,.2,.06);
 for(let r=0;r<4;r++)for(let c=0;c<11;c++){if(r==3&&c>2&&c<8)continue;const m=put(k,key,(r==0&&c==0)?gold:(c==10&&r==2)?'#7cf5c4':(r==3||c==10)?coral:white,-1.75+c*.35,.48-r*.32,.2,.022);m.userData.k=c+r}
 put(k,bar,blue,0,-.48,.2,.022)}
const mouse=part('mouse',[2.75,-2.12,2.6],[2.9,-2.65,4.9]);
put(mouse,new T.SphereGeometry(.44,24,16).scale(.85,.55,1.15),blue);put(mouse,new T.SphereGeometry(.45,32,20).scale(.05,.555,1.155),navy,0,0,0,0);

const bezel=part('bezel',[0,0,.86],[0,0,4.1]);
put(bezel,slab(4.2,3.4,.3,.38,[3.3,2.4,.24]),cream); put(bezel,tube(.07,.1),'#7cf5c4',1.72,-1.44,.17,.02); put(bezel,slab(.5,.08,.06,.03),coral,-1.45,-1.45,.16,.02);

const scr=part('screen',[0,0,.7],[0,0,2.6],{w:3.7,h:2.8,pose:[.12,-.4]});
put(scr,slab(3.5,2.6,.22,.28),navy);
const fc=document.createElement('canvas');fc.width=768;fc.height=560;const fx=fc.getContext('2d'),ft=new T.CanvasTexture(fc);ft.encoding=T.sRGBEncoding;
{const f=new T.Mesh(new T.PlaneGeometry(3.2,2.33),new T.MeshBasicMaterial({map:ft,transparent:true}));f.position.z=.125;scr.add(f)}

const cpu=part('cpu',[-.45,.15,.42],[-.45,-.1,1.45],{w:1.4,h:1.4,pose:[.35,-.5]});
put(cpu,slab(1.02,1.02,.14,.08),navy,0,0,0,.03);put(cpu,slab(.68,.68,.12,.1),blue,0,0,.1,.03);
{const s=new T.Shape;for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?.08:.25;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}const g=new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false});put(cpu,g,gold,0,0,.16,.018);
 const pin=slab(.09,.16,.06,.02);for(let i=0;i<5;i++)for(let q=0;q<4;q++){const a=q*Math.PI/2,o=-.36+i*.18,m=put(cpu,pin,gold,Math.cos(a)*o-Math.sin(a)*-.57,Math.sin(a)*o+Math.cos(a)*-.57,-.02,.018);m.rotation.z=a}}

const ram=part('ram',[.92,.15,.45],[1.05,1.95,1.45],{w:1.2,h:2.2,pose:[.15,-.55]});
for(const x of [-.17,.17]){put(ram,slab(.12,1.8,.42,.03),x<0?gold:coral,x,0,0,.028);for(let i=0;i<4;i++)put(ram,slab(.06,.3,.24,.02),navy,x+.07,-.62+i*.41,.02,.015)}

const mb=part('board',[0,0,.22],[0,0,.1],{w:3.5,h:2.6,pose:[.3,-.45]});
put(mb,slab(3.3,2.4,.13,.14),green);put(mb,slab(1.2,1.2,.08,.06),'#0d6b4d',-.45,.15,.09,.02);
for(const x of [.75,1.09])put(mb,slab(.18,1.9,.1,.03),navy,x,.15,.1,.02);
for(let i=0;i<4;i++)put(mb,tube(.1,.26,16),i%2?coral:steel,-1.42,.75-i*.36,.18,.022);
for(const [x,y,w,h] of [[-.45,.95,1.1,.06],[-.45,1.05,1.1,.04],[-.3,-.68,1.3,.05],[-.3,-.8,1.5,.05],[.3,.4,.4,.05],[.3,.05,.4,.05]])put(mb,slab(w,h,.03,.01),'#7cf5c4',x,y,.075,0);
for(let i=0;i<3;i++)put(mb,slab(.32,.22,.22,.04),steel,-1.1+i*.45,-1,.16,.022);put(mb,slab(.6,.2,.12,.04),gold,.95,-1,.12,.022);

const hd=part('drive',[-.7,-.4,-.12],[-.2,-.2,-1.4],{w:1.9,h:2.3,pose:[.3,-.5]});
put(hd,slab(1.5,1.9,.26,.14),blue);put(hd,tube(.6,.08,40),steel,0,.25,.16,.028);put(hd,tube(.2,.1),white,0,.25,.2,.022);
{const a=put(hd,slab(.13,.95,.07,.05),coral,.28,-.2,.25,.022);a.rotation.z=.5;put(hd,tube(.13,.12),coral,.5,-.62,.24,.022);put(hd,slab(.5,.24,.04,.04),white,-.35,-.68,.14,.018)}

const fan=part('fan',[.55,.2,-.35],[0,0,-2.9],{w:2.4,h:2.4,pose:[.2,-.5]}), rotor=new T.Group;
{put(fan,(()=>{const s=outline(new T.Shape,2.1,2.1,.24),h=new T.Path;h.absarc(0,0,.93,0,Math.PI*2);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth:.26,bevelThickness:.04,bevelSize:.03,bevelSegments:2,curveSegments:20});g.translate(0,0,-.13);return g})(),navy);
 for(const x of [-1,1])for(const y of [-1,1])put(fan,tube(.08,.06,14),steel,x*.87,y*.87,.19,.018);
 fan.add(rotor);const s=new T.Shape;s.moveTo(-.1,.2);s.quadraticCurveTo(-.42,.55,-.2,.84);s.quadraticCurveTo(.12,.92,.32,.76);s.quadraticCurveTo(.02,.5,.12,.2);
 const g=new T.ExtrudeGeometry(s,{depth:.05,bevelThickness:.02,bevelSize:.02,bevelSegments:1,curveSegments:8});
 for(let i=0;i<6;i++){const b=put(rotor,g,i%2?'#7cf5c4':white,0,0,0,.024);b.rotation.set(0,0,i*Math.PI/3)}put(rotor,tube(.27,.26),coral,0,0,.06,.028)}

const shell=part('shell',[0,0,-.12],[0,0,-4.9]);
put(shell,slab(4.2,3.4,1.65,.38,[3.75,2.95,.24]),coral);put(shell,slab(3.9,3.1,.12,.3),'#e85f4e',0,0,-.74,.02);
for(let i=0;i<5;i++)put(shell,slab(1.8,.1,.05,.04),navy,0,.5-i*.25,-.67,0);
const foot=part('foot',[0,-1.95,-.1],[0,-2.75,-2.6]);
put(foot,slab(1.1,.6,.7,.1),'#e85f4e',0,.12,0);put(foot,slab(2.5,.24,1.5,.11),coral,0,-.2,.1);

const order=['keyboard','mouse','bezel','screen','cpu','ram','foot','shell','fan','drive','board'];
const focus=['screen','keyboard','cpu','ram','board','drive','fan'];
const veil=new T.Mesh(new T.PlaneGeometry(400,400),new T.MeshBasicMaterial({color:new T.Color(0x0b0d10).convertSRGBToLinear(),transparent:true,opacity:0,depthWrite:false}));scene.add(veil);

/* ---------- face ---------- */
let faceKey='';
function face(blink,wow,lx,ly){const k=[blink,wow.toFixed(1),lx.toFixed(1),ly.toFixed(1)].join();if(k===faceKey)return;faceKey=k;
 const c=fx;c.clearRect(0,0,768,560);c.fillStyle='#ffffff14';c.beginPath();c.moveTo(60,20);c.lineTo(250,20);c.lineTo(110,540);c.lineTo(20,540);c.lineTo(20,170);c.fill();
 c.fillStyle=c.strokeStyle='#7cf5c4';c.lineCap='round';c.lineWidth=20;
 for(const x of [250,518]){const X=x+lx*22,Y=225+ly*16;if(blink){c.beginPath();c.moveTo(X-44,Y);c.lineTo(X+44,Y);c.stroke()}else{c.beginPath();c.ellipse(X,Y,mix(40,48,wow),mix(62,66,wow),0,0,7);c.fill();c.save();c.fillStyle='#fff';c.beginPath();c.arc(X+14,Y-24,13,0,7);c.fill();c.restore()}}
 c.fillStyle='#ff7a66';for(const x of [150,618]){c.beginPath();c.ellipse(x,335,40,22,0,0,7);c.fill()}
 c.fillStyle='#7cf5c4';c.beginPath();if(wow>.5)c.ellipse(384+lx*12,390,34,44,0,0,7);else{c.arc(384+lx*12,345,74,.1,Math.PI-.1);c.closePath()}c.fill();ft.needsUpdate=true}

/* ---------- labels ---------- */
const secs=all$('.pc-step');
const go=i=>{const b=secs[i].getBoundingClientRect();scrollTo({top:scrollY+(tall?b.bottom-H:b.top+b.height/2-H/2),behavior:still.matches?'auto':'smooth'})};
const NS='http://www.w3.org/2000/svg',tags=all$('.pc-tag').map((b,i)=>{b.onclick=()=>go(i+2);const l=document.createElementNS(NS,'line'),d=document.createElementNS(NS,'circle');d.setAttribute('r',5);wires.append(l,d);return{id:focus[i],b,l,d,w:0}});

/* ---------- scroll and camera ---------- */
let W=1,H=1,tall=false,keys=[],sNow=0,px=0,py=0;
function size(){W=stage.clientWidth;H=stage.clientHeight;tall=W/H<=1;gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.setSize(W,H,false);cam.aspect=W/H;
 keys=secs.map((e,i)=>{const t=e.getBoundingClientRect().top+scrollY,h=e.offsetHeight;return i==0?[0,t]:i==1?[t+(h-H)*.6,t+h-H]:tall&&i<9?[t+h-H-H*.05,t+h-H+H*.12]:[t+h/2-H/2-(i<9?H*.12:H*.1),t+h/2-H/2+H*.12]});
 tags.forEach(t=>t.w=t.b.offsetWidth)}
function where(y){for(let i=0;i<keys.length;i++){if(y<=keys[i][1]){if(y>=keys[i][0]||!i)return i;return i-1+(y-keys[i-1][1])/(keys[i][0]-keys[i-1][1])}}return 9}
new ResizeObserver(size).observe(stage);new ResizeObserver(size).observe(document.body);tags.forEach(t=>new ResizeObserver(size).observe(t.b));
let seen=false;new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting}).observe(pc);
addEventListener('pointermove',e=>{px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1},{passive:true});
const tan=Math.tan(14*Math.PI/180),need=(w,h,aw,ah)=>Math.max(h/ah,w/(aw*W/H))/(2*tan);
const v=new T.Vector3,q=new T.Quaternion,qi=new T.Quaternion,eu=new T.Euler,one=new T.Quaternion;
function frame(ms){requestAnimationFrame(frame);if(!seen||!keys.length)return;
 const calm=still.matches,t=calm?1:ms/1000,want=where(scrollY);sNow=calm?want:Math.abs(want-sNow)<.0005?want:mix(sNow,want,.14);const s=sNow;
 const e=s<1?s:s>8?1-ease(s-8):1, ov=ease(clamp(s,0,1)), cards=ease(s-1)*(1-ease((s-8))), last=ease(s-8);
 // framing for each moment
 const dA=tall?need(6.7,6.2,1,.52):need(5.8,6.6,.6,.96), dB=tall?need(9.2,10.4,.96,.8):need(10.4,8.2,.94,.8);
 const D=mix(dA,dB,s>8?1-ease((s-8.35)/.65):ease(s*2)), side=s<1?1-ov:Math.max(cards,last);
 const ox=tall?0:-.2*W*side, oy=tall?(s<1?-.14*(1-ov):.19*cards+.1*last)*H:0;
 cam.position.set(0,0,D);cam.near=D*.2;cam.far=D*2;cam.setViewOffset(W,H,ox,oy,W,H);cam.updateMatrixWorld();
 const o=s>8?1-last:ov;
 root.rotation.set(mix(.16,tall?.78:.34,o),mix(-.38,tall?-.62:-.98,o)+(calm?0:px*.05),0);
 root.position.set(mix(0,tall?-.1:-.2,o),mix(.45,tall?.1:.6,o)+Math.sin(t*1.5)*.05*(1-o),0);root.updateMatrixWorld();qi.copy(root.quaternion).invert();
 let dim=0;
 order.forEach((id,i)=>{const P=parts[id],k=ease(e*2.1-i*.11);P.g.position.lerpVectors(P.in,P.out,k);P.g.position.y+=Math.sin(t*1.3+i)*.05*k+Math.sin(k*Math.PI)*.25;P.g.scale.setScalar(1);P.g.quaternion.identity();
  const n=focus.indexOf(id);if(n<0)return;const f=ease(1.25-Math.abs(s-n-2)*1.75);if(f<=0)return;dim=Math.max(dim,f);
  const z=D*.5,vh=2*D*.5*tan,sc=Math.min(vh*W/H*(tall?.7:.44)/P.w,vh*(tall?.44:.62)/P.h);
  v.set(0,0,z).sub(root.position).applyQuaternion(qi);P.g.position.lerp(v,f);P.g.scale.setScalar(mix(1,sc,f));
  eu.set(P.pose[0],P.pose[1]+Math.sin(t*.8)*.18,0);q.setFromEuler(eu).premultiply(qi);P.g.quaternion.copy(one).slerp(q,f)});
 veil.position.z=D*.3;veil.material.opacity=dim*.62;
 rotor.rotation.z=-t*(calm?0:4);
 const kf=ease(1.25-Math.abs(s-3)*1.75);kb.children[0].children.forEach(m=>{if(m.userData.k!=null)m.position.z=.2-.08*kf*Math.max(0,Math.sin(t*5-m.userData.k*.9))});
 face(!calm&&t%4<.13,s>.12&&s<1.6?1:0,calm?0:px,calm?0:py);
 disc.style.transform=`translate(${-ox}px,${-oy}px) scale(${mix(tall?.92:.84,tall?1.5:1.12,o)*mix(1,tall?.62:.78,cards)})`;
 gl.render(scene,cam);
 // labels of the exploded view
 const a=ease((s-.8)*5.5)*(1-ease((s-1.05)*4)),on=a>.02;for(const x of [one$('.pc-tags'),wires]){x.style.visibility=on?'visible':'hidden';x.style.opacity=a}
 if(on){tags.forEach(g=>{parts[g.id].g.getWorldPosition(v).project(cam);g.x=(v.x+1)*W/2;g.y=(1-v.y)*H/2});
  const low=tall?null:['keyboard','cpu','drive'],row=(l,fn)=>l.forEach(fn);
  if(!tall){for(const up of [1,0]){const l=tags.filter(g=>low.includes(g.id)!=up).sort((m,n)=>m.x-n.x);let edge=16;row(l,g=>{g.tx=clamp(g.x-g.w/2,edge,W-g.w-16);edge=g.tx+g.w+14;g.ty=up?Math.max(80,H*.1+10):H*.9-44;g.ax=g.tx+g.w/2;g.ay=up?g.ty+44:g.ty})}}
  else{const l=[...tags].sort((m,n)=>m.y-n.y);row(l,(g,i)=>{const left=i%2;g.ty=H*.12+i*(H*.76-44)/6;g.tx=left?12:W-g.w-12;g.ax=left?g.tx+g.w:g.tx;g.ay=g.ty+22})}
  tags.forEach(g=>{g.b.style.transform=`translate(${Math.round(g.tx)}px,${Math.round(g.ty)}px)`;for(const[k,n]of Object.entries({x1:g.ax,y1:g.ay,x2:g.x,y2:g.y}))g.l.setAttribute(k,n);g.d.setAttribute('cx',g.x);g.d.setAttribute('cy',g.y)})}
}
size();requestAnimationFrame(frame);
}
}
