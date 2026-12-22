// Input stays live for the next move. In flight only a small lateral
// adjustment is available, relative to the original launch direction.
export function flight(c,x,z,stickX,stickZ,dt){
 if(!c.arc){
  const speed=Math.hypot(x,z)
  const nx=speed>.05?-z/speed:Math.cos(c.heading)
  const nz=speed>.05?x/speed:-Math.sin(c.heading)
  c.arc={x,z,nx,nz,trim:0,vx:x,vz:z,trick:!!(c.flip||c.web)}
 }
 const a=c.arc
 const side=Math.max(-1,Math.min(1,stickX*a.nx+stickZ*a.nz))
 const limit=a.trick?.21:.52
 a.trim+=(side*limit-a.trim)*(1-Math.exp(-6*dt))
 a.vx=a.x+a.nx*a.trim
 a.vz=a.z+a.nz*a.trim
 return a
}

// Turn into a new stride. Slow down for a hard reversal until the
// planted leg has rotated underneath the body.
export function face(c,dt){
 const delta=c.target-c.heading
 const error=Math.atan2(Math.sin(delta),Math.cos(delta))
 const limit=c.air?2.1:c.planted?6.2:7.4
 const target=Math.max(-limit,Math.min(limit,error*12))
 const accel=dt*58
 c.yawSpeed+=Math.max(-accel,Math.min(accel,target-c.yawSpeed))
 const step=c.yawSpeed*dt
 if(step*error>=0&&Math.abs(step)>=Math.abs(error)){
  c.heading+=error;c.yawSpeed=0
 }else c.heading+=step
}
