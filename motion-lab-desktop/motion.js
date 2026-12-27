import {supportFoot} from './landing.js'
import {vaultPose} from './vault.js'
import {castPose} from './castaway.js'
import {pose} from './webster.js'
// Distances are metres. The camera supplies aim, while collision-resolved
// displacement supplies the direction and cadence of each step.
const {sin,cos,abs,hypot,atan2,acos,exp,PI,min,max}=Math
const clamp=(a,l=-1,h=1)=>min(h,max(l,a))
const wrap=x=>atan2(sin(x),cos(x))
const smooth=u=>u*u*(3-2*u)
const mix=(a,b,u)=>a+(b-a)*u
const ease=(k,dt)=>1-exp(-k*dt)
export function locomotion({body,chest,head,sides,shadow,impact}){
 // Two cascaded joint filters in simulation time. Leave the player path
 // and the pelvis pivot independent of the limb follow-through.
 const joints=[chest,head,...sides.flatMap(s=>[s.arm,s.fore,s.thigh,s.shin,s.boot])].map(node=>({
  q:node.quaternion,a:node.quaternion.clone(),b:node.quaternion.clone(),
  leg:sides.some(s=>[s.thigh,s.shin,s.boot].includes(node))
 }))
 const support=supportFoot(body,sides)
 const rootFrom=body.quaternion.clone(),pelvis=body.position.clone()
 const exit=joints.map(({q})=>({q,from:q.clone()}))
 let px,pz,prevYaw,base,hips,turn=0,vx=0,vz=0,leanX=0,leanZ=0
 let wasMoving=false,swing=null,next=1,progress=0,duration=.28,thrown=-10,wetness=0
 let weight=0,roll=0,twist=0,level=0,lastTime=-2
 for(const leg of sides)Object.assign(leg,{x:0,z:0,y:0,lift:0,angle:0,reach:0})
 function move(p,yaw,pitch,t,dt,wet,h,jump){
  const out=jump.outgoing
  if(out&&out.age===0){
   for(const j of exit)j.from.copy(j.q)
   rootFrom.copy(body.quaternion)
   out.height=body.position.y-h+.946*(1-2*(rootFrom.x**2+rootFrom.z**2))
   hips=jump.heading;roll=0
  }
  dt=clamp(dt,.001,.066)
  const reset=px===undefined||hypot(p.x-px,p.z-pz)>.42||t-lastTime>.18
  lastTime=t
  if(reset){
   px=p.x;pz=p.z;prevYaw=hips=yaw;base=h
   vx=vz=turn=weight=leanX=leanZ=roll=twist=level=0
   swing=null;wasMoving=false;wetness=+wet
  }
  const dx=(p.x-px)/dt,dz=(p.z-pz)/dt,speed=hypot(dx,dz)
  px=p.x;pz=p.z
  const c=cos(yaw),s=sin(yaw)
  const change=wrap(yaw-prevYaw);prevYaw=yaw
  turn=mix(turn,clamp(change/dt/3),ease(10,dt))
  const ax=dx-vx,az=dz-vz
  vx+=ax*ease(21,dt);vz+=az*ease(21,dt)
  const side=vx*c-vz*s,forward=-vx*s-vz*c
  const normal=max(.55,hypot(side,forward)),lateral=side/normal,front=forward/normal
  wetness=mix(wetness,+wet,ease(9,dt))
  weight=mix(weight,clamp(speed/(wet?1.72:3),0,1),ease(13,dt))
  // Preserve the gaze while the pelvis steers into a sidestep.
  const steering=front<-.08?mix(1,-1,smooth(clamp((-front-.08)/.45,0,1))):1
  const target=yaw-(jump.arc?0:jump.free?.38:1)*steering*clamp(atan2(lateral,abs(front)), -1.18,1.18)*min(1,weight*3)
  hips+=clamp(wrap(target-hips)*ease(13,dt),-8*dt,8*dt)
  hips=yaw+clamp(wrap(hips-yaw),-1.18,1.18)
  const ch=cos(hips),sh=sin(hips)
  leanX=mix(leanX,clamp(side*.046+(ax*c-az*s)*.115-turn*.047,-.23,.23),ease(10,dt))
  leanZ=mix(leanZ,clamp(forward*.045-(ax*s+az*c)*.098,-.2,.24),ease(11,dt))
  const sprint=jump.air||jump.web||jump.vault||jump.cast?0:clamp((speed-3)/1.5,0,1)
  const moving=speed>.105
  const width=.131+.037*abs(lateral)*weight+.012*wetness
  let err=0,far=null
  for(const leg of sides){
   leg.homeX=p.x+leg.i*width*ch;leg.homeZ=p.z-leg.i*width*sh
   if(reset){leg.x=leg.homeX; leg.z=leg.homeZ;leg.y=h;leg.angle=hips;leg.lift=0}
   const offset=hypot(leg.homeX-leg.x,leg.homeZ-leg.z)+.11*abs(wrap(hips-leg.angle))+.7*abs(h-leg.y)
   if(offset>err){err=offset;far=leg}
  }
  if(jump.landing?.contact){swing=null;next=-jump.landing.lead}
  if(jump.air||jump.landed){
   swing=null;next=-(jump.landing?.lead??jump.lead)
   for(const foot of sides){
    const reach=foot.i*jump.lead*(.065+.09*weight)
    foot.x=foot.homeX-sh*reach+.045*jump.side
    foot.z=foot.homeZ-ch*reach-.045*jump.forward
    foot.angle=hips;foot.y=h;foot.lift=0
   }
  }else if(!swing&&(moving||err>.048)){
   if(!moving)next=far.i
   else if(!wasMoving&&abs(side)>.13)next=Math.sign(side)
   swing=sides[next>0?1:0];next=-swing.i
   swing.fromX=swing.x;swing.fromZ=swing.z;swing.fromY=swing.y
   progress=0;duration=moving?clamp(.365-.051*speed+.015*wetness,.158,.36):.18
  }
  wasMoving=moving
  // Only the swinging foot advances. Keep the other ankle fixed in world space.
  if(swing){
   const leg=swing
   duration=mix(duration,moving?clamp(.365-.051*speed+.015*wetness,.158,.36):.169,ease(15,dt))
   progress=min(1,progress+dt/duration)
   const u=smooth(progress),arc=sin(PI*progress),lead=duration*(1.47-progress)
   const reach=min(.36,lead*hypot(vx,vz)),f=reach/max(.001,hypot(vx,vz))
   leg.x=mix(leg.fromX,leg.homeX+vx*f,u)
   leg.z=mix(leg.fromZ,leg.homeZ+vz*f,u)
   leg.angle+=wrap(hips-leg.angle)*ease(20,dt)
   leg.y=mix(leg.fromY,h,u)
   leg.lift=arc*arc*(.041+.065*sprint+weight*(.106+.082*wetness)+min(.105,abs(h-leg.fromY)*.68))
   if(progress>=1){
    if(wet&&moving&&!jump.air&&!jump.landed)impact(leg.x,leg.z,t,.3+.27*weight)
    swing=null
   }
  }
  const sway=swing?-swing.i*sin(PI*progress):0
  roll=mix(roll,sway*(.018+.018*weight),ease(21,dt))
  const breath=sin(t*2.2),strideLift=abs(sway)*weight
  base=jump.air||jump.landed?h:mix(base,h,ease(22,dt))
  base=clamp(base,h-.125,h+.125)
  level=mix(level,-.023-.048*weight+.036*strideLift-.022*wetness,ease(21,dt))
  body.position.set(p.x+roll*ch,(jump.air||jump.landed?h:base)+level+jump.sink,p.z-roll*sh)
  const brace=jump.brace,dir=Math.sign(jump.error),prep=jump.prep
  body.position.y-=.165*prep
  // Lower the pelvis before solving the legs so the feet stay grounded.
  body.position.y=mix(body.position.y,h+(dir<0?-.37:-.47),brace)
  body.rotation.set(0,hips,0,'YXZ')
  shadow.position.set(p.x,wet?-.084:h+.007,p.z)
  shadow.scale.setScalar(1-.28*jump.lift)
  const age=t-thrown,cast=age<.115?smooth(age/.115):1-smooth(clamp((age-.115)/.48,0,1))
  let split=0
  for(const leg of sides){
   const {i,thigh,shin,boot}=leg
   const rx=leg.x-body.position.x,rz=leg.z-body.position.z
   let x=clamp(rx*ch-rz*sh-i*.107,-.29,.29)
   // Keep ankles on their own sides during a rapid reversal.
   x=i*max(-.033,i*x)
   const z=clamp(rx*sh+rz*ch,-.43,.43)
   const down=clamp(body.position.y+.946-(leg.y+.094+leg.lift),.38,.85)
   // Ease into full extension instead of hitting the singular straight knee.
   const length=hypot(x,z,down)
   const distance=length>.82?.852-.032*exp((.82-length)/.032):max(.31,length)
   const bend=acos(distance/.852),abduct=atan2(x,down)
   const thighAngle=atan2(-z,hypot(x,down))+bend
   thigh.rotation.set(thighAngle,0,abduct,'ZXY')
   shin.rotation.set(-2*bend,0,0)
   boot.rotation.set(2*bend-thighAngle-.55*leg.lift,clamp(wrap(leg.angle-hips),-.48,.48)-i*.065,-abduct,'XZY')
   leg.reach=mix(leg.reach,clamp(-z*3.4),ease(24,dt))
   split+=i*leg.reach*.5
  }
  body.position.y+=jump.lift
  const tuck=jump.air&&!jump.flip?min(jump.tuck,jump.lift*3.8):0
  for(const {i,thigh,shin,boot} of sides){
   const knee=i===1?1.28:.91
   thigh.rotation.x=mix(thigh.rotation.x,i===1?.97:.34,tuck)
   shin.rotation.x=mix(shin.rotation.x,-knee,tuck)
   boot.rotation.x=mix(boot.rotation.x,.12,tuck)
  }
  twist=mix(twist,-.156*split+.14*turn+.27*cast,ease(16,dt))
  const look=wrap(yaw-hips)
  chest.position.y=.95+.005*breath
  chest.rotation.set(-leanZ-.024-.055*cast,look*.51+twist,-leanX-.63*roll+.009*breath,'YXZ')
  head.rotation.set(pitch*.68+.68*leanZ+.013*sin(t*1.93),look*.47-.83*twist+.075*turn+.021*sin(t*1.21),leanX*.62,'YXZ')
  for(const {i,arm,fore,reach} of sides){
   const throwing=i===1
   arm.rotation.set(-.17-(.49+.19*sprint)*reach-.09*weight+(throwing?1.81:-.28)*cast,
     .085*turn+.09*lateral*weight,
     i*(.135+.061*weight+.067*wetness+.017*breath)-.49*leanX+.19*roll+i*.12*cast)
   fore.rotation.set(.36+.34*weight+.38*sprint-.16*reach+.04*breath+(throwing?.42:.12)*cast,0,0)
  }
  chest.rotation.x+=jump.bend-.13*tuck-.23*jump.compression
  chest.rotation.z+=jump.sway
  head.rotation.z-=.64*jump.sway
  head.rotation.x-=.49*jump.bend
  for(const {i,arm,fore} of sides){
   arm.rotation.z+=i*(.56*tuck+.35*jump.compression+abs(jump.sway))-.82*jump.sway
   arm.rotation.x+=tuck*(.23-.36*i)-1.32*jump.bend+.36*jump.compression*(1+i*jump.lead*.65)
   fore.rotation.x+=tuck*.33
  }
  chest.rotation.x-=.35*prep
  for(const {arm,fore} of sides){
   arm.rotation.x-=.78*prep
   fore.rotation.x+=.24*prep
  }
  if(brace>0){
   const pitch=dir<0?-1.47:1.19
   chest.rotation.x=mix(chest.rotation.x,pitch,brace)
   chest.rotation.y*=1-brace
   chest.rotation.z*=1-brace
   head.rotation.x=mix(head.rotation.x,-dir*.6,brace)
   // Brace in front or behind. Solve the arm angle against floor height
   // with a small elbow bend and spread the other arm for balance.
   for(const {arm,fore,i} of sides){
    const lead=i===jump.lead
    const reach=lead?min(1,brace*1.21):clamp((brace-.36)/.49,0,1)
    const shoulder=body.position.y-h+chest.position.y+(.455*cos(chest.rotation.z)+i*.243*sin(chest.rotation.z))*cos(chest.rotation.x)
    const elbow=.32
    const length=hypot(.31+.418*cos(elbow),.418*sin(elbow))
    const angle=-dir*acos(clamp((shoulder-.006)/length,0,1))
    const target=angle-chest.rotation.x-atan2(.418*sin(elbow),.31+.418*cos(elbow))
    arm.rotation.x=mix(arm.rotation.x,target,reach)
    arm.rotation.y*=1-reach
    arm.rotation.z=mix(arm.rotation.z+i*.92*brace,0,reach)
    fore.rotation.x=mix(fore.rotation.x,elbow,reach)
   }
  }
  if(jump.flip){
   const residual=jump.angle-jump.flip*2*PI
   const settle=jump.speed<0?smooth(clamp(1-jump.remaining()/.155,0,1)):0
   const transfer=residual*settle
   const spin=jump.angle-transfer,fold=jump.fold*(1-settle)
   const clear=smooth(clamp(jump.spinTime/.13,0,1))*(1-settle)
   const spot=smooth(jump.spot)*clear
   const set=clear*(1-jump.spot)*(1-fold)
   const bank=clamp(jump.side*.13-jump.turnLoad*.14,-.29,.29)*clear
   // Rotate the entire rig about the pelvis, keeping the camera upright.
   body.rotation.set(spin,hips,bank,'YXZ')
   const pivot=.962
   body.position.x+=pivot*(ch*sin(bank)-sh*sin(spin)*cos(bank))
   body.position.y+=pivot*(1-cos(spin)*cos(bank))
   body.position.z-=pivot*(sh*sin(bank)+ch*sin(spin)*cos(bank))
   chest.rotation.x=mix(chest.rotation.x,-.72,fold)+jump.flip*.14*set+transfer
   chest.rotation.y*=1-.8*fold
   head.rotation.x=mix(head.rotation.x,-.38,fold)-.49*transfer-jump.flip*.32*spot
   for(const {i,thigh,shin,boot,arm,fore} of sides){
    const bias=i*(.08+.11*jump.side)
    thigh.rotation.x=mix(thigh.rotation.x,2.02+bias,fold)
    shin.rotation.x=mix(shin.rotation.x,-2.32+bias,fold)
    boot.rotation.x=mix(boot.rotation.x,.16,fold)
    arm.rotation.x=mix(arm.rotation.x,.46,fold)-1.32*transfer+.63*spot+set*(jump.flip>0?2.45:1.22)
    arm.rotation.z=mix(arm.rotation.z,i*.22,fold)+i*(.64*spot+.32*set)
    fore.rotation.x=mix(fore.rotation.x,1.13,fold)+.2*spot
   }
  }
  const airBlend=jump.air?smooth(clamp((jump.remaining()-.025)/.115,0,1)):0
  for(const {q,a,b,leg} of joints){
   // Blend from the last stride on release, then restore ankle IK before landing.
   if(reset || (leg && !airBlend)){
    a.copy(q);b.copy(q);continue
   }
   const u=ease(leg?51:39,dt)
   a.slerp(q,u)
   b.slerp(a,u)
   q.slerp(b,leg?airBlend:1)
  }
  if(jump.vault)vaultPose(jump.vault,body,chest,head,sides,p)
  if(jump.cast)castPose(jump.cast,body,chest,head,sides)
  if(jump.web)pose(jump.web,body,chest,head,sides,shadow,p,jump.lift)
  if(out&&out.height!==undefined){
   const u=smooth(clamp((out.age+dt)/(out.duration??.15),0,1))
   for(const j of exit)j.q.slerp(j.from,1-u)
   // Interpolate at the hip so the torso and limbs share one handoff.
   pelvis.set(0,.946,0).applyQuaternion(body.quaternion)
   body.position.add(pelvis)
   body.position.y=mix(h+out.height+jump.lift,body.position.y,u)
   body.quaternion.slerp(rootFrom,1-u)
   body.position.sub(pelvis.set(0,.946,0).applyQuaternion(body.quaternion))
   let raise=0
   for(const {boot} of sides){
    boot.updateWorldMatrix(true,false)
    const m=boot.matrixWorld.elements
    raise=max(raise,h+.0935*m[5]+.085*abs(m[1])+max(.2*m[9],-.1*m[9])-m[13])
   }
   body.position.y+=raise*(1-smooth(clamp((u-.75)*4,0,1)))
  }
  support(jump,p,h,dt,reset)
 }
 return {move,toss:t=>{thrown=t}}
}
