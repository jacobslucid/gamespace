import {rollPose} from './roll.js'
import {halfPose} from './half.js'
import {Quaternion,Vector3} from './three.js'
// IMG_1931, 30 fps. Hand digitized sagittal segment bearings in degrees.
// Frame, torso, plant thigh/shank, kicking thigh/shank, near arm relative
// to torso, elbow flexion, far arm, elbow, head, airborne hip height (m).
// Angles stay unwrapped through inversion. Hidden joints are interpolated.
const keys=[
 [51,-19,26,-6,0,-29,-47,16,-35,17,-12,0],
 [54,-39,32,5,-6,-29,-58,8,-48,8,-9,0],
 [56,-48,35,1,-8,-34,-1,7,-10,10,-6,0],
 [58,-61,36,-12,-16,-39,53,16,42,14,-7,0],
 [60,-87,29,-15,-44,-33,92,42,88,46,-3,0],
 [62,-103,21,-17,-77,-84,98,28,116,22,-6,0],
 [64,-112,1,-8,-106,-148,77,6,109,11,-14,1.02],
 [65,-118,-7,-15,-120,-177,60,7,102,14,-17,1.035],
 [66,-131,-17,-36,-130,-200,38,16,94,12,-20,1.19],
 [67,-147,-30,-60,-128,-212,43,17,85,15,-21,1.30],
 [68,-162,-46,-86,-122,-209,58,24,69,17,-21,1.37],
 [69,-180,-56,-122,-110,-207,68,32,68,22,-22,1.40],
 [70,-201,-73,-145,-103,-211,65,35,69,14,-24,1.40],
 [71,-225,-98,-170,-126,-231,52,44,66,12,-23,1.36],
 [72,-250,-129,-194,-167,-265,34,58,54,18,-21,1.28],
 [73,-274,-147,-220,-216,-293,21,46,40,22,-20,1.19],
 [74,-289,-166,-246,-264,-308,18,27,33,20,-18,1.08],
 [75,-297,-191,-267,-306,-338,22,15,24,19,-16,1.00],
 [76,-304,-212,-294,-329,-357,27,9,12,16,-17,.91],
 [77,-310,-228,-320,-334,-361,22,10,5,13,-17,.885],
 [79,-319,-253,-355,-321,-360,13,12,-2,11,-14,0],
 [81,-325,-292,-377,-316,-377,7,14,-1,17,-13,0],
 [83,-327,-315,-402,-318,-379,12,23,0,23,-13,0],
 [85,-332,-322,-421,-326,-374,17,38,12,42,-12,0],
 [89,-343,-338,-431,-337,-369,12,67,18,48,-9,0],
 [94,-355,-351,-394,-345,-362,1,39,-9,22,-6,0]
]
const D=Math.PI/180
const mix=(a,b,t)=>a+(b-a)*t
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function sample(f){
 let i=0
 while(i<keys.length-2&&keys[i+1][0]<f)i++
 const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(keys.length-1,i+2)]
 const h=c[0]-b[0],t=(f-b[0])/h
 return b.map((v,j)=>v+(c[j]-v)*ease(t)+h*t*(1-t)*((1-t)*(c[j]-a[j])/(c[0]-a[0])-t*(d[j]-v)/(d[0]-b[0])))
}
export function begin(c,power,p,variant=0){
 if(c.air||c.web)return
 const bias=(power-.6)/(power<.6?.6:.4)
 c.web={variant,course:!!variant||p.y>0||Math.abs(p.x)>.85,f:51,bias,power,heading:c.heading,flight:.40+.052*bias}
}
export function advance(c,dt,p){
 const w=c.web
 if(!w)return 0
 const old=w.f,roll=w.variant===2
 // Keep animation timing independent of the route's horizontal reach.
 const entry=w.entry??51
 const start=w.setTime??w.setup??(w.variant===3?.235:14/30)
 w.time=(w.time||0)+dt*(!roll&&old>=81?4.5:!roll&&old>=77&&c.unstable<.13?1.65:roll&&old>=97?2:1)
 // The Arabian arm sweep occupies the last five reference frames.
 // Share the compression with touchdown and spend more time extending.
 const u=Math.min(1,w.time/start)
 const load=w.variant===3&&w.entry?1-(1-u)*(1-.52*u):u
 w.f=Math.min(roll?106:94,w.time<start?entry+load*(65-entry):w.time<start+w.flight?65+(w.time-start)*12/w.flight:77+(w.time-start-w.flight)*(roll?30+3*w.bias:30))
 if(old<65&&w.f>=65&&Math.abs(p.x)>.4)w.course=true
 if(w.course){
  if(old<65&&w.f>=65){
   c.web=null;c.jump(p.y);c.web=w
   c.speed=4.05+1.6*w.power
   w.f=65
  }else if(old>=65&&old<77){
   if(c.air)w.f=Math.min(76.999,old+(77-old)*dt/Math.max(dt,c.remaining()))
   else {w.f=77;w.time=start+w.flight}
  }
 }
 if(old<77&&w.f>=77){
  if(w.variant===1||w.variant===3){
   w.landing=w.heading+Math.PI
   c.target=c.heading=w.landing
  }
  c.error=roll?0:-.56*w.bias*Math.abs(w.bias)
  c.recovery=0;c.catchYaw=c.heading;c.unstable=Math.abs(c.error)*1.65
  c.swayV+=c.error*2;c.bendV+=c.error*3
 }
 if(w.f>=(roll?106:94))c.web=null
 if(w.variant===3)return 0
 return ease((w.f-51)/5)*(1-ease((w.f-(roll?92:76))/9))
}
// Apply a longitudinal twist about the pelvis as the Webster pitches forward.
// Lead with the shoulders, pull the arms in, and open before contact.
const axis=new Vector3(),pivot=new Vector3(),spin=new Quaternion()
export function pose(w,body,chest,head,sides,shadow,p,lift){
 if(w.variant===2)return rollPose(w,body,chest,head,sides,shadow,p,lift)
 if(w.variant===1||w.variant===3)return halfPose(w,body,chest,head,sides,shadow,p,lift)
 const f=w.f,k=sample(f),blend=ease((f-51)/5)*(1-ease((f-81)/13))
 const flight=Math.max(0,Math.min(1,(f-65)/12))
 const err=-.56*w.bias*Math.abs(w.bias)*ease((f-68)/9)*(1-ease((f-77)/9))
 const pitch=k[1]*D+err
 // Rotate torso and limbs about the hip instead of spinning the scene root.
 // Blend upright around the nearest full revolution on exit.
 const torso=pitch+(f>80?2*Math.PI:0)
 const turn=(o,x,y=0,z=0)=>{
  const q=o.quaternion.clone()
  o.rotation.set(x,y,z,'YXZ')
  o.quaternion.slerp(q,1-blend)
 }
 const twist=w.variant||0
 const wrap=twist?ease((f-65)/3)*(1-ease((f-73)/4)):0
 turn(body,0,f>=77?(w.landing??w.heading):w.heading)
 turn(chest,torso,0,.06*Math.sin(Math.PI*flight))
 turn(head,k[10]*D,.32*wrap)
 if(twist&&f>65&&f<77){
  const progress=ease((flight-.055)/.89)
  const angle=twist*Math.PI*progress
  const tilt=mix(pitch,-2*Math.PI,ease((flight-.56)/.36))
  axis.set(0,Math.cos(tilt),Math.sin(tilt))
  spin.setFromAxisAngle(axis,angle)
  body.quaternion.multiply(spin)
  pivot.set(0,.946,0).applyQuaternion(body.quaternion)
  body.position.x-=pivot.x;body.position.z-=pivot.z
 }
 chest.rotateY(.24*wrap)
 let support=0
 for(const s of sides){
  const near=s.i===1,j=near?2:4,a=near?6:8
  const thigh=k[j]*D,shin=Math.min(thigh,k[j+1]*D)
  const toe=near?-.79*ease((f-62)/4)*(1-ease((f-66)/5))-.55*ease((f-81)/3):-.68*ease((f-57)/5)*(1-ease((f-62)/6))-.5*ease((f-71)/4)*(1-ease((f-75)/3))
  const free=near?ease((f-64)/3)*(1-ease((f-75)/6)):ease((f-59)/4)*(1-ease((f-73)/4))
  const ankle=Math.max(-.8,Math.min(.68,toe-shin-(f>=70?2*Math.PI:0)))
  const footAngle=shin+ankle*(1-free)-.28*free
  const boot=footAngle
  const roll=s.i*(.12+.14*Math.sin(Math.PI*flight))
  turn(s.arm,mix(k[a]*D,.38+s.i*.22,wrap),s.i*.52*wrap,roll*(1-.74*wrap))
  turn(s.fore,mix(k[a+1]*D,1.65,wrap))
  turn(s.thigh,thigh,0,s.i*.045)
  turn(s.shin,shin-thigh)
  turn(s.boot,footAngle-shin)
  support=Math.max(support,.426*(Math.cos(thigh)+Math.cos(shin))+.094*Math.cos(boot)+Math.max(-.2*Math.sin(boot),.1*Math.sin(boot)))
 }
 const loft=f<65||f>77?0:Math.max(k[11],1.035-.15*flight+.41*4*flight*(1-flight))+.135*w.bias*4*flight*(1-flight)
 const hip=Math.max(support,loft)-(w.course ? .41*4*flight*(1-flight):0)
 body.position.y+=(p.y+lift+hip-.946-body.position.y)*blend
 if(twist&&f>65&&f<77)body.position.y+=.946-pivot.y
 // During transitions check the blended sole, including the toe on push-off.
 let clearance=0
 for(const {boot} of sides){
  boot.updateWorldMatrix(true,false)
  const m=boot.matrixWorld.elements
  clearance=Math.max(clearance,p.y-m[13]+.0935*m[5]+.085*Math.abs(m[1])+Math.max(.2*m[9],-.1*m[9]))
 }
 body.position.y+=clearance*ease(blend*4)
 shadow.scale.setScalar(1-.29*Math.max(0,hip-.94))
}
