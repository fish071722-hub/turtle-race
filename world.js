// The 3D beach: baby sea turtles race over the sand into the sea.
// x runs along the race (0 = start, LEN = water), y is up, z is across the lanes.
// Everything is built from simple shapes here; three.min.js is the only library.
'use strict';
var World3D=(()=>{
if(!window.THREE)return null;
const{Scene,PerspectiveCamera,WebGLRenderer,Group,Mesh,InstancedMesh,Object3D,BufferGeometry,Float32BufferAttribute,SphereGeometry,CylinderGeometry,ConeGeometry,TorusGeometry,BoxGeometry,PlaneGeometry,DodecahedronGeometry,CircleGeometry,MeshStandardMaterial,MeshLambertMaterial,MeshBasicMaterial,HemisphereLight,DirectionalLight,Color,Vector3,Matrix4,Quaternion,Euler,CanvasTexture,Fog,DoubleSide,SRGBColorSpace,PCFShadowMap,DynamicDrawUsage,mergeGeometries}=THREE;
const LEN=46,SEA=-.55,PI=Math.PI,V=(x=0,y=0,z=0)=>new Vector3(x,y,z),C=c=>new Color(c);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt)),rnd=(a,b)=>a+Math.random()*(b-a);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// ---------- small modelling kit: every part is one colour, parts are merged into one mesh
const at=(p=[0,0,0],r=[0,0,0],s=1)=>new Matrix4().compose(V(...p),new Quaternion().setFromEuler(new Euler(...r)),Array.isArray(s)?V(...s):V(s,s,s));
function part(g,c,m){
  if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');if(m)g.applyMatrix4(m);const n=g.attributes.position.count,a=new Float32Array(n*3);c=C(c);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new Float32BufferAttribute(a,3));return g;
}
const ball=(c,p,s,r,d=14)=>part(new SphereGeometry(1,d,Math.round(d*.7)),c,at(p,r,s)),tube=(c,p,r,a,b,h,n=10)=>part(new CylinderGeometry(a,b,h,n),c,at(p,r)),box=(c,p,s,r)=>part(new BoxGeometry(1,1,1),c,at(p,r,s));
const M={toy:new MeshStandardMaterial({vertexColors:true,roughness:.5}),set:new MeshLambertMaterial({vertexColors:true,side:DoubleSide})};
// ---------- turtle, facing +x, about 2.6 long
const SKIN='#86C98B',SKIN2='#6DB377',EYE='#16232A',cache={};
const keep=(k,f)=>cache[k]||(cache[k]=f());
function shellGeo(c){
  const base=C(c).lerp(C('#1B1420'),.12),plate=C(c).lerp(C('#ffffff'),.2),hi=C(c).lerp(C('#ffffff'),.36),A=[1.18,.86,.98],l=[part(new SphereGeometry(1,28,14,0,PI*2,0,PI/2),base,at([0,.08,0],[0,0,0],A))];
  const put=(th,ph,r,h,cc)=>{const n=V(Math.sin(th)*Math.cos(ph)/A[0],Math.cos(th)/A[1],Math.sin(th)*Math.sin(ph)/A[2]).normalize(),p=[A[0]*Math.sin(th)*Math.cos(ph),.08+A[1]*Math.cos(th),A[2]*Math.sin(th)*Math.sin(ph)],q=new Quaternion().setFromUnitVectors(V(0,1,0),n);l.push(part(new CylinderGeometry(r*.8,r,h,6),cc,new Matrix4().compose(V(...p),q,V(1,1,1))))};
  put(0,0,.42,.12,hi);for(let i=0;i<6;i++)put(.86,i*PI/3+PI/6,.37,.12,plate);for(let i=0;i<12;i++)put(1.34,i*PI/6,.23,.1,hi);
  l.push(part(new TorusGeometry(1,.115,8,32),'#F6E4B4',at([0,.06,0],[PI/2,0,0],[1.2,1,1])),ball('#F6E4B4',[0,.02,0],[1.12,.2,.92]),part(new ConeGeometry(.16,.55,8),SKIN,at([-1.32,.02,0],[0,0,PI/2+.15])));
  return mergeGeometries(l);
}
const HATS=[
  ()=>[part(new TorusGeometry(.43,.05,8,18,PI),'#24313A',at([.52,.3,0],[0,PI/2,0])),...[1,-1].flatMap(s=>[part(new CylinderGeometry(.19,.19,.13,16),'#24313A',at([.52,.27,s*.42],[PI/2,0,0])),part(new CylinderGeometry(.13,.13,.15,16),'#FFC83D',at([.52,.27,s*.45],[PI/2,0,0]))])],   // headphones
  ()=>[part(new SphereGeometry(.4,16,8,0,PI*2,0,PI/2),'#FFFFFF',at([.48,.42,0])),part(new CylinderGeometry(.36,.36,.05,16),'#E8483A',at([.82,.45,0],[0,0,-.12],[1,1,.85])),ball('#E8483A',[.48,.83,0],.06)],   // cap
  ()=>[...[1,-1].map(s=>part(new CylinderGeometry(.17,.17,.05,18),'#1A2530',at([.9,.36,s*.2],[0,-s*.28,PI/2]))),box('#FFC83D',[.93,.4,0],[.05,.05,.16]),...[1,-1].map(s=>box('#FFC83D',[.66,.4,s*.39],[.5,.05,.04],[0,s*.12,0]))],   // sunglasses
  ()=>[part(new ConeGeometry(.24,.62,18),'#F2559A',at([.44,.88,0],[0,0,.12])),ball('#FFE066',[.405,1.2,0],.09),part(new TorusGeometry(.2,.035,6,16),'#FFE066',at([.47,.66,0],[PI/2-.0,.12,0]))],   // party hat
  ()=>[...Array.from({length:6},(_,i)=>ball('#FFFFFF',[.5+Math.cos(i*PI/3)*.13,.52+Math.sin(i*PI/3)*.13,.36],[.09,.09,.05])),ball('#FFB400',[.5,.52,.4],.08)]];   // flower
const headGeo=h=>mergeGeometries([part(new CylinderGeometry(.24,.32,.6,14),SKIN,at([.1,.06,0],[0,0,-PI/2+.35])),ball(SKIN,[.55,.24,0],[.44,.4,.4],[0,0,0],20),ball('#A5DBA2',[.72,.12,0],[.28,.2,.27]),
  ...[1,-1].flatMap(s=>[ball('#FFFFFF',[.76,.38,s*.23],[.13,.155,.13]),ball(EYE,[.845,.385,s*.26],[.065,.095,.07]),ball('#FFFFFF',[.895,.43,s*.27],.026),ball('#F49A8C',[.78,.15,s*.31],[.08,.055,.05])]),
  part(new TorusGeometry(.13,.02,6,14,PI),EYE,at([.965,.14,0],[0,PI/2,PI])),...HATS[h]()]);
