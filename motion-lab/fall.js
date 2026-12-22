import {Vector3 as V, Quaternion as Q, Matrix4} from './three.js'
import {blocks,top} from './course.js'
import {rail} from './castaway.js'
const solids=[...blocks,{...rail,d:.055}]
const {abs,min,max}=Math
const ease=t=>(t=max(0,min(1,t)),t*t*(3-2*t))
export function mishap(p,c,hit,drop){
 if(c.cast||c.vault||c.run)return
 if(hit)return 'Impact'
 if(!c.landed||!p.y||c.web?.variant===2)return
 const b=blocks.find(b=>b.h===p.y&&abs(p.x-b.x)<=b.w&&abs(p.z-b.z)<=b.d)
 if(!b)return
 const edge=min(b.w-abs(p.x-b.x),b.d-abs(p.z-b.z))
 const miss=max(abs(c.error),abs(c.web?.bias||0)**2*.56)
 if(miss>.5||edge<.13&&miss>.26||edge<.055&&drop>4.3)return 'Missed landing'
}
// A particle chain for each limb, anchored to a braced torso. All distances
// are in world metres. Drive the existing clothing and skeleton directly.
export function fall(rig,p,c,vx,vy,vz){
 const {body,chest,head,sides,shadow}=rig
 const particles=[],links=[],arms=[],nodes=[body,chest,head]
 const d=new V(),q=new Q(),rot=new Q(),basis=new Matrix4()
 const right=new V(),up=new V(),back=new V(),center=new V(),mid=new V()
 const step=1/120
 body.updateMatrixWorld(true)
 const hip=chest.getWorldPosition(new V())
 function point(node,y,r,m=1){
  const a=node.localToWorld(new V(0,y,0))
  const k=a.y-hip.y
  const vel=new V(vx*(.74+k),min(2,vy)*.61,vz*(.74+k))
  vel.x+=.55*k*Math.cos(c.heading)
  vel.z-=.55*k*Math.sin(c.heading)
  a.prev=a.clone().addScaledVector(vel,-step);a.r=r;a.mass=m
  particles.push(a);return a
 }
 function link(a,b,len=a.distanceTo(b),limit=false){links.push({a,b,len,limit})}
 const pelvis=point(chest,0,.175,.48),neck=point(chest,.455,.19,.52),skull=point(head,.116,.19,.85)
 const core=[pelvis,neck,skull]
 for(const s of sides){
  const h=point(s.thigh,0,.114,.65),a=point(s.arm,0,.115,.72)
  core.push(h,a)
  const knee=point(s.shin,0,.11),foot=point(s.boot,0,.122)
  const elbow=point(s.fore,0,.094),hand=point(s.fore,-.36,.075)
  link(h,knee);link(knee,foot);link(h,foot,.26,true)
  link(a,elbow);link(elbow,hand);link(a,hand,.19,true)
  link(hand,skull,.235,true);link(knee,neck,.34,true)
  nodes.push(s.thigh,s.shin,s.boot,s.arm,s.fore)
  arms.push({s,h,a,knee,foot,elbow,hand})
 }
 for(let i=0;i<core.length;i++)for(let j=0;j<i;j++)link(core[i],core[j])
 for(const key of ['knee','foot','elbow','hand'])link(arms[0][key],arms[1][key],.19,true)
 const initial=nodes.map(n=>n.quaternion.clone())
 const near=solids.filter(b=>abs(b.x-p.x)<b.w+8&&abs(b.z-p.z)<b.d+8)
 function collide(a){
  if(a.y<a.r){a.y=a.r;a.rest=true}
  for(const b of near){
   const dy=b.h+a.r-a.y
   if(dy<=0)continue
   const x=a.x-b.x,z=a.z-b.z,dx=b.w+a.r-abs(x),dz=b.d+a.r-abs(z)
   if(dx<=0||dz<=0)continue
   if(dy<=min(dx,dz)){a.y=b.h+a.r;a.rest=true}
   else if(dx<dz)a.x=b.x+(x<0?-1:1)*(b.w+a.r)
   else a.z=b.z+(z<0?-1:1)*(b.d+a.r)
  }
 }
 function solve(){
  for(const a of particles){
   d.subVectors(a,a.prev).multiplyScalar(.995).clampLength(0,.085)
   if(a.rest){d.x*=.80;d.z*=.80;d.y=max(0,d.y)}
   a.rest=false;a.prev.copy(a);a.add(d);a.y-=12*step*step
  }
  for(let pass=0;pass<7;pass++){
   for(const {a,b,len,limit} of links){
    d.subVectors(b,a)
    const l=d.length()
    if(l<1e-7||limit&&l>=len)continue
    d.multiplyScalar((l-len)/(l*(a.mass+b.mass)))
    a.addScaledVector(d,a.mass);b.addScaledVector(d,-b.mass)
   }
   for(const a of particles)collide(a)
  }
 }
 function clearHead(){
  head.localToWorld(d.set(0,.116,0))
  body.position.y+=max(0,top(d.x,d.z)+.178-d.y)
 }
 // Transport each limb's previous twist along the new bone direction.
 // Rebuilding from straight down flips the axis near full inversion.
 const down=new V(0,-1,0),axis=new V()
 const frames=new Map(nodes.map(n=>[n,n.quaternion.clone()]))
 function aim(node,a,b,parent){
  d.subVectors(b,a).normalize().applyQuaternion(q.copy(parent).invert())
  const frame=frames.get(node)
  axis.copy(down).applyQuaternion(frame)
  frame.premultiply(q.setFromUnitVectors(axis,d)).normalize()
  node.quaternion.copy(frame)
  return rot.multiplyQuaternions(parent,node.quaternion)
 }
 function pose(){
  right.subVectors(arms[1].a,arms[0].a).normalize()
  up.subVectors(neck,pelvis).normalize()
  back.crossVectors(right,up).normalize();right.crossVectors(up,back)
  body.quaternion.setFromRotationMatrix(basis.makeBasis(right,up,back))
  body.position.copy(pelvis).addScaledVector(up,-.95)
  chest.quaternion.identity();head.quaternion.identity()
  for(const {s,h,a,knee,foot,elbow,hand} of arms){
   aim(s.shin,knee,foot,aim(s.thigh,h,knee,body.quaternion))
   aim(s.fore,elbow,hand,aim(s.arm,a,elbow,body.quaternion))
   s.boot.rotation.set(-.22,0,0)
  }
 }
 function safe(){
  // Recover on a wide top or on clear ground alongside the obstacle.
  const x=pelvis.x,z=pelvis.z
  for(let i=0;i<=15;i++)for(let j=0;j<16;j++){
   const a=x+.1*i*Math.cos(j*Math.PI/8),b=z+.1*i*Math.sin(j*Math.PI/8)
   const h=top(a,b)
   if(h>pelvis.y+.08||solids.some(o=>abs(o.x-a)<o.w+.37&&abs(o.z-b)<o.d+.37&&
     (o.h>h||o.h===h&&(o.bar||abs(o.x-a)>o.w-.31||abs(o.z-b)>o.d-.31))))continue
   return new V(a,h,b)
  }
  return p.clone()
 }
 let risePose, time=0,rem=0,start=0,from,origin,dest
 const heading=c.heading
 return function(dt,t){
  time+=dt
  if(!from){
   rem+=dt
   while(rem>=step){solve();rem-=step}
   pose()
   if(time<.105){
    const blend=1-ease(time/.105)
    nodes.forEach((n,i)=>n.quaternion.slerp(initial[i],blend))
    body.position.copy(pelvis).sub(d.copy(chest.position).applyQuaternion(body.quaternion))
   }
   clearHead()
   p.set(pelvis.x,top(pelvis.x,pelvis.z),pelvis.z)
   shadow.position.set(p.x,p.y+.006,p.z);shadow.scale.setScalar(1.4)
   if(time<.89||time<1.75&&pelvis.distanceTo(pelvis.prev)>.009)return false
   start=time;dest=safe();origin=p.clone()
   from=nodes.map(n=>n.quaternion.clone());center.copy(pelvis)
   c.reset(heading)
  }
  const age=time-start,u=ease(age/.58)
  p.lerpVectors(origin,dest,u)
  c.prep=1-ease((age-.38)/.39)
  rig.move(dest,heading,-.04,t,dt,false,dest.y,c)
  // Draw the knees in before extending upright.
  const fold=Math.sin(Math.PI*u)
  for(const s of sides){
   s.thigh.rotateX(.54*fold)
   s.shin.rotateX(-1.08*fold)
   s.boot.rotateX(.54*fold)
  }
  mid.copy(chest.position).applyQuaternion(body.quaternion).add(body.position)
  mid.lerp(center,1-u);mid.y-=.22*Math.sin(Math.PI*u)
  // Choose the get-up arc once. The live crouch can otherwise cross
  // 180 degrees from the fallen pose and reverse the interpolation.
  if(!risePose)risePose=nodes.map(n=>n.quaternion.clone())
  nodes.forEach((n,i)=>{
   q.copy(n.quaternion)
   n.quaternion.slerpQuaternions(from[i],risePose[i],u).slerp(q,ease((u-.48)/.52))
  })
  body.position.copy(mid).sub(d.copy(chest.position).applyQuaternion(body.quaternion))
  clearHead()
  shadow.position.set(p.x,p.y+.006,p.z)
  return age>=.77
 }
}
