import {Vector3} from './three.js'

// Bound abrupt changes after the pose layers have been combined. Slow
// motion passes through unmodified. The response scales with elapsed time.
export function continuity({body,chest,head,sides}){
 const joints=[body,chest,head,...sides.flatMap(s=>[s.arm,s.fore,s.thigh,s.shin,s.boot])]
 const previous=joints.map(n=>n.quaternion.clone())
 const hip=new Vector3(),pivot=new Vector3()
 let ready=false,y=0,rate=0
 return function(dt,reset,falling){
  if(reset){ready=false;return}
  hip.copy(chest.position).applyQuaternion(body.quaternion).add(body.position)
  if(ready){
   for(let i=0;i<joints.length;i++){
    const q=joints[i].quaternion,last=previous[i]
    const limit=dt*(falling?20:i===0?31:i===1?29:25)
    if(Math.abs(q.dot(last))>=Math.cos(limit*.22))continue
    const angle=last.angleTo(q)
    const amount=limit*(.44+.56*Math.tanh((angle/limit-.44)/.56))
    q.slerp(last,1-amount/angle)
   }
   // Smooth abrupt height changes around the hip, never the map coordinates.
   const dy=hip.y-y
   const speed=dy/dt
   const abrupt=Math.abs(speed-rate)
   if(abrupt>3.5&&!falling){
    hip.y-=Math.sign(speed-rate)*Math.min(.042,(abrupt-3.5)*dt*.32)
   }
   rate=(hip.y-y)/dt
   body.position.copy(hip).sub(pivot.copy(chest.position).applyQuaternion(body.quaternion))
  }else rate=0
  y=hip.y;ready=true
  for(let i=0;i<joints.length;i++)previous[i].copy(joints[i].quaternion)
 }
}
