import {T, buildWorld, matte, cube, mesh, batch, clamp, rng} from './world.js';

const $=id=>document.getElementById(id), front=$('cover'), notes=$('launchNote'), controls=$('hud');
const ui={district:$('district'),chapter:$('chapter'),objective:$('objective'),detail:$('detail'),vehicle:$('vehicle'),speed:$('speed'),unit:$('unit'),heat:$('heat'),wallet:$('wallet'),message:$('message'),enter:$('enter'),gas:$('gas'),brake:$('brake'),map:$('map'),audio:$('sound')};
const map=ui.map.getContext('2d');
let renderer,world,scene,camera,actor,beacon,ring,playerRing,carMeshes=[],traffic=[],patrol,parked=[],fps=60,quality='auto',budget='auto',running=false,paused=false,scale=1,heading=Math.PI,last=0,lag=0,t=0,camInit=false;
let messageUntil=0,dirty=true,lastUI=0,nextChunks=0,heat=0,ticketTimer=0,lastBump=-10,patrolLive=false,score=0,cash=0,job=0,stage=0,startedAt=0,retryLocked=false,best=null,driving=null,sound=false,ac,engine,gain,perfT=0,slow=0,fast=0;
const keys=new Set(), pointers=new Map(), cameraTarget=new T.Vector3(), camLook=new T.Vector3();
const bodies=[0xf18bb9,0x81d1d7,0xf2ac74,0xbba2ec,0x96c4a8,0xeace95,0x8aa9d0];
const spawn={x:0,z:8.5}, px={x:spawn.x,z:spawn.z}, nav={x:0,z:0};
const missions=[
 {name:'Rush-hour apology',reward:140,points:[
  {x:0,z:-8,title:'Meet the dispatcher',sub:'The pink block is taking complaints.'},
  {x:46,z:-48,title:'Pick up the apology cake',sub:'Gull & Go. Handle the frosting with dignity.'},
  {x:98,z:-49,title:'Deliver to the motel',sub:'Tell them the sun will be back tomorrow.'}
 ]},
 {name:'Municipal speed audit',reward:310,time:83,points:[
  {x:97,z:0,title:'Start the boulevard lap',sub:'Bring a car. Hit the checkpoints in order.',car:true},
  {x:96,z:47,title:'Checkpoint 1 / 5',sub:'Head south along the coast.',car:true},
  {x:96,z:96,title:'Checkpoint 2 / 5',sub:'Keep the promenade in sight.',car:true},
  {x:47,z:96,title:'Checkpoint 3 / 5',sub:'Turn west at Sunset Boulevard.',car:true},
  {x:0,z:95,title:'Checkpoint 4 / 5',sub:'The clock is still running.',car:true},
  {x:1,z:47,title:'Finish the lap',sub:'The city thanks you for your extremely normal driving.',car:true}
 ]},
 {name:'Local news emergency',reward:430,points:[
  {x:1,z:61,title:'Get the radio van’s tape',sub:'The city has declared a shortage of gossip.'},
  {x:-48,z:46,title:'Collect the backup recording',sub:'The backup is mostly seagull noises.'},
  {x:-48,z:0,title:'Drop off at Jelly Radio',sub:'Deliver it before someone starts a podcast.'}
 ]}
];
const point=()=>missions[job]?.points[stage]||null;
const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
const ownKey='vice-ish-palm-save-v1';
try{const s=JSON.parse(localStorage.getItem(ownKey)||'{}');job=Number.isInteger(s.job)?clamp(s.job,0,3):0;cash=Number.isFinite(s.cash)?clamp(s.cash,0,99999):0;best=Number.isFinite(s.best)&&s.best>0?s.best:null;}catch{}
function save(){try{localStorage.setItem(ownKey,JSON.stringify({job,cash,best}));}catch{}}
const colors={rubber:matte(0x222335),tires:matte(0x332c45),glass:matte(0x536782),white:matte(0xe7d2dd),light:new T.MeshBasicMaterial({color:0xffdda0}),tail:new T.MeshBasicMaterial({color:0xfb688d}),skin:matte(0xb87864),shirt:matte(0xfbea92),pants:matte(0x3e4c70),blue:new T.MeshBasicMaterial({color:0x8df0ff}),pink:new T.MeshBasicMaterial({color:0xff789f})};
const shadowTex=(()=>{
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const fall=g.createRadialGradient(32,32,3,32,32,32);fall.addColorStop(0,'rgba(39,25,65,.50)');fall.addColorStop(.53,'rgba(39,25,65,.34)');fall.addColorStop(1,'rgba(39,25,65,0)');g.fillStyle=fall;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);
})();
const carMat=matte(), carLamps=new T.MeshBasicMaterial({color:0xffffff}), passRows=[
 [-47,-96],[-96,1],[-49,96],[0,-97],[47,-4],[96,-96],[141,48],[143,-47],[51,139]];