const legGeo=(a,b,c)=>mergeGeometries([ball(SKIN,[0,0,b*.72],[a,c,b]),ball(SKIN2,[-.03,c*.55,b*.8],[a*.55,c*.6,b*.6])]);
function makeTurtle(c,look=0){
  const g=new Group(),body=new Group(),m=(geo,p)=>{const x=new Mesh(geo,M.toy);x.castShadow=true;if(p)x.position.set(...p);return x};
  const shell=m(keep('s'+c,()=>shellGeo(c))),head=m(keep('h'+look%5,()=>headGeo(look%5)),[1,.22,0]),F=keep('f',()=>legGeo(.3,.72,.09)),B=keep('b',()=>legGeo(.22,.42,.08));
  const legs=[m(F,[.62,.02,.68]),m(F,[.62,.02,-.68]),m(B,[-.72,.02,.6]),m(B,[-.72,.02,-.6])];legs[1].scale.z=legs[3].scale.z=-1;
  body.add(shell,head,...legs);g.add(body);let ph=Math.random()*9,hide=0,run=0,t=Math.random()*20;
  return{g,body,head,
    // o: {run 0..1, hide 0..1, swim, happy}
    step(dt,o){
      t+=dt;run=ease(run,o.run||0,6,dt);hide=ease(hide,o.hide||0,14,dt);ph+=dt*(o.swim?4.2:3+run*13);const s=Math.sin(ph),k=Math.cos(ph),idle=1-run,h=1-hide;
      const amp=o.swim?.75:.12+run*.62,lift=o.swim?.35:.04+run*.3;
      legs.forEach((l,i)=>{const side=i%2?-1:1,q=(i===0||i===3)?1:-1,front=i<2,ang=(front?-.45:.5)+(o.swim?s:s*q)*amp*(front?1:.55);l.rotation.set(side*((o.swim?k:k*q)*lift*-1+.12),side*ang*-1,0);l.scale.set(mix(.25,1,h),mix(.25,1,h),side*mix(.2,1,h))});
      head.position.x=1-hide*.72;head.position.y=.22+Math.sin(t*1.7)*.03*idle;head.scale.setScalar(mix(.35,1,h));head.rotation.set(0,Math.sin(t*.9)*.28*idle*h,(o.happy?Math.sin(t*9)*.14+.1:Math.sin(t*2.1)*.04)+run*s*.06);
      body.position.y=Math.abs(s)*.13*run-hide*.06;body.rotation.set(run*k*.07+hide*Math.sin(t*26)*.05,0,run*s*.045+(o.swim?.06+Math.sin(t*2)*.06:0));
    }};
}
// ---------- sand shark, facing +x, about 5 long; it swims half under the sand
function makeShark(){
  const g=new Group(),body=new Group(),m=l=>{const x=new Mesh(mergeGeometries(l),M.toy);x.castShadow=true;return x},A='#5D8096',B='#46647A',W='#EEF4F6',R='#B0302C',fin=(c,p,r,s)=>part(new ConeGeometry(.62,1.500,14),c,at(p,r,s));
  const teeth=(y,up,x0,w)=>Array.from({length:9},(_,i)=>{const a=(i-4)/4*1.250;return part(new ConeGeometry(.075,.2,6),'#FFFFFF',at([x0+Math.cos(a)*.62,y,Math.sin(a)*w],[up?0:PI,0,0]))});
  const main=m([ball(A,[0,.1,0],[2.050,.78,.82],[0,0,0],24),ball(A,[1.350,.28,0],[1.120,.52,.68],[0,0,-.06],22),ball(W,[-.1,-.16,0],[1.850,.6,.74],[0,0,0],20),ball(R,[1.300,.0,0],[.98,.2,.55],[0,0,0],16),
    fin(B,[-.15,1.250,0],[0,0,.42],[1,1,.2]),...[1,-1].flatMap(s=>[fin(B,[.35,-.15,s*1.050],[s*1.850,0,.5],[.8,1,.2]),ball('#FFFFFF',[1.620,.62,s*.47],[.2,.22,.14],[0,0,0],12),ball(EYE,[1.740,.62,s*.53],[.1,.12,.09],[0,0,0],10),box('#24313A',[1.640,.86,s*.5],[.5,.09,.14],[s*.25,0,-.38]),...[0,1,2].map(i=>box(B,[.62-i*.17,.2,s*.76],[.05,.42,.05],[0,0,.2])),ball('#24313A',[2.350,.42,s*.16],.045,[0,0,0],6)]),...teeth(.0,false,1.550,.5)]);
  const jaw=m([ball(W,[.72,-.13,0],[.92,.2,.52],[0,0,0],16),ball(R,[.72,-.04,0],[.82,.14,.44],[0,0,0],14),...teeth(.08,true,.95,.42)]);jaw.position.set(.62,-.12,0);
  const tail=m([ball(A,[-.45,0,0],[.8,.36,.3],[0,0,0],12),fin(B,[-1.350,.62,0],[0,0,.75],[.8,1.050,.2]),fin(B,[-1.250,-.42,0],[0,0,2.300],[.65,.75,.2])]);tail.position.set(-1.750,.12,0);
  body.add(main,jaw,tail);g.add(body);return{g,body,jaw,tail};
}
// ---------- ground
const bump=(x,z)=>Math.sin(x*.21+z*.13)*.5+Math.sin(x*.09-z*.27+2)*.6+Math.sin(x*.53+z*.41)*.13;
function ground(x,z,Zh){const off=smooth((Math.abs(z)-Zh-1.5)/12),b=smooth((-x-9)/16),k=smooth((x-LEN+3)/22);return(Math.max(off,b)*(bump(x,z)*.9+1)+b*1.6)*(1-smooth((x-LEN+14)/14))-4.6*k}
function sandMesh(Zh){
  const g=new PlaneGeometry(190,170,150,110).rotateX(-PI/2),p=g.attributes.position,c=new Float32Array(p.count*3),dry=C('#EDCF97'),lite=C('#F8E3B6'),wet=C('#C99F62');
  for(let i=0;i<p.count;i++){const x=p.getX(i)+18,z=p.getZ(i),y=ground(x,z,Zh);p.setXYZ(i,x,y,z);const q=dry.clone().lerp(lite,clamp(.5+bump(x*2.3,z*2.1)*.35)).lerp(wet,smooth((-y-.12)/.55));c.set([q.r,q.g,q.b],i*3)}
  g.setAttribute('color',new Float32BufferAttribute(c,3));g.computeVertexNormals();const m=new Mesh(g,M.set);m.receiveShadow=true;return m;
}
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=8;return t};
const FONT="800 1em 'PingFang SC','Noto Sans SC','Noto Sans CJK SC','Apple SD Gothic Neo','Malgun Gothic','Noto Sans CJK KR',Arial,sans-serif";
const font=px=>FONT.replace('1em',px+'px');
function track(Zh,N,lanes){                                   // sand lanes with numbered bar lines
  const t=tex(2048,1024,(g,w,h)=>{
    for(let i=0;i<lanes;i++){g.fillStyle=i%2?'#F0CF8C':'#F9E0A8';g.fillRect(0,i*h/lanes,w,h/lanes+1)}
    g.globalAlpha=.5;g.fillStyle='#C99A55';for(let i=0;i<2600;i++)g.fillRect(Math.random()*w,Math.random()*h,2,2);g.globalAlpha=1;
    g.setLineDash([26,18]);g.strokeStyle='#FFFFFF';g.lineWidth=4;for(let i=1;i<lanes;i++){g.beginPath();g.moveTo(0,i*h/lanes);g.lineTo(w,i*h/lanes);g.stroke()}g.setLineDash([]);
    const sx=w/LEN,sy=h/(Zh*2);const st=Math.ceil(N/16);for(let i=0;i<=N;i++){if(i%st&&i!==N)continue;const x=i*w/N;g.fillStyle=i?'#FFFFFF':'#E8483A';g.fillRect(x-(i===N?10:5),0,i?9:16,h)}
    g.fillStyle='rgba(190,120,50,.42)';g.textAlign='center';g.textBaseline='middle';const px=Math.min(LEN*st/N*.62,4,Zh*.9);
    for(let i=0;i<N;i+=st)for(const v of Zh>9?[.25,.75]:[.5]){g.save();g.translate((i+st/2)*w/N,h*v);g.scale(sx/60,sy/60);g.font=font(60*px);g.fillText(i+1,0,0);g.restore()}
  });
  const m=new Mesh(new PlaneGeometry(LEN,Zh*2).rotateX(-PI/2),new MeshLambertMaterial({map:t}));m.position.set(LEN/2,.03,0);m.receiveShadow=true;return m;
}
function arch(x,Zh,bg,fg,text,h){
  const g=new Group(),w=Zh*2+2.4,l=[];[1,-1].forEach(s=>{for(let i=0;i<8;i++)l.push(tube(i%2?'#FFFFFF':bg,[0,(i+.5)*h/8,s*w/2],[0,0,0],.2,.2,h/8,12));l.push(ball(fg,[0,h+.25,s*w/2],.36))});
  const p=new Mesh(mergeGeometries(l),M.toy);p.castShadow=true;const bh=1.700,tw=Math.max(2,Math.round(w/11));
  const b=new Mesh(new PlaneGeometry(w,bh),new MeshBasicMaterial({map:tex(2048,Math.round(2048*bh/w),(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.fillRect(0,0,W,H*.07);c.fillRect(0,H*.93,W,H*.07);c.textAlign='center';c.textBaseline='middle';c.font=font(H*.56);for(let i=0;i<tw;i++)c.fillText(text,W*(i+.5)/tw,H*.53)}),side:DoubleSide}));
  b.rotation.y=PI/2;b.position.y=h-.7;g.add(p,b);g.position.x=x;return g;
}
function startFlags(Zh){
  const l=[];[1,-1].forEach(s=>{const z=s*(Zh+1.300);for(let i=0;i<7;i++)l.push(tube(i%2?'#FFFFFF':'#E8483A',[-.4,(i+.5)*.62,z],[0,0,0],.13,.13,.62,10));l.push(ball('#FFC928',[-.4,4.500,z],.26));
    for(let r=0;r<4;r++)for(let c=0;c<6;c++)l.push(box((r+c)%2?'#18242B':'#FFFFFF',[-.7-c*.4,4.100-r*.36,z+Math.sin(c*.9)*.12],[.4,.36,.05]))});
  const m=new Mesh(mergeGeometries(l),M.toy);m.castShadow=true;return m;
}
// ---------- scenery, all merged into one mesh
function palm(x,z,y,s,lean,l){
  let px=0,py=0,a=lean;const root=at([x,y-.2,z],[0,rnd(0,6),0],s),put=(g,m)=>{g.applyMatrix4(m);l.push(g)};
  for(let i=0;i<8;i++){const h=.95;put(tube(i%2?'#A9743F':'#B98350',[px+Math.sin(a)*h/2,py+Math.cos(a)*h/2,0],[0,0,-a],.2-.012*i,.27-.012*i,h,8),root);px+=Math.sin(a)*h;py+=Math.cos(a)*h;a*=.9}
  for(let i=0;i<9;i++){const g=new PlaneGeometry(3.4,.95,7,2).rotateX(-PI/2).translate(1.7,0,0),p=g.attributes.position;for(let k=0;k<p.count;k++){const u=p.getX(k),v=p.getZ(k);p.setY(k,.55*Math.sin(u*.75)-u*u*.17-Math.abs(v)*.5);p.setZ(k,v*Math.sin(clamp(u/3.4+.08)*PI)**.6)}g.computeVertexNormals();put(part(g,i%2?'#3E9E57':'#58B665',at([px,py,0],[0,i*PI*2/9+rnd(-.15,.15),0])),root)}
  for(let i=0;i<3;i++)put(ball('#7A4A25',[px+Math.cos(i*2.1)*.25,py-.2,Math.sin(i*2.1)*.25],.2,[0,0,0],8),root);
}
function crab(){return mergeGeometries([ball('#EE5A3C',[0,.35,0],[.42,.28,.55]),...[1,-1].flatMap(s=>[tube('#EE5A3C',[.2,.68,s*.18],[0,0,0],.035,.035,.3,6),ball('#FFFFFF',[.22,.86,s*.18],.1),ball(EYE,[.3,.87,s*.18],.05),ball('#F4805F',[.35,.75,s*.72],[.2,.26,.15]),tube('#EE5A3C',[.15,.5,s*.6],[s*.8,0,0],.06,.06,.4,6),...[0,1,2].map(i=>tube('#D9472B',[-.22+i*.2,.16,s*.6],[s*1.050,0,0],.035,.03,.45,5))])])}
function scenery(Zh,mode){
  const l=[],G=(x,z)=>ground(x,z,Zh),far=-Zh-4,open=mode==='race';
  const P=open?[[-14,far-3],[-7,far-7],[3,far-5],[12,far-9],[20,far-5],[29,far-8],[37,far-5],[-19,-3],[-22,far-9],[9,far-17],[25,far-18],[-17,Zh-3]]:[[LEN-12,-Zh-8],[LEN-16,-Zh-13],[LEN-6,-Zh-16],[LEN-12,Zh+8],[LEN-17,Zh+13],[LEN-7,Zh+17],[LEN-24,-Zh-12],[LEN-23,Zh+12]];
  P.forEach(([x,z],i)=>palm(x,z,G(x,z),1.100+(i%3)*.22,.18+(i%4)*.09,l));
  for(let i=0;i<46;i++){const x=rnd(-20,LEN-2),s=Math.random()<.3?1:-1,z=s>0?Zh+rnd(2.5,14):far-rnd(-1.5,22);if(!open&&Math.abs(z)<Zh+3)continue;const y=G(x,z),k=i%5;
    if(k===0)l.push(part(new DodecahedronGeometry(rnd(.35,1.100)),i%2?'#A7A39A':'#8F8B86',at([x,y+.1,z],[rnd(0,3),rnd(0,3),0],[1,.7,1])));
    else if(k===1)for(let j=0;j<5;j++)l.push(ball('#FF8A5B',[x+Math.cos(j*1.257)*.26,y+.08,z+Math.sin(j*1.257)*.26],[.26,.08,.11],[0,-j*1.257,0],8));
    else if(k===2)l.push(part(new ConeGeometry(.24,.62,10),'#FBE3D0',at([x,y+.15,z],[1.300,rnd(0,6),0])),part(new TorusGeometry(.16,.045,6,12),'#F0A48C',at([x,y+.15,z],[0,rnd(0,6),0])));
    else if(k===3)for(let j=0;j<6;j++)l.push(part(new ConeGeometry(.06,rnd(.5,1),4),'#7DB45A',at([x+rnd(-.3,.3),y+.3,z+rnd(-.3,.3)],[rnd(-.3,.3),0,rnd(-.3,.3)])));
    else l.push(ball(['#FFFFFF','#F7B6C2','#FFD79A'][i%3],[x,y+.05,z],[.2,.08,.17],[0,rnd(0,6),0],8))}
  [[open?8:LEN-20,open?far-2.500:-Zh-6,'#E8483A'],[open?33:LEN-19,open?far-3:Zh+6,'#1F9FC4'],[open?-10:LEN-9,open?far-1.500:Zh+22,'#FFB92E']].forEach(([x,z,c])=>{const y=G(x,z);l.push(tube('#FFFFFF',[x,y+1.700,z],[.12,0,0],.07,.07,3.600,8));for(let i=0;i<10;i++){const g=new ConeGeometry(2.200,.9,1,1,true,i*PI/5,PI/5);l.push(part(g,i%2?'#FFFFFF':c,at([x,y+3.450,z-.2],[.12,0,0])))}l.push(box(c,[x+1.900,y+.06,z+.6],[2.600,.05,1.300],[0,.3,0]),box('#FFFFFF',[x+1.900,y+.09,z+.6],[2.600,.03,.3],[0,.3,0]))});
  // far islands and a boat
  [[LEN+95,-60,16],[LEN+120,28,22],[LEN+80,75,12]].forEach(([x,z,s])=>{l.push(ball('#6FB08A',[x,-1,z],[s,s*.42,s*.8],[0,0,0],12),ball('#5B9C7C',[x+s*.7,-1,z+s*.5],[s*.6,s*.28,s*.5],[0,0,0],12),ball('#F2DBA4',[x-2,-1,z],[s*1.150,1.200,s*.95],[0,0,0],12))});
  const bx=LEN+48,bz=-24;l.push(part(new CylinderGeometry(1,.55,5,4,1),'#FFFFFF',at([bx,.2,bz],[0,PI/4,PI/2],[1.200,1,1.200])),tube('#8A5A30',[bx,3.200,bz],[0,0,0],.08,.08,5.500,6));const sail=new BufferGeometry();sail.setAttribute('position',new Float32BufferAttribute([0,0,0,0,4.600,0,0,.2,2.800,0,0,-.2,0,4.200,-.2,0,.2,-1.900],3));sail.computeVertexNormals();l.push(part(sail,'#E8483A',at([bx,1.200,bz])));
  const m=new Mesh(mergeGeometries(l),M.set);m.castShadow=true;return m;
}
// ---------- sea: moving low-poly waves and a foam line
function sea(){
  const g=new PlaneGeometry(250,340,76,96).rotateX(-PI/2).translate(LEN+123,0,0),p=g.attributes.position;p.setUsage(DynamicDrawUsage);const b=p.array.slice();
  const m=new Mesh(g,new MeshStandardMaterial({color:'#1FB2C6',roughness:.22,metalness:.05,flatShading:true,transparent:true,opacity:.9}));m.receiveShadow=true;
  const n=90,fg=new PlaneGeometry(1,1,3,n),fp=fg.attributes.position;fp.setUsage(DynamicDrawUsage);fg.setAttribute('color',new Float32BufferAttribute(new Float32Array(fp.count*3).fill(1),3));const f=new Mesh(fg,new MeshBasicMaterial({color:'#FFFFFF',transparent:true,opacity:.82,side:DoubleSide}));f.frustumCulled=m.frustumCulled=false;
  const w=(x,z,t)=>Math.sin(x*.22+t*1.100)*.16+Math.sin(z*.17+x*.09+t*.8)*.17+Math.sin((x+z)*.43+t*1.700)*.06;
  let Z=7;return{m,f,wide(z){Z=z},at:(x,z,t)=>SEA+w(x,z,t),step(t){const a=p.array;for(let i=0;i<a.length;i+=3){const x=b[i],z=b[i+2];a[i+1]=SEA+w(x,z,t)*clamp((x-LEN-3)/14,.05,1)}p.needsUpdate=true;
    let i=0;const sh=LEN+4.300,q=fp.array;for(let r=0;r<=n;r++){const z=(r/n-.5)*170,e=sh+Math.sin(t*.7)*.8+Math.sin(z*.35+t*.4)*.45+Math.sin(z*.9+1)*.22;for(let c=0;c<4;c++){const x=e-1.300+c*[0,.55,.8,1][c]*.9;q[i++]=x;q[i++]=Math.max(ground(x,z,Z)+.09,SEA+.12);q[i++]=z}}fp.needsUpdate=true}};
}
// ---------- particles
class Bits{
  constructor(sc,geo,mat,n){this.n=n;this.i=0;this.p=Array.from({length:n},()=>({l:0}));this.m=new InstancedMesh(geo,mat,n);this.m.instanceMatrix.setUsage(DynamicDrawUsage);this.m.frustumCulled=false;for(let i=0;i<n;i++)this.m.setColorAt(i,C('#fff'));this.o=new Object3D();sc.add(this.m)}
  put(x,y,z,o){const p=this.p[this.i];this.m.setColorAt(this.i,C(o.c));this.m.instanceColor.needsUpdate=true;Object.assign(p,{x,y,z,vx:0,vy:0,vz:0,g:9,l:1,s:1,r:rnd(0,6),w:rnd(-6,6),d:0},o,{t:o.l||1});this.i=(this.i+1)%this.n}
  step(dt,f){for(let i=0;i<this.n;i++){const p=this.p[i],o=this.o;if(p.l>0){p.l-=dt;p.vy-=p.g*dt;const k=Math.exp(-p.d*dt);p.vx*=k;p.vy*=k;p.vz*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.w*dt;o.position.set(p.x,p.y,p.z);if(f)o.quaternion.copy(f);else o.rotation.set(p.r,p.r*.7,p.r*.4);o.scale.setScalar(p.s*clamp(p.l/p.t*2.500))}else o.scale.setScalar(0);o.updateMatrix();this.m.setMatrixAt(i,o.matrix)}this.m.instanceMatrix.needsUpdate=true}
}
const noteGeo=()=>mergeGeometries([ball('#FFFFFF',[-.12,-.3,0],[.2,.15,.1],[0,0,.35],10),box('#FFFFFF',[.05,.1,0],[.055,.85,.06]),box('#FFFFFF',[.17,.42,0],[.26,.12,.06],[0,0,-.5])]);
function sky(sc){                                              // a dome, so that sky and haze meet at the horizon
  const g=new SphereGeometry(390,32,24),p=g.attributes.position,c=new Float32Array(p.count*3),a=C('#CFEFF3'),b=C('#7CCBEE'),d=C('#2C9FDC');for(let i=0;i<p.count;i++){const y=p.getY(i)/390,q=a.clone().lerp(b,smooth(y/.22)).lerp(d,smooth((y-.12)/.6));c.set([q.r,q.g,q.b],i*3)}
  g.setAttribute('color',new Float32BufferAttribute(c,3));const m=new Mesh(g,new MeshBasicMaterial({vertexColors:true,side:DoubleSide,fog:false,depthWrite:false}));m.renderOrder=-1;sc.add(m);sc.background=C('#CFEFF3');sc.fog=new Fog('#CFEFF3',85,300);
  const w=new Mesh(new CircleGeometry(385,48).rotateX(-PI/2),new MeshLambertMaterial({color:'#17A3BB'}));w.position.set(LEN,-3.200,0);sc.add(w);return m;
}
function lights(sc,shadow){
  sc.add(new HemisphereLight('#E9F7FF','#D9B27C',1.650));const d=new DirectionalLight('#FFF1D6',2.450);d.position.set(-24,42,22);if(shadow){d.castShadow=true;d.shadow.mapSize.set(2048,2048);d.shadow.bias=-.0006;d.shadow.normalBias=.04;d.shadow.radius=3}sc.add(d,d.target);return d;
}
const gl=(canvas,alpha)=>new WebGLRenderer({canvas,antialias:true,alpha,powerPreference:'high-performance'});

