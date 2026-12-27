import {Vector3,Quaternion} from './three.js'
import {rail} from './castaway.js'
import {blocks} from './course.js'
const {min,max,abs,hypot,atan2,sqrt}=Math
const clamp=t=>max(0,min(1,t)),ease=t=>clamp(t)**2*(3-2*clamp(t)),mix=(a,b,t)=>a+(b-a)*t
// Commit only within one stride, on the player's current line.
export function vault(c,p,s,dx,dz,speed,fast){
 const b=s.b,bar=b===rail||!!b.bar,rise=b.h-p.y
 if(c.web&&c.web.f<(c.web.variant===2?97:82)||c.outgoing||rise<.18||rise>1.22||s.lo>.78+.065*speed)return
 const x=p.x+dx*s.lo,z=p.z+dz*s.lo
 const across=bar||abs(z-b.z)>b.d-.002
 if(abs(across?dz:dx)<.84)return
 const room=across?b.w-abs(x-b.x):b.d-abs(z-b.z)
 if(room<.30)return
 const beyond=bar?2*b.d+(fast?1.12:.89):min(.93,(s.hi-s.lo)*.6)
 if(!bar&&beyond<.62)return
 const endX=x+dx*beyond,endZ=z+dz*beyond
 if(bar&&blocks.some(o=>abs(endX-o.x)<o.w+.24&&abs(endZ-o.z)<o.d+.24))return
 if(!bar&&(abs(endX-b.x)>b.w-.18||abs(endZ-b.z)>b.d-.18))return
 // Plant the hand towards the center of the obstacle.
 const side=((b.x-x)*(-dz)+(b.z-z)*dx)>=0?1:-1
 const offset=bar?0:.16
 if(c.cast){c.outgoing={age:0,fresh:true,cast:c.cast};c.cast=null}
 if(c.web){c.outgoing={age:0,fresh:true,web:c.web};c.web=null;c.flow=null}
 c.vault={t:0,time:0,duration:(fast?.71:.92)+.08*(rise-.6),heading:atan2(-dx,-dz),
  fast,side,b,bar,x:p.x,z:p.z,y:p.y,endX,endZ,endY:bar?0:b.h,
  foot:new Vector3(x+dx*offset+dz*side*.39,b.h+.094,z+dz*offset-dx*side*.39),
  anchor:new Vector3(x+dx*offset-dz*side*.29,b.h+.032,z+dz*offset+dx*side*.29)}
 return fast?'Speed Vault':'Safety Vault'
}
export function advanceVault(c,p,dt){
 const v=c.vault,t=v.t=clamp((v.time+=dt)/v.duration)
 const u=mix(t,ease(t),.25)
 p.x=mix(v.x,v.endX,u);p.z=mix(v.z,v.endZ,u)
 p.y=mix(v.y,v.endY,ease(t/.62))
 if(t>=1){c.justVaulted=true;c.vault=null;c.recovery=0;c.error=0;c.unstable=0}
}
const down=new Vector3(0,-1,0),goal=new Vector3(),pole=new Vector3(),joint=new Vector3(),q=new Quaternion(),old=new Quaternion()
export function plant(arm,fore,anchor,w,leg=false){
 arm.parent.updateWorldMatrix(true,false)
 goal.copy(anchor);arm.parent.worldToLocal(goal);goal.sub(arm.position)
 const a=leg?.426:.31,b=leg?.426:.417,d=max(.115,min(a+b-.001,goal.length()))
 goal.normalize()
 pole.set(arm.position.x*(leg?3:2),0,leg?-1:1).addScaledVector(goal,-pole.dot(goal)).normalize()
 const len=(a*a-b*b+d*d)/(2*d)
 joint.copy(goal).multiplyScalar(len).addScaledVector(pole,sqrt(max(0,a*a-len*len)))
 const target=goal.multiplyScalar(d).sub(joint).normalize()
 q.setFromUnitVectors(down,joint.normalize())
 arm.quaternion.slerp(q,w)
 target.applyQuaternion(q.invert())
 fore.quaternion.slerp(q.setFromUnitVectors(down,target),w)
}
// Parkour Theory demonstration references. Hand-keyed contact and stride,
// adapted to the rig and retimed to the obstacle height.
// Safety Vault https://parkourtheory.com/move?id=ad33721e-b8dc-4a0b-a10e-594309512e6b
// Speed Vault https://parkourtheory.com/move?id=a742ab76-655d-4a7f-a95f-1b6e0fc56bf6
const foot=new Vector3(),bootQ=new Quaternion()
export function vaultPose(v,body,chest,head,sides,p){
 const {t,fast,side,b,bar}=v
 const weight=ease(t/.22)*(1-ease((t-.77)/.23))
 const cross=ease((t-.06)/.35)*(1-ease((t-.54)/.32))
 const grip=ease((t-.025)/.175)*(1-ease((t-.55)/.19))
 const high=b.h+(fast?.54:.50)
 const top=bar?high:b.h+.95
 const hip=mix(mix(v.y+.946,high,ease(t/.43)),top,ease((t-.48)/.39))
 const y=bar?mix(hip,.946,ease((t-.54)/.43)):hip
 body.position.y=mix(body.position.y,y-.946,weight)
 function set(o,x,y=0,z=0){
  old.copy(o.quaternion);o.rotation.set(x,y,z,'YXZ');o.quaternion.slerp(old,1-weight)
 }
 set(body,0,v.heading)
 set(chest,-.20-(fast?.78:.55)*cross,-side*.18*cross,-side*(fast?1.12:.91)*cross)
 set(head,.14+.54*cross,-side*.19*cross,side*.35*cross)
 for(const s of sides){
  const near=s.i===side
  // Opposite leg rises first. The same-side foot passes between
  // the supports on Safety and leads the running exit on Speed.
  const swing=ease((t-(near?.075:.04))/(near?.28:.29))*(1-ease((t-(near?.60:.64))/.25))
  set(s.thigh,.31+.97*swing,0,s.i*.10)
  set(s.shin,-.55-.71*swing)
  set(s.boot,.23)
  set(s.arm,near?1.24:.46-.84*cross,0,s.i*(near?.18:.25+1.08*cross))
  set(s.fore,near?.31:.54-.35*cross)
  if(near&&grip){
   const hand=foot.copy(v.anchor)
   const reach=.48*(1-ease((t-.14)/.17))
   hand.x+=Math.sin(v.heading)*reach;hand.z+=Math.cos(v.heading)*reach
   hand.y+=.27*(1-ease((t-.15)/.17))+.39*ease((t-.43)/.22)
   plant(s.arm,s.fore,hand,grip)
  }
  if(swing){
   const through=ease((t-.30)/.30)
   if(fast){
    // The raised leg trails as the lead leg extends past the edge.
    foot.set(-side*(near?.24:.55),.946+(near?-.28:.09),near?.24-.97*through:.31+.30*through)
   }else{
    foot.set(-side*(near?.058:.43),.946-(near?.16:.22),near?.26-.87*through:.23)
   }
   body.updateWorldMatrix(true,false)
   if(bar&&!near)foot.z-=.34*ease((t-.55)/.16)
   body.localToWorld(foot)
   if(!fast&&!near){
    const lock=ease((t-.23)/.15)*(1-ease((t-.55)/.16))
    foot.lerp(v.foot,lock)
   }
   plant(s.thigh,s.shin,foot,swing,true)
   bootQ.copy(s.thigh.quaternion).multiply(s.shin.quaternion).invert()
   s.boot.quaternion.slerp(bootQ,swing)
  }
 }
}
