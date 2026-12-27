import {rooftop} from './rooftop.js'
import {flight} from './steering.js'
import {continuity} from './blend.js'
import {fall,mishap} from './fall.js'
let fallen=null,grace=0,runup=0
import {outfit} from './outfit.js'
import {advanceVault} from './vault.js'
import {setupMenu} from './menu.js'
import {AutoFlip} from './autoflip.js'
import {blocks,build,resolve,ballFloor} from './course.js'
import {link,request} from './combos.js'
import {support,closest,runToSupport,stepCast,collide,RAIL_Z} from './castaway.js'
import {advance} from './webster.js'
import * as T from './three.js'
import {diver} from './diver.js'
import {Controls} from './controls.js'
const $=id=>document.getElementById(id), canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.03,180)
support(scene);build(scene)
const assist=new AutoFlip()
const player=diver(scene),ctrl=new Controls(),pos=new T.Vector3(),target=new T.Vector3()
const lightRig=rooftop(scene,renderer,player)
const blend=continuity(player)
let quality=1
const levels=['Performance','High','Ultra']
$('quality').onclick=()=>{
 quality=(quality+1)%3
 $('quality').textContent=levels[quality]
 scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow){
  const n=[1024,2048,4096][quality]
  o.shadow.mapSize.set(n,n)
  o.shadow.map?.dispose();o.shadow.map=null
 }})
 resolution=1;resize()
}
const {sin,cos,PI,exp,hypot,min,max}=Math
let sprint=0
let resolution=1,headroom=0
let yaw=0,elev=.11,zoom=.93,view=0,speed=1,sim=0,vx=0,vz=0,up=0
let jx=0,jz=0,stick=null,originX=0,originY=0,radius=30,keys={},looks=new Map(),balls=[]
const ballMesh=new T.SphereGeometry(.127,18,12),paint=new T.MeshStandardMaterial({color:0xff6627,roughness:.48})
function release(){
 sprint=0
 ctrl.next=ctrl.run=null
 keys={};stick=null;looks.clear();jx=jz=0
 cancelCharge();$('nub').style.transform=''
}
function reset(){
 blend(0,true)
 fallen=null;grace=0;runup=0
 assist.resetLine();assist.toggle(assist.enabled);release();pos.set(0,0,0);yaw=0;view=0;elev=.11;zoom=.93;vx=vz=up=0
 target.set(0,1.12,0)
 ctrl.reset(0);station=0;$('platform').textContent="02 Castaway ›"
 for(let b of balls)scene.remove(b)
 balls=[];$('view').textContent='Orbit'
}
ctrl.free=true
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.setViewOffset(innerWidth,innerHeight,0,camera.aspect<.95?innerHeight*.078:0,innerWidth,innerHeight);camera.updateProjectionMatrix()
 const native=min(2,devicePixelRatio,Math.sqrt([1350000,2350000,8400000][quality]/(innerWidth*innerHeight)))
 renderer.setPixelRatio(native*resolution)
 renderer.setSize(innerWidth,innerHeight)
}
onresize=resize;resize()
function toss(){
 if(ctrl.cast)return
 const b=balls.length<5?new T.Mesh(ballMesh,paint):balls.shift()
 player.toss(sim)
 const h=ctrl.heading
 b.position.copy(pos);b.position.y=pos.y+1.38+ctrl.lift
 b.vel=new T.Vector3(-sin(h)*6.5,2.2, -cos(h)*6.5)
 b.position.addScaledVector(b.vel,.068);scene.add(b);balls.push(b)
}
function action(id,fn){
 const b=$(id)
 b.onpointerdown=e=>{if(e.button===0){e.preventDefault();fn()}}
 b.onclick=e=>{if(!e.detail)fn()}
}
const webIds=['webster','half','full','arabian']
const directions={front:-1,back:1,webster:2,half:2,full:2,arabian:2,castaway:3}
let charging=null,station=-1,chargeText=""
function cancelCharge(){
 if(charging)charging.button.classList.remove('loading')
 charging=null;ctrl.charge=0
}
function beginCharge(id,pointer){
 if(charging)return
 const button=$(id)
 charging={button,variant:Math.max(0,webIds.indexOf(id)),pointer,start:performance.now(),dir:directions[id]}
 button.style.setProperty('--fill','0%')
 button.classList.add('loading')
}
function readPower(){
 const power=min(1,(performance.now()-charging.start)/1100)
 charging.power=power
 charging.button.style.setProperty('--fill',power*100+'%')
 chargeText=(charging.dir===2?names[charging.variant]:charging.button.textContent.trim())+' · '+Math.round(power*100)+'%'
 ctrl.charge=ctrl.web||ctrl.cast||ctrl.run?0:power
 return power
}
function finishCharge(pointer){
 if(charging?.pointer!==pointer)return
 const power=readPower(),dir=charging.dir,variant=charging.variant
 cancelCharge()
 request(ctrl,dir,power,variant)
}
for(const id of Object.keys(directions)){
 const b=$(id)
 b.onpointerdown=e=>{
  if(e.button!==0||charging)return
  e.preventDefault();b.setPointerCapture(e.pointerId);beginCharge(id,e.pointerId)
 }
 b.onpointerup=e=>finishCharge(e.pointerId)
 b.onpointercancel=b.onlostpointercapture=e=>{if(charging?.pointer===e.pointerId)cancelCharge()}
 b.oncontextmenu=e=>e.preventDefault()
 b.onclick=e=>{if(!e.detail&&!charging)request(ctrl,directions[id],.6,Math.max(0,webIds.indexOf(id)))}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
const manualVaults=[['safety','Safety Vault'],['quickVault','Speed Vault']]
for(const [id,name] of manualVaults)action(id,()=>{
 if(charging)return
 assist.turn=null
 assist.until=0
 assist.repeatVault=assist.repeatVault===name?'':name
})
action('repeat',()=>{if(!charging){if(assist.repeatVault)assist.repeatVault='';else assist.repeat(ctrl)}})
action('jump',()=>{if(ctrl.run){ctrl.run=ctrl.next=null}request(ctrl,0,.6)});action('throw',toss)
const names=['Webster','Webster ½','Full Roll','Arabian']
ctrl.variant=0
function pauseControls(){
 sprint=0
 keys={};stick=null;looks.clear();jx=jz=0
 cancelCharge();$('nub').style.transform=''
}
const showLine=setupMenu(assist,pauseControls,x=>{reset();pos.x=target.x=x;station=[0,4,-4].indexOf(x);$('platform').textContent=["02 Castaway ›","03 Street ›","01 Platforms ›"][station]})
outfit(player,scene,pauseControls)
$('auto').onclick=()=>{
 if(assist.line.active&&assist.line.finished){assist.line.reset();assist.toggle(true)}
 else {assist.repeatVault='';assist.toggle(!assist.enabled)}
 $('auto').setAttribute('aria-pressed',String(assist.enabled))
}
$('face').onclick=()=>{
 ctrl.free=!ctrl.free;ctrl.target=ctrl.heading
 $('face').setAttribute('aria-pressed',String(ctrl.free))
}
$('speed').onclick=()=>{
 speed=speed===1?.5:speed===.5?.25:1
 $('speed').textContent=speed+'×'
}
$('view').onclick=()=>{
 view=(view+1)%4
 yaw=view?ctrl.heading+[0,PI/2,PI,0][view]:0;elev=view?.06:.16
 $('view').textContent=['Orbit','Side','Front','Rear'][view]
}
$('reset').onclick=reset
$('platform').onclick=()=>{
 const next=(station+1)%(blocks.length+3)
 reset();station=next
 if(next<3){pos.x=target.x=[0,4,-4][next];$('platform').textContent=["02 Castaway ›","03 Street ›","01 Platforms ›"][next];return}
 const b=blocks[next-3]
 pos.set(b.x,b.h,b.z)
 up=b.h;target.set(b.x,b.h+1.12,b.z);elev=.33
 $('platform').textContent=b.h.toFixed(2)+' m  ›'
}
function joystick(x,y){
 const r=hypot(x,y),gain=min(1,max(0,(r-4)/(radius-4)))/max(r,.001)
 jx=x*gain;jz=y*gain
 $('nub').style.transform='translate('+jx*radius+'px,'+jz*radius+'px)'
}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 const x=e.clientX,y=e.clientY,box=$('stick').getBoundingClientRect()
 const cx=box.left+box.width/2,cy=box.top+box.height/2
 const inside=hypot(x-cx,y-cy)<=box.width/2
 if(stick===null&&(inside||(x<innerWidth*.39&&y>innerHeight*.47&&e.pointerType!=='mouse'))){
  stick=e.pointerId
  radius=(box.width-$('nub').offsetWidth)/2
  originX=inside?cx:x;originY=inside?cy:y
  joystick(x-originX,y-originY)
 }else looks.set(e.pointerId,{x,y})
}
canvas.onpointermove=e=>{
 const x=e.clientX,y=e.clientY
 if(e.pointerId===stick)return joystick(x-originX,y-originY)
 const old=looks.get(e.pointerId);if(!old)return
 if(looks.size===2){
  const other=[...looks.values()].find(v=>v!==old)
  zoom=max(.56,min(2,zoom*max(1,hypot(old.x-other.x,old.y-other.y))/max(1,hypot(x-other.x,y-other.y))))
 }else{
  yaw-=(x-old.x)*.006;elev=max(.015,min(1.25,elev+(y-old.y)*.005))
  view=0;$('view').textContent='Orbit'
 }
 old.x=x;old.y=y
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 looks.delete(e.pointerId)
 if(e.pointerId===stick){stick=null;joystick(0,0)}
}
canvas.onwheel=e=>{zoom=max(.56,min(2,zoom*exp(e.deltaY*.001)))}
reset()
onblur=release
onkeydown=e=>{
 if($('settings').open||$('outfit').open)return
 if(e.code==='KeyI'&&!e.repeat){document.body.classList.toggle('clean');return}
 if(e.code==='KeyL'&&!e.repeat){$('platform').click();return}
 if(e.code==='KeyH'&&!e.repeat){ctrl.variant=(ctrl.variant+1)%webIds.length;return}
 if(e.code==='Space')e.preventDefault()
 if(e.repeat)return
 keys[e.code]=1
 const b={Space:'jump',KeyG:'auto',KeyC:'castaway',KeyZ:webIds[ctrl.variant],KeyQ:'front',KeyE:'back',KeyF:'face',KeyR:'reset',KeyT:'throw',KeyV:'view',KeyX:'speed'}[e.code]
 if(b in directions)beginCharge(b,e.code)
 else if(b)$(b).click()
}
onkeyup=e=>{keys[e.code]=0;finishCharge(e.code)}
let last=performance.now(),start=last,frames=0,slow=0,fast=0
function frame(now){
 if($('settings').open||$('outfit').open){last=start=now;frames=0;requestAnimationFrame(frame);return}
 if(charging)readPower()
 const elapsed=min(.15,max(.0001,(now-last)/1000))*speed
 last=now
 const steps=Math.ceil(elapsed/.03334)
 for(let i=0;i<steps;i++)simulate(elapsed/steps)
 lightRig(camera,pos)
 renderer.render(scene,camera)
 showFPS(now)
 requestAnimationFrame(frame)
}
function simulate(dt){
 sim+=dt
 grace=max(0,grace-dt)
 if(fallen){
  ctrl.next=null
  if(fallen(dt,sim)){
   fallen=null;runup=0;ctrl.reset(ctrl.heading);grace=.55
   cancelCharge()
  }
  return finishFrame(dt)
 }
 let impact=false
 const drop=-ctrl.speed
 let motionX=vx,motionZ=vz
 const x=jx+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0)
 const z=jz+(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0)
 const magnitude=hypot(x,z)
 if(ctrl.flow&&!ctrl.air&&(!ctrl.web||ctrl.web.f>=77)){
  if(ctrl.web&&ctrl.web.f>=77&&(ctrl.flow.roll||Number.isFinite(ctrl.flow.exit))){
   ctrl.flow.pace=min(ctrl.flow.roll?1.14:3,ctrl.flow.exit??Infinity);ctrl.flow.gain=1
  }
  else ctrl.flow=null
 }
 const running=(keys.ShiftLeft||keys.ShiftRight)&&magnitude>.12&&!ctrl.run&&!ctrl.cast&&!ctrl.vault
 sprint+=((running?1:0)-sprint)*(1-exp(-dt*(running?8:12)))
 const pace=3+1.5*sprint
 const k=ctrl.flow?3/max(1,magnitude):ctrl.web?.assisted?min(3,2.26/max(.001,magnitude)):(ctrl.web?.course?2.26:pace)/max(1,magnitude)
 const q=1-exp(-16*dt)
 // Preset views keep the movement axes fixed for side and front inspection.
 const base=view?0:yaw
 const stickX=x*cos(base)+z*sin(base),stickZ=z*cos(base)-x*sin(base)
 vx+=(k*stickX-vx)*q
 vz+=(k*stickZ-vz)*q
 motionX=vx;motionZ=vz
 if(!ctrl.air&&!(ctrl.web&&ctrl.web.f>=65&&ctrl.web.f<77))ctrl.arc=null
 assist.hint=""
 const manualVault=!!assist.repeatVault
 if(charging)assist.turn=null
 ctrl.setHeading=assist.turn?.h
 if((assist.enabled||assist.repeatVault)&&!charging)assist.check(ctrl,pos,vx,vz,x*cos(base)+z*sin(base),z*cos(base)-x*sin(base),dt)
 const assisted=assist.hint&&ctrl.next?.dir===2
 const autoVariant=assisted?ctrl.next.variant:0
 link(ctrl,pos,dt)
 assist.line.confirm(ctrl)
 if(assisted&&ctrl.web){ctrl.web.assisted=true;ctrl.web.course=true;ctrl.web.setup=ctrl.flow?.prep}
 const ox=pos.x,oz=pos.z
 if(ctrl.vault){ctrl.planted=false;advanceVault(ctrl,pos,dt)}
 else {
 const drive=advance(ctrl,dt,pos),w=ctrl.web
 // Preserve steering intent for the selector, but never integrate it into
 // world position during compression, a planted set or a recovery pose.
 const rolling=w?.variant===2&&w.f>=77&&w.f<97
 const set=w&&w.f<65
 // A committed single-leg set keeps its approach axis even if the
 // player is already pointing towards the following obstacle.
 if(set&&w.axisX===undefined&&hypot(vx,vz)>.2){
  const pace=hypot(vx,vz)
  w.axisX=vx/pace;w.axisZ=vz/pace
 }
 const planted=!ctrl.air&&!ctrl.run&&!rolling&&(
  set||w&&w.f>=77||ctrl.cast?.f>=85||
  !ctrl.cast&&!w&&(ctrl.recovery<.096+.14*ctrl.unstable||ctrl.holdCharge))
 ctrl.planted=!!planted
 const stride=planted||w?.assisted?0:drive*Math.max(0,(w?.course?2.05+.22*w.bias:2.15+.68*(w?.bias||0))-hypot(vx,vz)*(w?.course?1:.72))
 const heading=w?.heading??ctrl.heading
 const airborne=ctrl.air||w&&w.f>=65&&w.f<77
 if(!airborne)ctrl.arc=null
 const stumble=planted?0:ctrl.stepSpeed()
 if(ctrl.run){
  vx=vz=0;runToSupport(ctrl,pos,dt)
 }else{
 const ratio=ctrl.flow?min(magnitude>.13?ctrl.flow.gain||1:1,ctrl.flow.pace/max(.001,hypot(vx,vz))):1
 // Account for the approach distance once at push-off.
 if(w&&ctrl.air&&!w.boost){
  const flight=ctrl.flow?.flight??ctrl.remaining()
  w.boost=w.assisted?1+(w.setup??(w.variant===3?.235:14/30))/flight:1
 }
 const scale=ratio*(ctrl.air&&magnitude>.13?(w?.boost??1):1)
 let mx=scale*vx-sin(heading)*stride,mz=scale*vz-cos(heading)*stride
 if(airborne){
  if(!ctrl.arc&&w?.axisX!==undefined){
   const speed=scale*hypot(vx,vz)
   mx=speed*w.axisX-sin(heading)*stride
   mz=speed*w.axisZ-cos(heading)*stride
  }
  const a=flight(ctrl,mx,mz,stickX,stickZ,dt)
  motionX=mx=a.vx;motionZ=mz=a.vz
 }else if(ctrl.free&&!w&&!ctrl.cast&&ctrl.setHeading===undefined&&!assist.turn&&magnitude>.12){
  const alignment=-(sin(ctrl.heading)*stickX+cos(ctrl.heading)*stickZ)/magnitude
  const brake=max(0,min(1,(alignment+.28)/1.1))
  mx*=brake;mz*=brake
 }
 if(!planted){
  pos.x+=dt*(mx-sin(ctrl.catchYaw)*stumble)
  pos.z+=dt*(mz-cos(ctrl.catchYaw)*stumble)
 }
 }
 if(ctrl.cast)ctrl.cast.rebound=assist.enabled&&magnitude>.2&&ctrl.unstable<.13&&(assist.mode==="Master"||assist.line.active)
 stepCast(ctrl,pos,dt)
 const wantedX=pos.x,wantedZ=pos.z
 if(!ctrl.cast&&(!ctrl.air||ctrl.y<.99))collide(pos,ctrl.air?.17:.45)
 if(planted){pos.x=ox;pos.z=oz}
 resolve(ctrl,pos,ox,oz,dt)
 const blocked=hypot(pos.x-wantedX,pos.z-wantedZ)
 const normal=blocked>1e-6?((wantedX-pos.x)*motionX+(wantedZ-pos.z)*motionZ)/blocked:0
 impact=!planted&&!grace&&!ctrl.cast&&!ctrl.run&&blocked>.001&&
  (ctrl.air&&normal>1.15||!ctrl.air&&runup>.38&&normal>2.48&&hypot(wantedX-ox,wantedZ-oz)>2.35*dt)
 }
 runup=ctrl.air||ctrl.vault||ctrl.cast||ctrl.run||ctrl.planted||hypot(pos.x-ox,pos.z-oz)<1.8*dt?0:runup+hypot(pos.x-ox,pos.z-oz)
 assist.observe(ctrl)
 showLine(ctrl)
 const repeatLabel=assist.repeatVault?'Cancel':'Repeat'
 if($('repeat').textContent!==repeatLabel){
  $('repeat').textContent=repeatLabel
  $('repeat').setAttribute('aria-pressed',String(!!assist.repeatVault))
 }
 $('repeat').disabled=!assist.last&&!assist.repeatVault
 for(const [id,name] of manualVaults){
  const b=$(id),active=String(assist.repeatVault===name)
  if(b.getAttribute('aria-pressed')!==active)b.setAttribute('aria-pressed',active)
 }
 const w=ctrl.web
 const queued=ctrl.next?['front','jump','back',webIds[ctrl.next.variant],'castaway'][ctrl.next.dir+1]:''
 if($('moves').dataset.next!==queued){
  const old=$('moves').dataset.next
  if(old)$(old).classList.remove('pending')
  if(queued)$(queued).classList.add('pending')
  $('moves').dataset.next=queued
 }
 const aim=ctrl.run?.b??(charging?.dir===3?closest(pos):null)
 const label=aim?.d?aim.h.toFixed(2)+' m '+(aim.type==='deck'?'platform':aim.type):'rail'
 const hint=assist.repeatVault?'Next · '+assist.repeatVault:ctrl.next?'Next · '+({'-1':'Front flip',0:'Jump',1:'Backflip',2:names[ctrl.next.variant],3:'Castaway'}[ctrl.next.dir])+(ctrl.next.dir?' · '+Math.round(ctrl.next.power*100)+'%':''):ctrl.run?label+' · Jump to cancel':aim?'Castaway · '+label:ctrl.vault||ctrl.web||ctrl.cast||ctrl.air?'Hold and release to queue':assist.enabled?assist.mode+' · Steer with the stick':!$('safety').hidden||!$('quickVault').hidden?'Tap vault · Hold flip':'Hold to charge · Release to flip'
 if(assist.hint&&!manualVault){assist.move=assisted?names[autoVariant]:assist.hint;assist.until=sim+.8}
 const message=charging?(aim?label+' · '+Math.round(charging.power*100)+'%':chargeText):assist.enabled&&!charging&&!ctrl.next&&sim<assist.until?'Auto Flip · '+assist.move:hint
 if($('chargeHint').textContent!==message)$('chargeHint').textContent=message
 ctrl.update(dt,pos.y,base,x,z,motionX,motionZ)
 ctrl.holdCharge=!!charging&&!ctrl.air&&(ctrl.holdCharge||ctrl.landed||ctrl.justVaulted||ctrl.recovery<.15)
 assist.touchdown(ctrl,x*cos(base)+z*sin(base),z*cos(base)-x*sin(base),charging)
 assist.prepare(ctrl,pos,motionX,motionZ,dt,charging)
 player.move(pos,ctrl.heading,-.04,sim,dt,false,pos.y,ctrl)
 const reason=mishap(pos,ctrl,impact,drop)
 if(reason){
  fallen=fall(player,pos,ctrl,motionX,ctrl.landed?-drop:ctrl.speed,motionZ)
  $('chargeHint').textContent=reason+' · Recovering'
  vx=vz=0;assist.turn=null;assist.until=0;assist.repeatVault=''
  ctrl.reset(ctrl.heading);cancelCharge()
 }
 finishFrame(dt)
}
function finishFrame(dt){
 blend(dt,false,!!fallen)
 const w=ctrl.web
 for(const b of balls){
  const side=Math.sign(b.position.z-RAIL_Z)||1
  b.vel.y-=9.81*dt;b.position.addScaledVector(b.vel,dt)
  if(Math.abs(b.position.y-.95)<.167&&Math.abs(b.position.x)<1.07&&Math.abs(b.position.z-RAIL_Z)<.202){
   b.position.z=RAIL_Z+side*.202;b.vel.z=side*Math.abs(b.vel.z)*.68
  }
  const floor=ballFloor(b,dt)+.127
  if(b.position.y<floor){b.position.y=floor;b.vel.y=Math.abs(b.vel.y)*.58;b.vel.x*=.81;b.vel.z*=.81}
 }
 up+=(pos.y-(fallen?.42:0)+(ctrl.cast?Math.max(0,ctrl.cast.k[2]-1)*.56:w?.f>64&&w.f<77&&!w.course?.18*sin(PI*(w.f-64)/13):ctrl.lift*.58)-up)*(1-exp(-16*dt))
 const airborne=ctrl.vault||ctrl.air||w||ctrl.cast
 headroom+=((airborne?.48:0)-headroom)*(1-exp(-(airborne?9:4)*dt))
 const distance=zoom*(max(camera.aspect<.95?5.75:4.8,2.32/camera.aspect)+headroom)
 target.x+=(pos.x-target.x)*(1-exp(-11*dt));target.z+=(pos.z-target.z)*(1-exp(-11*dt))
 target.y=1.12+up
 camera.position.set(target.x+distance*cos(elev)*sin(yaw),target.y+distance*sin(elev),target.z+distance*cos(elev)*cos(yaw))
 camera.lookAt(target)
}
function showFPS(now){
 frames++
 if(now-start>=900){
  const fps=1000*frames/(now-start)
  $('fps').textContent=Math.round(fps)+' FPS'
  slow=fps<40?slow+1:0;fast=fps>56?fast+1:0
  // Require sustained load before resizing, and recover detail gradually.
  const next=quality===2?1:slow>=2?max(.62,resolution-.13):fast>=6?min(1,resolution+.06):resolution
  if(next!==resolution){resolution=next;slow=fast=0;resize()}
  start=now;frames=0
 }
}
requestAnimationFrame(frame)