// ==================== the main screen
function create(canvas,tags,opts={}){
  let R;try{R=gl(canvas,false)}catch(e){return null}
  R.outputColorSpace=SRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=PCFShadowMap;let pr=Math.min(devicePixelRatio||1,1.500);
  const sc=new Scene(),cam=new PerspectiveCamera(36,16/9,.5,420),W=sea(),sun=lights(sc,true),dome=sky(sc);sc.add(W.m,W.f);
  const bits=new Bits(sc,new BoxGeometry(.16,.16,.16),new MeshLambertMaterial(),700),notes=new Bits(sc,noteGeo(),new MeshBasicMaterial({vertexColors:true}),90);
  const clouds=[];for(let i=0;i<7;i++){const l=[];for(let j=0;j<5;j++)l.push(ball('#FFFFFF',[j*2.600-5,Math.sin(j*2)*.7+1,rnd(-1,1)],[rnd(2,3.200),rnd(1.100,1.900),1.700],[0,0,0],10));const m=new Mesh(mergeGeometries(l),new MeshBasicMaterial({vertexColors:true,fog:false,transparent:true,opacity:.92}));m.position.set(LEN+rnd(40,120),rnd(26,44),-110+i*36);sc.add(m);clouds.push(m)}
  const gulls=[];for(let i=0;i<4;i++){const g=new Group(),w=[1,-1].map(s=>{const m=new Mesh(part(new BoxGeometry(.5,.05,1.500).translate(0,0,s*.75),'#FFFFFF'),M.set);g.add(m);return m});g.add(new Mesh(mergeGeometries([ball('#FFFFFF',[0,0,0],[.6,.2,.22]),ball('#F6A12C',[.62,0,0],[.16,.06,.06])]),M.set));sc.add(g);gulls.push({g,w,r:rnd(9,22),a:rnd(0,6),h:rnd(11,17),x:rnd(10,60),z:rnd(-34,-8)})}
  const crownG=mergeGeometries([part(new CylinderGeometry(.42,.38,.28,12,1,true),'#FFC928'),...Array.from({length:6},(_,i)=>part(new ConeGeometry(.12,.34,6),'#FFC928',at([Math.cos(i*PI/3)*.38,.28,Math.sin(i*PI/3)*.38]))),...Array.from({length:6},(_,i)=>ball('#E8483A',[Math.cos(i*PI/3)*.38,.47,Math.sin(i*PI/3)*.38],.06,[0,0,0],6))]),crown=new Mesh(crownG,new MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.35,side:DoubleSide}));crown.visible=false;sc.add(crown);
  const lead=new Mesh(new TorusGeometry(1.700,.09,6,40).rotateX(PI/2),new MeshBasicMaterial({color:'#FFC928'}));lead.visible=false;sc.add(lead);
  let mode='',stage=null,crowd=null,Zh=7,run=[],by=new Map(),clock=0,box2=[0,0,1,1],intro=0,introLen=4.200,shot={l:V(),d:30},cut=true,first=null,spot=null,N=8,ref=0;
  const look=V(),dir=V(),tmp=V(),K={...makeShark(),on:false,x:-14,z:0,tx:-14,s:1.200,q:[],act:null,o:0,t:0};K.g.visible=false;sc.add(K.g);
  // ---------- stage
  function setStage(z,m,n,lanes){
    if(stage){sc.remove(stage);stage.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.map){o.material.map.dispose();o.material.dispose()}})}
    Zh=z;W.wide(z);stage=new Group();stage.add(sandMesh(z),scenery(z,m));
    if(m==='race'){
      stage.add(track(z,n,lanes),startFlags(z),arch(LEN+.4,z,'#0A5C75','#FFE066','大海 바다',6.200));
      const l=[];const q=LEN/16;for(let i=0;i<=16;i++)[1,-1].forEach(s=>{l.push(tube('#FFFFFF',[i*q,.45,s*(z+.35)],[0,0,0],.08,.08,.9,8),ball(i%2?'#E8483A':'#1F9FC4',[i*q,.98,s*(z+.35)],.2,[0,0,0],8));if(i<16)l.push(tube('#FFFFFF',[i*q+q/2,.72,s*(z+.35)],[0,0,PI/2],.03,.03,q,5))});const f=new Mesh(mergeGeometries(l),M.toy);f.castShadow=true;stage.add(f);
    }
    if(m==='podium'){
      const c=['#FFC928','#C9D3DA','#E09A5B'],hh=[2.700,1.800,1.100],zz=[0,-4.300,4.300];
      for(let i=0;i<3;i++){const g=new Group(),h=hh[i];g.add(new Mesh(mergeGeometries([tube('#E9C27A',[0,h/2,0],[0,0,0],1.750,1.950,h,28),tube('#F7DC9F',[0,h+.06,0],[0,0,0],1.850,1.850,.14,28),...Array.from({length:12},(_,j)=>box('#F7DC9F',[Math.cos(j*PI/6)*1.700,h-.28,Math.sin(j*PI/6)*1.700],[.3,.34,.42],[0,-j*PI/6,0]))]),M.set));const p=new Mesh(new CircleGeometry(.72,28),new MeshBasicMaterial({map:tex(256,256,(k)=>{k.fillStyle=c[i];k.fillRect(0,0,256,256);k.fillStyle='#18242B';k.font=font(190);k.textAlign='center';k.textBaseline='middle';k.fillText(i+1,128,140)})}));p.rotation.y=-PI/2;p.position.set(-1.970,Math.max(.72,h*.48),0);p.rotation.z=0;g.add(p);g.children[0].castShadow=g.children[0].receiveShadow=true;g.position.set(LEN-14,0,zz[i]);stage.add(g)}
    }
    // crabs watch the race
    if(crowd){sc.remove(crowd.m);crowd=null}const n2=m==='race'?26:14;crowd={m:new InstancedMesh(keep('crab',crab),M.toy,n2),p:[]};crowd.m.castShadow=true;crowd.m.frustumCulled=false;
    for(let i=0;i<n2;i++){const x=m==='race'?1+i*(LEN-3)/25+rnd(-.4,.4):LEN-24+rnd(0,14),s=i%2?1:-1,q=m==='race'?-z-1.900-rnd(0,1.100):s*(z+rnd(1.500,5));crowd.p.push({x,z:q,y:ground(x,q,z),a:m==='race'?-PI/2:PI,ph:rnd(0,6),s:rnd(.8,1.150)})}sc.add(crowd.m);
    sc.add(stage);
  }
  // ---------- turtles and their name tags
  function tag(r){const e=document.createElement(opts.pick?'button':'div');e.className='tag';if(opts.pick)e.type='button';e.innerHTML='<i></i><b></b><em></em>';e.style.setProperty('--c',r.c);e.children[1].textContent=r.name;e.dataset.id=r.id;tags.append(e);return e}
  function add(d){
    const t=makeTurtle(d.c,d.look||0),r={...d,t,x:0,z:0,y:0,tx:0,v:0,ry:0,s:1,ts:1,hide:0,jump:0,jv:0,p:0,born:clock,pop:1};r.el=tag(r);t.g.visible=false;sc.add(t.g);run.push(r);by.set(d.id,r);return r;
  }
  function drop(r){sc.remove(r.t.g);r.el.remove();by.delete(r.id);run=run.filter(x=>x!==r)}
  function clear(){[...run].forEach(drop);K.on=K.g.visible=false;K.q=[];K.act=null;crown.visible=lead.visible=false;spot=null}
  function sync(list){                                         // keep turtles that are still here
    const ids=new Set(list.map(d=>d.id)),fresh=[];run.filter(r=>!ids.has(r.id)).forEach(drop);
    list.forEach(d=>{let r=by.get(d.id);if(r&&(r.c!==d.c||r.look!==d.look)){const o=r;drop(r);r=add(d);Object.assign(r,{x:o.x,z:o.z,tx:o.tx,tz:o.tz,ry:o.ry,s:o.s,pop:1,t0:0});r.jv=5}else if(!r){r=add(d);r.pop=0;fresh.push(r)}if(r.name!==d.name){r.name=d.name;r.el.children[1].textContent=d.name}r.off=d.off;r.el.classList.toggle('off',!!d.off)});
    run.sort((a,b)=>list.findIndex(d=>d.id===a.id)-list.findIndex(d=>d.id===b.id));return fresh;
  }
  // ---------- scenes
  const api={
    lobby(list,groups){                                        // groups: null or [[ids]...]
      if(mode!=='lobby'){clear();mode='lobby';setStage(12,'lobby');cut=true}
      const nw=sync(list),place=(rs,z0,w)=>{const cols=Math.max(1,Math.min(rs.length,Math.ceil(Math.sqrt(rs.length*(w?1.100:2.300))))),rows=Math.ceil(rs.length/cols);rs.forEach((r,i)=>{const q=Math.floor(i/cols),inRow=Math.min(cols,rs.length-q*cols),c=i%cols;r.tx=LEN-15-(rows-1-q)*3.600+ (c%2)*.5;r.tz=z0+(c-(inRow-1)/2)*3.700;r.ts=1.100;r.face=PI;if(r.tz0==null){r.x=r.tx;r.z=r.tz;r.tz0=1}});return cols*3.700};
      if(groups){const gs=groups.map(g=>g.map(id=>by.get(id)).filter(Boolean)),w=gs.map(g=>Math.max(3.700,Math.ceil(Math.sqrt(g.length*1.100))*3.700)),tot=w.reduce((a,b)=>a+b,0)+(gs.length-1)*2.600;let z=-tot/2;gs.forEach((g,i)=>{place(g,z+w[i]/2,1);z+=w[i]+2.600})}else place(run,0);
      nw.forEach((r,i)=>{r.ry=PI;r.egg=clock+i*.12;});
    },
    race(list,n,startIn){
      mode='race';clear();N=n;const k=list.length,sp=k<=4?4.400:k<=7?3.300:k<=12?2.700:k<=20?2.200:1.850;setStage(Math.max(k*sp/2,4.200),'race',n,k);sync(list);
      run.forEach((r,i)=>{r.z=r.tz=(i-(k-1)/2)*sp;r.x=r.tx=-2.200;r.s=r.ts=Math.min(1.450,sp/(k>12?1.800:2.250));r.ry=0;r.face=0;r.pop=1;r.p=0});first=null;intro=startIn>.5?clock+Math.min(startIn,introLen):0;introLen=Math.max(1,Math.min(startIn,4.200));cut=true;
    },
    set(id,o){const r=by.get(id);if(!r)return;if(o.p!=null){r.p=o.p;if(!r.fin)r.tx=-2.200+(LEN+.6)*o.p}if(o.fin&&!r.fin){r.fin=true;r.tx=LEN+9.500+rnd(-1.200,1.800);r.splash=false}if(o.off!=null){r.off=o.off;r.el.classList.toggle('off',!!o.off)}if(o.note!=null)r.el.children[2].textContent=o.note},
    shark(p,quick){                                             // p as for turtles; null = no shark
      if(p==null||mode!=='race'){K.on=false;if(!K.act)K.g.visible=false;return}
      if(!K.on){K.on=true;K.g.visible=true;K.s=clamp(1.550+run.length*.015,1.550,2);K.x=quick?-2.200+(LEN+.6)*p-3*K.s:-13;K.z=0;K.o=0;if(!quick)for(let i=0;i<40;i++)bits.put(K.x+rnd(-2,2),.3,rnd(-2,2),{vx:rnd(-3,3),vy:rnd(3,8),vz:rnd(-3,3),c:'#E9C889',l:1.100,s:2})}
      K.tx=-2.200+(LEN+.6)*p-2.700*K.s;
    },
    eat(id,quick){const r=by.get(id);if(!r||r.dead)return;r.dead=true;if(quick)r.gone=true;else K.q.push(r)},
    leader(id){spot=id!=null?by.get(id):null},
    hit(id,k,sec){const r=by.get(id);if(!r)return;if(k==='hide'){r.hide=clock+sec;for(let i=0;i<8;i++)bits.put(r.x+rnd(-1,1),.2,r.z+rnd(-1,1),{vx:rnd(-2,2),vy:rnd(1,3),vz:rnd(-2,2),c:'#E9C889',l:.7,s:1.200})}
      if(k==='bar'){r.jv=Math.max(r.jv,6.500);for(let i=0;i<5;i++)notes.put(r.x+rnd(-.6,.6),r.y+1.600,r.z+rnd(-.4,.4),{vx:rnd(-.8,.8),vy:rnd(2.400,4),vz:rnd(-.6,.6),g:1.200,l:1.700,s:rnd(.9,1.400)*r.s,c:['#E8483A','#1F6FC4','#0E8A78','#F2559A','#7A4FB5'][i],d:.6});dust(r,14,'#FFE066',4)}
      if(k==='note')notes.put(r.x,r.y+1.600*r.s,r.z,{vx:rnd(-.3,.3),vy:2.400,g:.6,l:1.200,s:.9*r.s,c:r.c,d:.6})},
    podium(list){                                              // best first
      mode='podium';clear();setStage(11,'podium');sync(list);const zz=[0,-4.300,4.300],hh=[2.700,1.800,1.100];
      run.forEach((r,i)=>{r.pop=1;r.face=r.ry=PI;if(i<3){r.x=r.tx=LEN-14.200;r.z=r.tz=zz[i];r.base=hh[i]+.14;r.s=r.ts=1.250}else{const q=i-3,n=7,row=Math.floor(q/n),c=q%n,m=Math.min(n,run.length-3-row*n);r.x=r.tx=LEN-19.500-row*2.500;r.z=r.tz=(c-(m-1)/2)*2.300+(row%2)*.5;r.s=r.ts=.72;r.quiet=true}r.happy=true});cut=true;
    },
    area(l,t,r,b){box2=[l,t,r,b]},                              // part of the screen that panels leave free, in px
    size(){resize()},get mode(){return mode},get slow(){return pr<1}
  };
  function dust(r,n,c,v=2.500){for(let i=0;i<n;i++)bits.put(r.x-.9*r.s+rnd(-.4,.4),r.y+.15,r.z+rnd(-.8,.8)*r.s,{vx:rnd(-v,.3),vy:rnd(.6,v),vz:rnd(-1,1)*v*.5,c,l:rnd(.4,.9),s:rnd(.6,1.400)*r.s})}
  function splash(r){for(let i=0;i<70;i++){const a=rnd(0,PI*2),v=rnd(1,5);bits.put(r.x,SEA+.2,r.z,{vx:Math.cos(a)*v,vy:rnd(3,9),vz:Math.sin(a)*v,c:i%3?'#FFFFFF':'#7FE0EA',l:rnd(.7,1.300),s:rnd(.8,2)})}}
  function confetti(x,y,z,w,n){for(let i=0;i<n;i++)bits.put(x+rnd(-2,2),y+rnd(0,2),z+rnd(-w,w),{vx:rnd(-1,1),vy:rnd(-1,.5),vz:rnd(-1,1),g:1.600,d:.8,l:rnd(2.500,4),s:rnd(1,1.700),c:['#E8483A','#FFC928','#1F9FC4','#F2559A','#0E8A78','#FFFFFF'][i%6]})}
  // ---------- camera: find the distance at which all points sit inside the free part of the screen
  let w=1,h=1;
  function resize(){w=canvas.clientWidth||innerWidth;h=canvas.clientHeight||innerHeight;R.setPixelRatio(pr);R.setSize(w,h,false);cam.aspect=w/h}
  function fit(pts,l,d){
    const fx=clamp((box2[2]-box2[0])/w,.2,1),fy=clamp((box2[3]-box2[1])/h,.2,1);let a=6,b=170;const up=V(0,1,0),f=d.clone().negate(),rt=V().crossVectors(f,up).normalize(),u=V().crossVectors(rt,f),ty=Math.tan(cam.fov*PI/360),tx=ty*cam.aspect;
    for(let i=0;i<14;i++){const m=(a+b)/2;let ok=true;for(const p of pts){tmp.copy(p).sub(l);const z=m+tmp.dot(f.clone())*1;if(z<1||Math.abs(tmp.dot(rt))/z>tx*fx||Math.abs(tmp.dot(u))/z>ty*fy){ok=false;break}}if(ok)b=m;else a=m}return b;
  }
  function camera(dt){
    let pts,l,az,el,k=1.700;
    if(mode==='race'){
      let a=1e9,b=-1e9;run.forEach(r=>{if(r.gone)return;a=Math.min(a,r.x);b=Math.max(b,r.fin?Math.min(r.x,LEN+7):r.x)});if(a>b){a=K.on?K.x:0;b=a+10}if(K.on)a=Math.min(a,Math.max(K.x-1.700*K.s,-9));a-=2.500;b=Math.max(b+5,a+15);const top=3;pts=[];for(const x of[a,b])for(const z of[-Zh-.5,Zh+.5])for(const y of[0,top])pts.push(V(x,y,z));
      l=V((a+b)/2,.8,0);const wide=clamp((run.length-6)/18);az=mix(.44,.26,wide)+(calm?0:Math.sin(clock*.11)*.1);el=mix(.4,.6,wide);dir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
    }else if(mode==='lobby'){
      let m=5,f=LEN-19;run.forEach(r=>{m=Math.max(m,Math.abs(r.tz)+1.700);f=Math.min(f,r.tx-1.700)});pts=[V(f,0,-m),V(f,0,m),V(LEN-14,3.300,-m),V(LEN-14,3.300,m)];l=V((f+LEN-13)/2,1.200,0);el=.3;az=calm?0:Math.sin(clock*.13)*.07;dir.set(-Math.cos(el)*Math.cos(az),Math.sin(el),Math.sin(az));
    }else{const rw=Math.min(3,Math.ceil(Math.max(0,run.length-3)/7));pts=[V(LEN-15-(rw?4.500+rw*2:0),-.2,-6.600),V(LEN-15-(rw?4.500+rw*2:0),-.2,6.600),V(LEN-14,7,-2.500),V(LEN-14,7,2.500)];l=V(LEN-15,2.300,0);el=rw?.24:.13;az=calm?0:Math.sin(clock*.25)*.3;dir.set(-Math.cos(el)*Math.cos(az),Math.sin(el),Math.sin(az)*Math.cos(el))}
    dir.normalize();const d=fit(pts,l,dir);if(cut){shot.l.copy(l);shot.d=d;shot.v=dir.clone();cut=false}else{const e=1-Math.exp(-k*dt);shot.l.lerp(l,e);shot.d=mix(shot.d,d,e);shot.v.lerp(dir,e).normalize()}
    look.copy(shot.l);cam.position.copy(shot.v).multiplyScalar(shot.d).add(look);
    if(mode==='race'&&clock<intro){const t=smooth(1-(intro-clock)/introLen);if(!calm){tmp.set(LEN+20,7,Zh*.5+13);const q=V(LEN*.5,9+Zh*.35,Zh+17),a=(1-t)*(1-t),b=2*t*(1-t),c=t*t;cam.position.set(tmp.x*a+q.x*b+cam.position.x*c,tmp.y*a+q.y*b+cam.position.y*c,tmp.z*a+q.z*b+cam.position.z*c);look.lerp(V(LEN*.62,1,0),(1-t)*.9)}}
    cam.lookAt(look);dome.position.copy(cam.position);const cx=(box2[0]+box2[2])/2-w/2,cy=(box2[1]+box2[3])/2-h/2;cam.setViewOffset(w,h,-cx,-cy,w,h);cam.updateMatrixWorld();
    sun.target.position.copy(shot.l);sun.position.copy(shot.l).add(tmp.set(-20,40,18));const q=clamp(shot.d*.62,12,58),s=sun.shadow.camera;if(Math.abs(s.right-q)>1){s.left=s.bottom=-q;s.right=s.top=q;s.near=2;s.far=130;s.updateProjectionMatrix()}
  }
  // ---------- one frame
  function step(dt){
    clock+=dt;W.step(clock);
    run.forEach(r=>{
      if(r.egg!=null){const a=clock-r.egg;r.pop=a<.5?0:Math.min(1,(a-.5)/.35);if(a>=.5&&!r.out){r.out=true;r.jv=7;for(let i=0;i<22;i++)bits.put(r.x,.6,r.z,{vx:rnd(-3,3),vy:rnd(2,6),vz:rnd(-3,3),c:i%2?'#FFFFFF':'#F0D9A8',l:.9,s:1.300})}else if(a<.5&&a>0&&Math.random()<.5)bits.put(r.x+rnd(-.5,.5),.1,r.z+rnd(-.5,.5),{vy:rnd(1,2.500),c:'#E9C889',l:.5,s:1});if(a>1.200)r.egg=null}
      const hid=clock<r.hide||r.dead,ox=r.x,goal=r.fin&&r.x<LEN?LEN+10:r.tx;
      if(mode==='race'){const gap=goal-r.x,v=hid?0:clamp(gap*1.900,-9,Math.max(5.500,gap*1.100)+(r.fin?4:0));r.v=ease(r.v,v,7,dt);r.x+=r.v*dt}else{r.x=ease(r.x,r.tx,4,dt);r.z=ease(r.z,r.tz,4,dt);r.v=(r.x-ox)/Math.max(dt,.001)}
      const swim=mode==='race'&&r.x>LEN+3.500;if(swim&&!r.splash){r.splash=true;splash(r);confetti(r.x-3,7,r.z,4,60);if(opts.onsplash)opts.onsplash(r.id)}
      let y=mode==='race'?swim?mix(ground(r.x,r.z,Zh),W.at(r.x,r.z,clock)+.02,smooth((r.x-LEN-3.500)/2)):Math.max(ground(r.x,r.z,Zh),SEA-.1)+.24*r.s:(r.base!=null?r.base:ground(r.x,r.z,Zh))+.24*r.s;
      if(r.happy&&r.jump<=0&&Math.random()<dt*(r.base!=null?1.500:.7))r.jv=rnd(3.500,6);r.jv-=17*dt;r.jump=Math.max(0,r.jump+r.jv*dt);if(r.jump===0)r.jv=Math.max(0,r.jv);r.y=y+r.jump;
      const mv=clamp(Math.abs(r.v)/3.500);r.t.g.visible=r.pop>0&&!r.gone;r.t.g.position.set(r.x,r.y,r.z);r.t.g.rotation.y=r.face||0;const p=r.pop<1?r.pop*(1.600-r.pop*.6):1;r.t.g.scale.setScalar(r.s*p);r.t.step(dt,{run:swim?0:mv,hide:hid?1:0,swim,happy:r.happy||r.jump>.1});
      if(mv>.35&&!swim&&!r.gone&&Math.random()<dt*22*mv)dust(r,1,'#EACB8E');
    });
    if(K.g.visible)hunt(dt);
    if(mode==='podium'&&Math.random()<dt*7)confetti(LEN-15,10,0,8,5);
    crowd.p.forEach((p,i)=>{const o=bits.o,j=Math.abs(Math.sin(clock*(mode==='race'?4.500:3)+p.ph))**2*.5;o.position.set(p.x,p.y+j,p.z);o.rotation.set(0,p.a+Math.sin(clock*2+p.ph)*.25,0);o.scale.setScalar(p.s);o.updateMatrix();crowd.m.setMatrixAt(i,o.matrix)});crowd.m.instanceMatrix.needsUpdate=true;
    clouds.forEach(c=>{c.position.z+=dt*.5;if(c.position.z>140)c.position.z=-140;c.rotation.y=mode==='race'?0:PI/2});gulls.forEach(g=>{g.a+=dt*.35;g.g.position.set(g.x+Math.cos(g.a)*g.r,g.h+Math.sin(g.a*2.300),g.z+Math.sin(g.a)*g.r);g.g.rotation.y=-g.a-PI/2;g.w.forEach((m,i)=>m.rotation.x=(i?1:-1)*Math.sin(clock*6+g.a*3)*.45)});
    const L=spot;if(L&&by.has(L.id)&&!L.gone&&(mode==='race'&&clock>intro||mode==='podium')){crown.visible=true;const s=L.s,hx=(L.face?-1:1);crown.position.set(L.x+hx*1.500*s,L.y+(1.450+Math.sin(clock*4)*.08)*s,L.z);crown.scale.setScalar(s*.9);crown.rotation.y=clock*1.500;lead.visible=mode==='race'&&!L.fin;lead.position.set(L.x,.1,L.z);lead.scale.setScalar(s*(1+Math.sin(clock*5)*.05))}else crown.visible=lead.visible=false;
    camera(dt);bits.step(dt);notes.step(dt,cam.quaternion);
  }
  function hunt(dt){                                            // patrol behind the last turtle; jump at the ones that are caught
    K.t+=dt;let y=-.3+Math.sin(K.t*2.300)*.1,pitch=.2+Math.sin(K.t*1.150)*.06,open=.3+Math.max(0,Math.sin(K.t*2.600))*.3,ry=0,v=0;
    if(!K.act&&K.q.length){K.act={r:K.q.shift(),t:0,x:K.x,z:K.z,fast:K.q.length>3}}
    if(K.act){
      const a=K.act,r=a.r;a.t+=dt*(a.fast?1.900:1.150);const u=clamp(a.t/.55),d=clamp((a.t-.55)/.45),e=smooth(u);
      K.x=mix(a.x,r.x-1.500*K.s,e);K.z=mix(a.z,r.z,e);y=-.3+Math.sin(u*PI*.8)*1.700*(1-d);pitch=mix(.5*(1-u)-.3*u,.2,d);open=u<1?.2+u*.75:Math.max(0,.95-(a.t-.55)*9);ry=Math.atan2(-(r.z-a.z),Math.max(1.500,r.x-a.x))*(1-d)*.8;v=1;
      if(u>=1&&!r.gone){r.gone=true;for(let i=0;i<60;i++){const q=rnd(0,PI*2),w=rnd(1,5);bits.put(r.x,.5,r.z,{vx:Math.cos(q)*w,vy:rnd(3,8),vz:Math.sin(q)*w,c:i%4?'#EACB8E':r.c,l:rnd(.7,1.300),s:rnd(1,2)})}if(opts.onbite)opts.onbite(r.id)}
      if(a.t>=1)K.act=null;
    }else{
      const ox=K.x;K.x+=clamp((K.tx-K.x)*1.600,-3,7)*dt;let last=null;run.forEach(r=>{if(!r.dead&&!r.fin&&(!last||r.x<last.x))last=r});const gz=(last?last.z*.75:0)+Math.sin(K.t*.8)*Math.min(Zh*.4,2.400),oz=K.z;K.z=ease(K.z,gz,1.100,dt);v=(K.x-ox)/Math.max(dt,.001);ry=clamp(-(K.z-oz)/Math.max(dt,.001)*.22,-.5,.5);
      if(Math.random()<dt*34)bits.put(K.x+rnd(.4,2)*K.s,.15,K.z+(Math.random()<.5?1:-1)*rnd(.5,.9)*K.s,{vx:rnd(-2,.5),vy:rnd(1,3),vz:rnd(-1.500,1.500),c:'#E9C889',l:.6,s:1.300});if(!K.on)K.g.visible=false;
    }
    K.o=ease(K.o,open,24,dt);K.jaw.rotation.z=-K.o;K.tail.rotation.y=Math.sin(K.t*7)*.42;K.body.rotation.y=Math.sin(K.t*7+1)*.07;K.g.position.set(K.x,Math.max(ground(K.x,K.z,Zh),-1)+.55*K.s+y*K.s*.9,K.z);K.g.rotation.set(0,ry,pitch,'YXZ');K.g.scale.setScalar(K.s);
  }
  function label(){
    const many=run.length>14,taken=[],pos=run.map(r=>{
      tmp.set(r.x,r.y+((mode==='race'?1.500:1.750)+(r===spot&&crown.visible?.75:0))*r.s,r.z).project(cam);const x=(tmp.x+1)*w/2,y=(1-tmp.y)*h/2,s=r.el.style;let show=r.pop>=1&&!r.quiet&&!r.gone&&tmp.z<1&&x>box2[0]-20&&x<w+40&&y>20&&!(mode==='race'&&clock<intro-.7);if(r.tw==null||r.tk!==w+'_'+many){r.tw=r.el.offsetWidth;r.th=r.el.offsetHeight;r.tk=w+'_'+many}return{r,x,y,s,show}});
    // near names keep their place; a name behind them moves up so that every name can be read
    pos.sort((a,b)=>(b.r===spot)-(a.r===spot)||b.y-a.y).forEach(p=>{
      let{r,x,y,s,show}=p;const y0=y,tw=r.tw/2+2;
      if(show){for(let g=0;g<8;g++){const t=taken.find(t=>t[0]<x+tw&&t[2]>x-tw&&t[1]<y&&t[3]>y-r.th);if(!t)break;y=t[1]-3}if(many&&mode==='race'&&y0-y>r.th*1.600)show=false;else taken.push([x-tw,y-r.th,x+tw,y])}
      s.opacity=show?1:0;s.pointerEvents=show?'':'none';if(show)s.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;r.el.classList.toggle('oops',clock<r.hide);
    });
  }
  let last=0,slow=0,cnt=0;
  function frame(t){
    requestAnimationFrame(frame);if(!mode||canvas.offsetParent===null&&getComputedStyle(canvas).position!=='fixed'){last=t;return}
    const raw=(t-last)/1000;last=t;let dt=Math.min(raw,.6);while(dt>0){const d=Math.min(dt,.05);step(d);dt-=d;if(raw>.6)break}
    R.render(sc,cam);label();
    if(raw<.5){slow+=raw;if(++cnt===90){const a=slow/cnt;if(a>.034&&pr>.75){if(R.shadowMap.enabled&&pr<=1){R.shadowMap.enabled=false;sun.castShadow=false;sc.traverse(o=>{if(o.material)o.material.needsUpdate=true})}pr=Math.max(.75,pr-.25);resize()}cnt=slow=0}}
  }
  addEventListener('resize',resize);resize();box2=[0,0,w,h];requestAnimationFrame(t=>{last=t;frame(t)});return api;
}

