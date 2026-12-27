import {blocks} from './course.js'
import * as T from './three.js'
const D=Math.PI/180,H=.99
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,u)=>a+(b-a)*u
// Side-view landmarks from IMG_1939 at 30 Hz. Setup condensed before support.
// frame, hip setback, hip height, absolute torso/thigh/shank, elbow target
// (upper arm relative to torso, flexion), neck, ankle
const keys=[
 [25,.78,.92,-12,12,-12,42,18,-8,12],
 [32,.65,.84,-24,31,-26,80,15,-10,26],
 [39,.47,.80,-33,30,-34,65,35,-8,34],
 [45,.31,.95,-34,4,-15,26,54,-5,2],
 [51,.22,1.16,-40,-5,-10,15,58,-3,-32],
 [54,.21,1.19,-43,-1,-43,16,54,-5,-32],
 [57,.22,1.20,-43,-7,-104,14,48,-6,-23],
 [60,.27,1.20,-40,-40,-160,15,42,-4,-21],
 [63,.32,1.22,-38,-72,-140,17,36,-4,-23],
 [66,.45,1.40,-72,-54,-59,45,22,11,-23],
 [68,.52,1.50,-78,-17,-48,66,15,13,-32],
 [69,.57,1.52,-76,12,-60,78,13,7,-32],
 [70,.62,1.49,-67,38,-58,85,11,5,-27],
 [71,.68,1.45,-54,65,-53,85,8,5,-21],
 [72,.74,1.40,-34,95,-36,69,9,3,-5],
 [73,.79,1.36,-13,116,-13,55,27,2,8],
 [74,.82,1.34,9,135,4,45,51,2,12],
 [75,.84,1.34,27,155,26,43,70,6,12],
 [76,.86,1.36,49,179,49,41,78,5,14],
 [77,.87,1.40,76,207,79,42,85,4,12],
 [78,.88,1.44,104,250,111,45,91,3,8],
 [79,.9,1.46,132,276,137,48,89,3,5],
 [80,.93,1.46,159,297,175,45,88,2,2],
 [81,.97,1.42,188,324,215,44,86,0,-5],
 [82,1.02,1.34,215,342,244,48,81,-4,-10],
 [83,1.07,1.22,233,354,275,56,69,-6,-17],
 [84,1.10,1.06,249,367,322,69,47,-8,-19],
 [85,1.12,.91,270,375,340,84,18,-9,-4],
 [87,1.15,.73,302,406,318,38,19,-16,42],
 [89,1.16,.74,316,399,322,8,24,-17,38],
 [93,1.14,.83,329,389,330,-3,18,-16,30],
 [99,1.12,.92,351,373,347,-8,20,-9,13],
 [104,1.12,.93,357,368,352,-7,19,-6,8]
]
// Low ledge reference, 30 fps. Reference frames 13–73 map to 25–85.
// The kneel, heel kick and horizontal sweep precede the hand release at 70.
const low=[
 [25,.78,.92,-16,14,-13,30,20,-9,13],
 [29,.79,.73,-28,44,-38,18,13,-6,38],
 [33,.81,.52,-38,73,-54,50,16,-5,48],
 [36,.77,.46,-44,65,-77,76,12,1,31],
 [39,.69,.49,-47,39,-99,68,16,3,-5],
 [42,.60,.52,-42,12,-105,58,25,-4,-17],
 [46,.49,.53,-44,-3,-105,38,36,-7,-20],
 [51,.41,.52,-51,-9,-104,16,59,-9,-25],
 [56,.395,.51,-57,-13,-104,9,68,-12,-24],
 [57,.39,.51,-58,-14,-108,9,67,-12,-22],
 [59,.39,.51,-57,-16,-130,10,62,-10,-21],
 [60,.39,.52,-54,-22,-147,11,57,-9,-19],
 [62,.405,.535,-49,-43,-170,15,52,-6,-17],
 [63,.415,.55,-47,-64,-171,20,44,-5,-15],
 [64,.43,.58,-51,-77,-151,31,37,-1,-18],
 [65,.46,.63,-61,-83,-116,42,31,4,-22],
 [66,.49,.72,-70,-80,-85,53,22,7,-26],
 [67,.52,.83,-79,-61,-72,63,15,5,-31],
 [68,.56,.935,-88,-31,-65,75,10,1,-32],
 [69,.61,1.035,-94,-1,-66,91,9,-4,-27],
 [70,.65,1.065,-83,35,-56,97,10,-7,-24],
 [71,.71,1.09,-65,67,-45,87,8,-6,-19],
 [72,.78,1.10,-41,96,-31,72,10,-2,-5],
 [73,.835,1.09,-18,119,-10,60,21,1,5],
 [74,.87,1.055,5,139,8,56,24,5,11],
 [75,.895,1.03,28,157,27,55,28,7,11],
 [76,.915,1.04,52,181,48,51,45,8,14],
 [77,.93,1.085,78,214,78,47,67,6,12],
 [78,.94,1.13,104,248,109,45,82,3,7],
 [79,.96,1.165,133,278,141,43,91,-1,4],
 [80,.98,1.175,162,306,172,40,94,-4,1],
 [81,1.01,1.15,189,334,203,37,91,-6,-5],
 [82,1.05,1.07,214,362,232,34,86,-8,-10],
 [83,1.10,.94,235,387,258,32,79,-9,-14],
 [84,1.15,.755,253,409,286,29,68,-11,-17],
 [85,1.20,.52,272,431,298,24,68,-15,-4],
 [86,1.225,.39,286,441,299,19,86,-17,14],
 [87,1.25,.32,299,448,298,24,107,-22,32],
 [89,1.27,.34,308,446,301,43,123,-19,39],
 [91,1.28,.40,312,440,306,69,117,-14,41],
 [94,1.265,.53,319,431,313,112,82,-9,39],
 [96,1.23,.66,327,416,321,125,56,-6,36],
 [99,1.2,.81,344,394,332,88,37,-6,28],
 [102,1.18,.90,353,379,342,29,21,-7,18],
 [104,1.18,.93,358,368,352,-6,20,-7,8]
]
function sample(f,keysForPose){
 const keys=keysForPose
 let i=0
 while(i<keys.length-2&&keys[i+1][0]<f)i++
 const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(keys.length-1,i+2)]
 const h=c[0]-b[0],u=clamp((f-b[0])/h)
 return b.map((v,j)=>mix(v,c[j],smooth(u))+h*u*(1-u)*((1-u)*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-v)/(d[0]-b[0])))
}
export const RAIL_Z=-4.8
export function support(scene){
 const wall=new T.Group()
 scene.add(wall)
 wall.position.z=RAIL_Z
 function beam(x,y,w,h,depth,color){
  const m=new T.MeshStandardMaterial({color,roughness:.58})
  const b=new T.Mesh(new T.BoxGeometry(w,h,depth),m)
  b.position.set(x,y,0);wall.add(b)
 }
 beam(0,H-.04,1.94,.08,.15,0x36464d)
 for(const i of [-1,1]){
  beam(i*.84,.455,.10,.91,.11,0x5e6c70)
  beam(i*.84,.024,.22,.048,.48,0x35444a)
  beam(i*.84,.89,.104,.06,.114,0xff692e)
  beam(i*.243,H-.039,.115,.082,.154,0xe76b34)
 }
 return wall
}
// Rounded ends let the player slide past the posts from either side.
export function collide(p,r=.45,side=1){
 const dx=p.x-Math.max(-.97,Math.min(.97,p.x)),dz=p.z-RAIL_Z
 const d=Math.hypot(dx,dz)
 if(d>=r)return false
 if(d<1e-6)p.z=RAIL_Z+side*r
 else {p.x+=dx*(r/d-1);p.z+=dz*(r/d-1)}
 return true
}
// Distance to the footprint chooses the object. Hand and landing clearance
// choose a usable edge on that object, even when starting on its top.
export const rail={x:0,z:RAIL_Z,w:.97,d:0,h:H}
const limit=(v,l,h)=>Math.max(l,Math.min(v,h))
const distance=(p,b)=>Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w),Math.max(0,Math.abs(p.z-b.z)-b.d))
export function closest(p){
 let b=rail
 for(const box of blocks)if(distance(p,box)<distance(p,b))b=box
 return b
}
function edge(p,b){
 if(b===rail)return {x:limit(p.x,-.48,.48),z:RAIL_Z,nx:0,nz:p.z>=RAIL_Z?1:-1}
 let best
 for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  // A narrow gap between boxes cannot fit the backward swing.
  if(nz&&blocks.some(q=>q!==b&&q.x===b.x&&(q.z-b.z)*nz>0&&(q.z-b.z)*nz<b.d+q.d+1.85))continue
  const x=nx?b.x+nx*(b.w-.044):limit(p.x,b.x-b.w+.39,b.x+b.w-.39)
  const z=nz?b.z+nz*(b.d-.044):limit(p.z,b.z-b.d+.39,b.z+b.d-.39)
  const inner=b.x*nx<0&&Math.abs(x)<2.4
  const ends=inner&&Math.abs(z-RAIL_Z)<.76?[RAIL_Z-.76,RAIL_Z+.76]:[z]
  for(const zz of ends){
   if(nx&&Math.abs(zz-b.z)>b.d-.38)continue
   const score=Math.hypot(x-p.x,zz-p.z)+.25*Math.hypot(x+.78*nx-p.x,zz+.78*nz-p.z)
   if(!best||score<best.score)best={x,z:zz,nx,nz,score}
  }
 }
 return best
}
export function castInPlace(c,p,b,dx,dz,power){
 if(c.cast||c.web||p.y!==0)return false
 const e=edge(p,b)
 const stand=(p.x-e.x)*e.nx+(p.z-e.z)*e.nz
 const lateral=(p.x-e.x)*e.nz-(p.z-e.z)*e.nx
 if(dx*e.nx+dz*e.nz>-.94||Math.abs(lateral)>.16||stand<.24||stand>.89)return false
 c.cast={low:b.h<=.6,heading:Math.atan2(e.nx,e.nz),bias:(power-.6)/(power<.6?.6:.4),
  time:0,f:25,x:e.x,z:e.z,b,k:keys[0],start:stand,lateral}
 return true
}
export function approach(c,p,power){
 const b=closest(p),e=edge(p,b)
 const x=e.x+.78*e.nx,z=e.z+.78*e.nz
 const route=[]
 // Clear the corner before rounding it. The inside lane passes the rail ends.
 if(b!==rail){
  if(e.nx){
   const lane=b.x+e.nx*(b.w+.24)
   if(p.y>0)route.push({x:e.x-e.nx*.15,z:e.z})
   else if((p.x-b.x)*e.nx<b.w+.22)route.push({x:lane,z:p.z})
   route.push({x:lane,z})
  }else if(p.y>0)route.push({x:e.x,z:e.z-e.nz*.15})
  else if((p.z-b.z)*e.nz<b.d+.22)route.push({x:p.x,z:b.z+e.nz*(b.d+.25)})
 }else if(Math.abs(p.x)>1.04)route.push({x:p.x,z})
 c.run={route,power,x,z,b,e,side:p.z>=RAIL_Z?1:-1}
}
export function runToSupport(c,p,dt){
 const a=c.run
 const goal=a.route[0]||a
 const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz)
 const heading=Math.atan2(a.e.nx,a.e.nz)
 a.heading=a.route.length||d>.65?Math.atan2(-dx,-dz):heading
 const step=Math.min(d,dt*Math.min(3.7,1.5+4*d))
 if(d>.0001){p.x+=dx*step/d;p.z+=dz*step/d}
 collide(p,.45,a.side)
 if(d-step<.005&&a.route.length){a.route.shift();return}
 if(!c.air&&p.y===0&&d-step<.005&&Math.cos(c.heading-heading)>.988){
  const bias=(a.power-.6)/(a.power<.6?.6:.4)
  c.cast={low:a.b.h<=.6,heading,bias,time:0,f:25,x:a.e.x,z:a.e.z,b:a.b,k:keys[0]}
  c.run=null
 }
}
export function stepCast(c,p,dt){
 const a=c.cast
 if(!a)return
 const prev=a.f,t=a.time+=dt*(prev>=91?4:prev>=85&&a.rebound?1.8:1),release=45/30,flight=.5+.055*a.bias
 a.f=t<release?25+30*t:t<release+flight?70+15*(t-release)/flight:85+30*(t-release-flight)
 if(a.f>=104){c.cast=null;return}
 const f=a.f,k=a.k=sample(f,a.low?low:keys),u=clamp((f-70)/15)
 if(a.start)k[1]+=(a.start-.78)*(1-smooth((f-25)/7))
 if(a.low){
  // Keep the knees grounded on both boxes. Raise the hips as the knees leave
  // the floor, maintaining shoulder reach up to the higher lip.
  const rise=a.b.h-.4
  k[2]+=.024*smooth((f-38)/5)*(1-smooth((f-59)/4))+rise*smooth((f-60)/7)*(1-smooth((f-70)/12))
  k[3]+=rise*65*smooth((f-28)/12)*(1-smooth((f-60)/6))
 }else{
 // Lower the support phase on short boxes, then spring up into the tuck.
 const offset=a.b.h-H
 const grip=smooth((f-25)/7)*(1-smooth((f-70)/9))
 k[2]+=offset*grip
 if(a.b!==rail){
  k[1]+=Math.max(0,.82-a.b.h)*.46*smooth((f-31)/10)*(1-smooth((f-55)/8))
  k[1]+=.095*smooth((f-35)/10)*(1-smooth((f-60)/7))
  k[1]+=.12*smooth((f-69)/4)*(1-smooth((f-76)/6))
 }
 }
 k[1]+=.15*a.bias*smooth(u)
 k[2]+=.145*a.bias*4*u*(1-u)
 k[3]+=(a.low&&a.bias<0?26-18*smooth((f-82)/3):26)*a.bias*Math.abs(a.bias)*smooth(u)*(1-smooth((f-85)/10))
 const lock=1-smooth((f-89)/(a.rebound?5:12))
 p.x=mix(p.x,a.x+k[1]*Math.sin(a.heading),lock)
 p.z=mix(p.z,a.z+k[1]*Math.cos(a.heading),lock)
 if(a.lateral&&f<32){
  const drift=a.lateral*(1-smooth((f-25)/7))
  p.x+=drift*Math.cos(a.heading);p.z-=drift*Math.sin(a.heading)
 }
 if(prev<85&&f>=85){
  c.error=.5*a.bias*Math.abs(a.bias);c.unstable=Math.abs(c.error)*1.8
  c.recovery=0;c.catchYaw=a.heading;c.swayV+=c.error*2
 }
}
export function castPose(a,body,chest,head,sides){
 const f=a.f,k=a.k,w=smooth((f-25)/7)*(1-smooth((f-90)/14))
 function turn(o,x,y=0,z=0){
  const old=o.quaternion.clone()
  o.rotation.set(x,y,z,'YXZ');o.quaternion.slerp(old,1-w)
 }
 const pitch=k[3]*D
 let thigh=k[4]*D,shin=k[5]*D,foot=shin+k[9]*D
 if(!a.low&&a.b.h<H&&f<65){
  // Shorten the stance by bending the knees while the hands support the torso.
  const bend=Math.acos(limit((k[2]-.097)/.852,0,1))
  const extra=Math.max(0,bend-(thigh-shin)/2)*smooth((f-25)/7)*(1-smooth((f-53)/7))
  thigh+=extra;shin-=extra
  shin-=Math.max(0,.6-a.b.h)*.65*smooth((f-50)/4)*(1-smooth((f-56)/5))
  foot*=1-smooth((f-25)/7)*(1-smooth((f-49)/7))
 }
 let hip=Math.max(k[2],.426*(Math.cos(thigh)+Math.cos(shin))+.094*Math.cos(foot)+Math.max(-.2*Math.sin(foot),.1*Math.sin(foot)))
 // Constrain the two shoulders to the reach of the hands on the selected edge.
 const contact=(a.low?smooth((f-28)/5):smooth((f-25)/5))*(1-smooth((f-70)/2.5))
 const reachIn=a.low?1-smooth((f-33)/9):1-smooth((f-30)/6)
 const dx=k[1]+.455*Math.sin(pitch)-.33*reachIn
 const base=a.b.h+.056-.455*Math.cos(pitch)+.16*reachIn
 const maxH=base+Math.sqrt(Math.max(.001,.702**2-dx*dx))
 hip=mix(hip,Math.min(hip,maxH),contact)
 // Ease away from the last supported arm pose after the fingers release.
 const releasePitch=(a.low?-83:-67)*D
 const releaseY=a.low?1.065-.456:1.49-H-.056
 const dy=f>70?releaseY+.455*Math.cos(releasePitch):hip-base
 const reach=f>70?(a.low?.65:.62)+.455*Math.sin(releasePitch):dx
 const elbow=Math.acos(Math.max(-1,Math.min(1,(reach*reach+dy*dy-.31**2-.395**2)/(.62*.395))))
 const upper=Math.atan2(reach,dy)-Math.atan2(.395*Math.sin(elbow),.31+.395*Math.cos(elbow))-(f>70?releasePitch:pitch)
 body.position.x=mix(body.position.x,a.x+k[1]*Math.sin(a.heading),contact)
 body.position.z=mix(body.position.z,a.z+k[1]*Math.cos(a.heading),contact)
 chest.position.y=mix(chest.position.y,.946,contact)
 body.position.y=mix(body.position.y,hip-.946,w)
 turn(body,0,a.heading)
 turn(chest,pitch)
 turn(head,k[8]*D)
 for(const s of sides){
  turn(s.thigh,thigh,0,s.i*.035)
  turn(s.shin,shin-thigh)
  turn(s.boot,foot-shin)
  turn(s.arm,mix(k[6]*D,upper,contact),0,s.i*.08*(1-contact))
  turn(s.fore,mix(k[7]*D,elbow,contact))
 }
 if(f>83||f<45){
  let correction=0
  for(const {boot} of sides){
   boot.updateWorldMatrix(true,false)
   const m=boot.matrixWorld.elements
   correction=Math.max(correction,.0935*m[5]+.085*Math.abs(m[1])+Math.max(.2*m[9],-.1*m[9])-m[13])
  }
  body.position.y+=correction*smooth(5*w)
 }
}