const passes=[];
let found=new Set();
try{const rs=JSON.parse(localStorage.getItem(ownKey+'-passes')||'[]');if(Array.isArray(rs))found=new Set(rs.filter(i=>Number.isInteger(i)&&i>=0&&i<passRows.length));}catch{}
const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
const plane=new T.PlaneGeometry(1,1),autoBox=new T.BoxGeometry(1,1,1),wheel=new T.CylinderGeometry(.41,.41,.26,8);
function shadow(parent,x,z,w,h){
 const s=mesh(parent,plane,shadowMat,x,.095,z,w,h,1);s.rotation.x=-Math.PI*.5;
}
function makeCar(x,z,a,color,name='Sunshine coupe',official=false){
 const node=new T.Group();scene.add(node);node.position.set(x,0,z);node.rotation.y=a;
 shadow(node,0,0,3.05,5.9);
 const shell=[[0,.69,0,2.03,.66,4.14,color],[0,1.01,1.21,1.96,.15,1.49,color],[0,1.25,-.31,1.64,.51,1.82,0x536782],[0,1.55,-.40,1.56,.14,1.19,color],[0,.58,2.08,1.88,.16,.11,0xe7d2dd],[0,.56,-2.08,1.86,.16,.11,0xe7d2dd]],lamps=[],tires=[];
 for(const q of [-1,1]){
  lamps.push([q*.685,.81,2.085,.38,.19,.06,0xffdda0],[q*.65,.79,-2.084,.4,.13,.057,0xfb688d]);
  for(const j of [-1.27,1.26])tires.push([q*1.005,.40,j,1,1,1,0x222335,0,Math.PI*.5]);
 }
 if(official)lamps.push([-.35,1.68,-.29,.35,.14,.24,0x8df0ff],[.35,1.68,-.29,.35,.14,.24,0xff789f]);
 batch(node,autoBox,carMat,shell,'Paint and glazing');batch(node,wheel,carMat,tires,'Wheels');batch(node,autoBox,carLamps,lamps,'Lamps');
 const car={node,x,z,a,vel:0,name};carMeshes.push(car);return car;
}
function character(){
 const p=new T.Group();scene.add(p);shadow(p,0,0,1.5,1.9);
 cube(p,colors.shirt,0,.98,0,.60,.61,.38);cube(p,colors.skin,0,1.46,0,.37,.38,.33);
 cube(p,colors.pants,0,1.67,-.012,.41,.13,.40);
 const legs=[];
 for(const q of [-1,1]){const n=new T.Group();p.add(n);n.position.set(q*.157,.72,0);cube(n,colors.pants,0,-.28,0,.20,.59,.22);cube(n,colors.white,0,-.56,.06,.24,.13,.37);legs.push(n);cube(p,colors.skin,q*.38,.93,0,.13,.48,.18);}
 return{node:p,legs};
}
function makeTraffic(){
 const rand=rng(31337),road=[-96,-48,0,48,96];
 for(let i=0;i<16;i++){
  const h=i%2===0,sign=(i%4<2)?1:-1,index=(Math.floor(i/2)+1)%road.length,value=road[index]+sign*2.65,offset=-142+rand()*284;
  const c=makeCar(h?offset:value,h?value:offset,h?sign*Math.PI/2:sign>0?0:Math.PI,bodies[i%bodies.length], 'Traffic');
  traffic.push({...c,h,sign,value,speed:8.4+rand()*4.6,offset});
 }
}
function getNearest(){
 let c=null,d=4.4;
 for(const q of parked){const qd=dist(q.x,q.z,px.x,px.z);if(qd<d){c=q;d=qd;}}
 return c;
}
function enterExit(){
 if(!running||paused)return;
 if(driving){
  if(Math.abs(driving.vel)>6.5){tell('Slow down before getting out.');return;}
  const car=driving,edge=2.2;
  const sides=[[car.x+Math.cos(car.a)*edge,car.z-Math.sin(car.a)*edge],[car.x-Math.cos(car.a)*edge,car.z+Math.sin(car.a)*edge],[car.x,car.z+3.2],[car.x,car.z-3.2]];
  const safe=sides.find(([x,z])=>!world.blocked(x,z,.42));
  if(!safe){tell('No space to step out. Move the car.');return;}
  [px.x,px.z]=safe;heading=car.a;car.vel=0;driving=null;actor.node.visible=true;actor.node.position.set(px.x,0,px.z);actor.node.rotation.y=heading;camInit=false;tell('On foot');
 }else{
  const c=getNearest();
  if(!c){tell('Walk near a parked car first.');return;}
  driving=c;px.x=c.x;px.z=c.z;heading=c.a;actor.node.visible=false;tell(c.name+' • yours for now');camInit=false;
 }
}
function tell(text,seconds=2.5){ui.message.textContent=text;messageUntil=t+seconds;}
function initial(){
 scene=new T.Scene();renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.99;
 $('view').append(renderer.domElement);
 world=buildWorld(scene);
 camera=new T.OrthographicCamera(-31,31,18,-18,.1,185);
 actor=character();actor.node.position.set(px.x,0,px.z);actor.node.rotation.y=heading;
 parked=[makeCar(2.9,8.2,Math.PI,bodies[0],'Pink Slip'),makeCar(-2.9,-43,0,bodies[1],'The Mint Condition'),makeCar(51,89,0,bodies[2],'Orange Squeeze'),makeCar(101,-3,Math.PI/2,bodies[3],'Violet Liability'),makeCar(-45,-79,Math.PI,bodies[4],'Civic Salad'),makeCar(1.8,102,0,bodies[5],'Banana Permit')];
 makeTraffic();
 const gem=new T.OctahedronGeometry(.48), passPaint=new T.MeshBasicMaterial({color:0x84efd9});
 for(const [i,[x,z]] of passRows.entries()){
  const marker=mesh(scene,gem,passPaint,x,.86,z,1,1.43,1);
  marker.visible=false;passes.push({marker,x,z,i});
 }
 patrol=makeCar(0,0,0,0xf6f0ee,'Parking patrol',true);patrol.node.visible=false;
 ring=new T.Mesh(new T.RingGeometry(2.25,2.61,26),new T.MeshBasicMaterial({color:0xffd479,side:T.DoubleSide,transparent:true,opacity:.94,depthTest:false}));
 ring.rotation.x=-Math.PI*.5;ring.position.y=.15;ring.renderOrder=2;scene.add(ring);
 playerRing=new T.Mesh(new T.RingGeometry(.91,1.01,22),new T.MeshBasicMaterial({color:0x9ef3df,side:T.DoubleSide,opacity:.75,transparent:true,depthTest:false}));
 playerRing.rotation.x=-Math.PI*.5;playerRing.renderOrder=3;scene.add(playerRing);
 beacon=new T.Mesh(new T.CylinderGeometry(.1,.49,7,8,1,true),new T.MeshBasicMaterial({color:0xffb577,opacity:.37,transparent:true,depthWrite:false,side:T.DoubleSide}));
 beacon.position.y=3.52;scene.add(beacon);
 resize();window.addEventListener('resize',resize);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;$('pauseMenu').hidden=false;$('record').textContent='Graphics context lost. Reload the page to resume at your last completed chapter.';});
 frame(0);$('launch').disabled=false;$('launch').textContent='Enter Palmetto';
}
function resize(){
 if(!renderer)return;const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),a=w/h;
 const v=a<1?62:45;
 camera.left=-v*a*.5;camera.right=v*a*.5;camera.top=v*.5;camera.bottom=-v*.5;camera.updateProjectionMatrix();
 const base=Math.min(devicePixelRatio||1,1.3);
 const r=quality==='performance'?.72:quality==='high'?1:scale;
 renderer.setPixelRatio(Math.max(.62,base*r));renderer.setSize(w,h,false);dirty=true;
}
function actorControls(){
 const held=(n)=>[...pointers.values()].includes(n);
 return{ turn:Number(keys.has('KeyD')||keys.has('ArrowRight')||held('right'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')||held('left')),
 go:Number(keys.has('KeyW')||keys.has('ArrowUp')||held('go')),
 back:Number(keys.has('KeyS')||keys.has('ArrowDown')||held('back')), brake:keys.has('Space')};
}
function trafficStep(dt){
 for(const c of traffic){
  c.offset+=c.sign*c.speed*dt;if(c.offset>142)c.offset=-142;if(c.offset<-142)c.offset=142;
  c.x=c.h?c.offset:c.value;c.z=c.h?c.value:c.offset;
  c.node.visible=(c.x-px.x)**2+(c.z-px.z)**2<76**2;
  if(c.node.visible)c.node.position.set(c.x,0,c.z);
 }
}
function hitCar(c,x,z){
 for(const q of traffic){if((x-q.x)**2+(z-q.z)**2<2.24**2)return true;}
 for(const q of parked){if(q!==c&&(x-q.x)**2+(z-q.z)**2<2.18**2)return true;}
 return false;
}
function playerStep(dt){
 const v=actorControls();
 if(driving){
  const c=driving;
  let accel=0;
  if(v.go)accel=16.8;
  else if(v.back)accel=c.vel>1? -29:-9;
  else accel=-c.vel*1.65;
  if(v.brake)accel=-c.vel*6;
  c.vel=clamp(c.vel+accel*dt,-10,27.5);
  c.a+=v.turn*1.66*clamp(Math.abs(c.vel)/5.5,0,1)*dt*(c.vel<0?-1:1)*(v.brake?1.4:1);
  const x=c.x+Math.sin(c.a)*c.vel*dt,z=c.z+Math.cos(c.a)*c.vel*dt;
  if(world.blocked(x,z,1.22)||hitCar(c,x,z)){
   if(Math.abs(c.vel)>8 && t-lastBump>1.0){heat=Math.min(3.8,heat+1.30);lastBump=t;tell('Parking patrol noticed that.',1.5);beep(130,.13);}
   c.vel*=-.27;
  } else {c.x=x;c.z=z;}
  c.node.position.set(c.x,0,c.z);c.node.rotation.y=c.a;px.x=c.x;px.z=c.z;heading=c.a;
 }else{
  heading+=v.turn*2.70*dt;
  let stride=(v.go-v.back)*7.4;
  const x=px.x+Math.sin(heading)*stride*dt,z=px.z+Math.cos(heading)*stride*dt;
  if(!world.blocked(x,px.z,.36))px.x=x;
  if(!world.blocked(px.x,z,.36))px.z=z;
  actor.node.position.set(px.x,0,px.z);actor.node.rotation.y=heading;
  actor.legs[0].rotation.x=stride?Math.sin(t*13)*.69:0;
  actor.legs[1].rotation.x=-actor.legs[0].rotation.x;
 }
}
function movePatrol(dt){
 heat=Math.max(0,heat-dt*(patrolLive?.082:.136));
 if(!patrolLive&&heat>=1.05){
  patrolLive=true;patrol.node.visible=true;
  const vertical=Math.abs(px.x-Math.round(px.x/48)*48)<Math.abs(px.z-Math.round(px.z/48)*48);
  patrol.x=vertical?Math.round(px.x/48)*48+2.4:px.x+(px.x>111?-18:18);
  patrol.z=vertical?px.z+(px.z>111?-18:18):Math.round(px.z/48)*48-2.4;
  patrol.x=clamp(patrol.x,-137,137);patrol.z=clamp(patrol.z,-136,136);
 }
 if(!patrolLive)return;
 if(heat<=.05){patrolLive=false;patrol.node.visible=false;ticketTimer=0;tell('Parking patrol lost interest.',1.6);return;}
 const a=Math.atan2(px.x-patrol.x,px.z-patrol.z);
 const step=dt*Math.min(15,7+heat*2.2);
 const x=patrol.x+Math.sin(a)*step,z=patrol.z+Math.cos(a)*step;
 if(!world.blocked(x,patrol.z,.92))patrol.x=x;
 if(!world.blocked(patrol.x,z,.92))patrol.z=z;
 patrol.node.position.set(patrol.x,.0,patrol.z);patrol.node.rotation.y=a;
 if(dist(px.x,px.z,patrol.x,patrol.z)<4.9&&(!driving||Math.abs(driving.vel)<8)){
   ticketTimer+=dt;
   if(ticketTimer>2){cash=Math.max(0,cash-25);save();heat=0;patrolLive=false;patrol.node.visible=false;ticketTimer=0;tell('Parking ticket: −$25. You can keep driving.');}
 }else ticketTimer=Math.max(0,ticketTimer-dt*2);
}
function missionStep(){
 const p=point();if(!p)return;
 const m=missions[job];
 if(m.time&&startedAt&&t-startedAt>m.time){
  stage=0;startedAt=0;retryLocked=dist(px.x,px.z,m.points[0].x,m.points[0].z)<5.2;
  tell(retryLocked?'Time’s up. Leave the ring, then come back to retry.':'Time’s up. Return to the starting marker to retry.',4);return;
 }
 if(retryLocked){if(dist(px.x,px.z,p.x,p.z)>5.2)retryLocked=false;return;}
 if(dist(px.x,px.z,p.x,p.z)>3.5||p.car&&!driving)return;
 if(m.time&&!stage){startedAt=t;tell('Audit started. Follow the yellow markers.');}
 stage++;beep(420+stage*67,.14);
 if(stage>=m.points.length){
  if(m.time&&startedAt){const done=t-startedAt;best=best===null?done:Math.min(best,done);}
  score++;cash+=m.reward;job++;stage=0;startedAt=0;save();
  tell(job===missions.length?'Story complete. Palmetto is yours to explore.':m.name+' complete • +$'+m.reward,5.0);
 }
}
function step(dt){
 t+=dt;trafficStep(dt);playerStep(dt);movePatrol(dt);missionStep();
 for(const p of passes)if(!found.has(p.i)&&dist(px.x,px.z,p.x,p.z)<1.8){
  found.add(p.i);cash+=20;p.marker.visible=false;save();beep(770,.12);
  try{localStorage.setItem(ownKey+'-passes',JSON.stringify([...found]));}catch{}
  tell('Tourist pass +$20 • '+found.size+'/'+passes.length+' found');
 }
}
function follow(dt){
 const lookAhead=driving?clamp(driving.vel*.35,-3,8):0;
 cameraTarget.set(px.x+Math.sin(heading)*lookAhead,0,px.z+Math.cos(heading)*lookAhead);
 if(!camInit){camLook.copy(cameraTarget);camInit=true;}
 const weight=1-Math.exp(-dt*6.8);
 camLook.lerp(cameraTarget,weight);
 camera.position.set(camLook.x+12,camLook.y+56,camLook.z+19);
 camera.lookAt(camLook.x,camLook.y+1.0,camLook.z);
 playerRing.position.set(px.x,.17,px.z);playerRing.scale.setScalar(driving?1.42:1.0);
 const p=point();ring.visible=beacon.visible=!!p;
 if(p){ring.position.x=beacon.position.x=p.x;ring.position.z=beacon.position.z=p.z;ring.scale.setScalar(1+.065*Math.sin(t*4));}
 world.water.uniforms.uTime.value=t;
 for(const p of passes){p.marker.visible=!found.has(p.i)&&(p.x-px.x)**2+(p.z-px.z)**2<63**2;if(p.marker.visible){p.marker.rotation.y=t*1.7+p.i;p.marker.position.y=.94+Math.sin(t*3+p.i)*.21;}}
 if(t>=nextChunks){nextChunks=t+.2;world.update(px.x,px.z,budget);}
}
function drawMap(){
 const n=132,half=66,meters=1.12;map.setTransform(1,0,0,1,0,0);map.clearRect(0,0,n,n);map.fillStyle='#24243e';map.fillRect(0,0,n,n);map.save();map.translate(half,half);map.scale(meters,meters);map.translate(-px.x,-px.z);
 map.fillStyle='#396676';map.fillRect(145,px.z-90,100,180);
 map.strokeStyle='#77748d';map.lineWidth=8;map.beginPath();
 for(let i=-144;i<=144;i+=48){map.moveTo(i,-144);map.lineTo(i,144);map.moveTo(-144,i);map.lineTo(144,i);}
 map.stroke();
 for(const c of parked){map.fillStyle='#76d4cb';map.fillRect(c.x-1.36,c.z-1.36,2.72,2.72);}
 if(patrolLive){map.fillStyle='#ff78a8';map.fillRect(patrol.x-1.65,patrol.z-1.65,3.3,3.3);}
 for(const k of passes)if(!found.has(k.i)){map.fillStyle='#91ecdf';map.fillRect(k.x-1,k.z-1,2,2);}
 const p=point();
 if(p){const dx=p.x-px.x,dz=p.z-px.z,len=Math.max(1,Math.hypot(dx,dz)),s=Math.min(len,50)/len;map.beginPath();map.fillStyle='#ffda83';map.arc(px.x+dx*s,px.z+dz*s,3.3,0,Math.PI*2);map.fill();}
 map.restore();map.translate(half,half);map.rotate(-heading);map.fillStyle='#fff7ff';map.beginPath();map.moveTo(0,6);map.lineTo(-4,-4);map.lineTo(4,-4);map.closePath();map.fill();
}
function renderUI(){
 const m=missions[job],p=point();
 ui.district.textContent=px.x>82?'MARINA ROW':px.x<-64?'SODA DISTRICT':px.z>55?'SUNSET BOULEVARD':'PALMETTO STRIP';
 ui.chapter.textContent=m?'CHAPTER '+(job+1)+' / '+missions.length:'FREE ROAM';
 ui.objective.textContent=p?p.title:'Story complete';
 const info=p?Math.ceil(dist(px.x,px.z,p.x,p.z))+' m'+(p.car&&!driving?' • Find a car':startedAt&&m.time?' • '+Math.max(0,Math.ceil(m.time-t+startedAt))+'s': ' • '+m.name):'Explore the city or replay the story from Pause.';
 ui.detail.textContent=info;
 ui.vehicle.textContent=driving?driving.name.toUpperCase():'ON FOOT';
 ui.speed.textContent=driving?String(Math.round(Math.abs(driving.vel)*2.24)).padStart(2,'0'):'';
 ui.unit.textContent=driving?'MPH':'';
 ui.enter.textContent=driving?'Exit':'Enter';ui.gas.textContent=driving?'Gas':'Go';ui.brake.textContent=driving?'Brake':'Back';
 ui.wallet.textContent='$'+cash;
 const wanted=clamp(Math.ceil(Math.max(0,heat-.12)),0,3);ui.heat.textContent='●'.repeat(wanted)+'○'.repeat(3-wanted);
 if(t>messageUntil)ui.message.textContent='';
 drawMap();
 if(sound&&ac&&gain){engine.frequency.setTargetAtTime(46+(driving?Math.abs(driving.vel)*4.7:0),ac.currentTime,.085);gain.gain.setTargetAtTime(driving?.026:.005,ac.currentTime,.1);}
}
function frame(now){
 requestAnimationFrame(frame);
 const real=last?Math.max(0,(now-last)/1000):.016;last=now;
 const dt=Math.min(real,.085);
 if(running&&!paused){
  lag+=dt;
  while(lag>=1/60){step(1/60);lag-=1/60;}
  if(t>=lastUI){lastUI=t+.10;renderUI();}
  if(quality==='auto'&&real>0&&real<.25){
   fps+=(clamp(1/real,4,95)-fps)*.047;
   if(t>perfT){
    perfT=t+2.7;slow=fps<46?slow+1:0;fast=fps>57?fast+1:0;
    if(slow>=2&&scale>.67){scale=Math.max(.67,scale-.12);budget=scale<=.78?'performance':'auto';resize();slow=0;}
    else if(fast>=3&&scale<.99){scale=Math.min(1,scale+.07);budget=scale>.8?'auto':'performance';resize();fast=0;}
   }
  }
 }
 if(running&&!paused||dirty){follow(dt);renderer.render(scene,camera);dirty=false;}
}
function beep(hz=440,duration=.11){
 if(!sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(hz,ac.currentTime);g.gain.setValueAtTime(.08,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+duration);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+duration);
}
function toggleSound(){
 try{
  if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();engine=ac.createOscillator();gain=ac.createGain();engine.type='triangle';gain.gain.value=0;engine.connect(gain).connect(ac.destination);engine.start();}
  sound=!sound;if(sound){ac.resume().catch(()=>{});beep(420,.08);}else gain.gain.setTargetAtTime(0,ac.currentTime,.055);
  ui.audio.setAttribute('aria-pressed',String(sound));
 }catch{tell('Sound is unavailable on this device.');}
}
function setPause(next){
 if(!running)return;
 paused=next;keys.clear();pointers.clear();document.querySelectorAll('.pressed').forEach(e=>e.classList.remove('pressed'));
 $('pauseMenu').hidden=!paused;$('record').textContent=best===null?'Best boulevard lap: not set.':'Best boulevard lap: '+best.toFixed(1)+' seconds.'; $('record').textContent+=' Tourist passes: '+found.size+'/'+passes.length+'.';
 $('replay').hidden=job<missions.length;if(gain&&paused)gain.gain.setTargetAtTime(0,ac.currentTime,.06);
}
function rescue(){
 if(driving){driving.x=3;driving.z=9.5;driving.a=Math.PI;driving.vel=0;driving.node.position.set(3,0,9.5);driving.node.rotation.y=Math.PI;}else{actor.node.position.set(spawn.x,0,spawn.z);}
 px.x=driving?driving.x:spawn.x;px.z=driving?driving.z:spawn.z;
 heat=0;patrolLive=false;patrol.node.visible=false;ticketTimer=0;camInit=false;
 if(startedAt){startedAt=0;stage=0;}retryLocked=false;
 setPause(false);tell('Back on Palmetto Strip.');
}
$('launch').addEventListener('click',()=>{running=true;paused=false;front.hidden=true;controls.hidden=false;renderUI();tell('Walk to the marker, or try the pink car nearby.',4);});
$('pause').addEventListener('click',()=>setPause(true));$('resume').addEventListener('click',()=>setPause(false));$('rescue').addEventListener('click',rescue);
const replay=document.createElement('button');replay.id='replay';replay.textContent='Replay story';replay.hidden=true;$('rescue').after(replay);
replay.addEventListener('click',()=>{job=0;stage=0;startedAt=0;save();rescue();tell('Story restarted. Your best lap is kept.');});
$('quality').addEventListener('click',e=>{quality=quality==='auto'?'performance':quality==='performance'?'high':'auto';budget=quality;scale=1;resize();nextChunks=0;e.currentTarget.textContent='Graphics: '+(quality==='auto'?'Auto':quality==='high'?'High':'Performance');});
$('sound').addEventListener('click',toggleSound);$('enter').addEventListener('click',enterExit);
document.addEventListener('keydown',e=>{
 if(!running)return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD','KeyE','Escape'].includes(e.code))e.preventDefault();
 if(!e.repeat&&e.code==='Escape'){setPause(!paused);return;}
 if(paused)return;
 if(!e.repeat&&e.code==='KeyE')enterExit();
 keys.add(e.code);
});
document.addEventListener('keyup',e=>keys.delete(e.code));
for(const b of document.querySelectorAll('[data-hold]')){
 b.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,b.dataset.hold);b.classList.add('pressed');b.setPointerCapture(e.pointerId);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>{pointers.delete(e.pointerId);if(![...pointers.values()].includes(b.dataset.hold))b.classList.remove('pressed');});
}
addEventListener('blur',()=>{if(running&&!paused)setPause(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)setPause(true);});
try{initial();}catch(e){console.error(e);$('launch').textContent='Graphics unavailable';notes.textContent='This game needs WebGL 2. Try Safari or Chrome with WebGL enabled.';}

// Optional harness on the loopback test server. Not exposed on a deployed origin.
if(['127.0.0.1','localhost'].includes(location.hostname)&&location.search.includes('qa=1'))window.qa={
 snapshot:()=>({job,stage,cash,best,heat,patrolLive,driving:driving?.name,pos:{...px},target:point(),scale,quality,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}),
 placeAtMarker(){const p=point();if(!p)return;px.x=p.x;px.z=p.z;if(driving){driving.x=p.x;driving.z=p.z;driving.vel=0;}camInit=false;},
 timeout(){if(startedAt)startedAt=t-100;},
 offMarker(){const p=point();px.x=p.x;px.z=p.z+12;if(driving){driving.x=p.x;driving.z=p.z+12;driving.vel=0;}camInit=false;},
 marina(){px.x=140;px.z=18;if(driving){driving.x=140;driving.z=18;driving.vel=0;}camInit=false;},
 raiseHeat(){heat=2.5;}
};