// ==================== one turtle on a students' page
function mini(canvas){
  let R;try{R=gl(canvas,true)}catch(e){return null}
  R.setPixelRatio(Math.min(devicePixelRatio||1,2));const sc=new Scene(),cam=new PerspectiveCamera(30,1,.1,60);lights(sc,false);
  const isle=new Mesh(mergeGeometries([ball('#F6DDA2',[0,-.92,0],[3.100,.75,2.500],[0,0,0],26),ball('#EE5A3C',[1.700,-.3,1.300],[.16,.06,.16]),part(new ConeGeometry(.14,.4,8),'#FBE3D0',at([-1.900,-.25,.9],[1.300,.4,0]))]),M.set);const water=new Mesh(new CylinderGeometry(3.700,3.700,.1,40),new MeshStandardMaterial({color:'#1FB2C6',roughness:.3}));water.position.y=-.62;sc.add(isle,water);
  let T=null,key='',swim=false,on=false,t=0,last=0;cam.position.set(1.200,2,9.200);cam.lookAt(0,.25,0);
  const loop=n=>{if(!on||!canvas.isConnected||canvas.offsetParent===null){on=false;return}requestAnimationFrame(loop);const dt=Math.min((n-last)/1000,.1);last=n;t+=dt;const w=canvas.clientWidth,h=canvas.clientHeight;if(canvas.width!==Math.round(w*R.getPixelRatio())||canvas.height!==Math.round(h*R.getPixelRatio())){R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
    if(T){const hop=swim?0:Math.max(0,Math.sin(t*2.200))**6*.5;T.g.rotation.y=-.55+(calm?0:Math.sin(t*.7)*.5);T.g.position.y=swim?-.42+Math.sin(t*2)*.08:.05+hop;T.step(dt,{run:swim?0:.12,swim,happy:swim||hop>.05})}isle.visible=!swim;R.render(sc,cam)};
  return{show(c,look,sw){const k=c+look;if(k!==key){if(T)sc.remove(T.g);T=makeTurtle(c,look);sc.add(T.g);key=k}swim=!!sw;if(!on){on=true;requestAnimationFrame(n=>{last=n;loop(n)})}}};
}
// ---------- a strip of eight running poses as a picture, for small places
let SR=null;
function sprite(c,look){
  return keep('p'+c+look,()=>{
    try{
      const w=160,h=112,n=8;if(!SR){const cv=document.createElement('canvas');SR={r:new WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true}),s:new Scene(),c:new PerspectiveCamera(24,w/h,.1,40)};SR.r.setSize(w,h,false);lights(SR.s,false);SR.c.position.set(1.400,2.300,8);SR.c.lookAt(.12,.32,0)}
      const o=document.createElement('canvas');o.width=w*n;o.height=h;const x=o.getContext('2d'),T=makeTurtle(c,look);SR.s.add(T.g);for(let i=0;i<30;i++)T.step(.05,{run:1});for(let i=0;i<n;i++){T.step(PI*2/16/n,{run:1});SR.r.render(SR.s,SR.c);x.drawImage(SR.r.domElement,i*w,0,w,h)}SR.s.remove(T.g);return o.toDataURL('image/png');
    }catch(e){return''}
  });
}
return{create,mini,sprite};
})();
