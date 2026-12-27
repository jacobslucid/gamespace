import {arabian} from './arabian.js'
import {Quaternion,Vector3} from './three.js'
// Hand keyed from the block-to-mat Webster Half. Angles in degrees.
// Frame, pitch, axial turn, chest flex & lead, gaze, plant hip/knee,
// kick hip/knee, arm sweep L/R, spread L/R, elbows L/R, airborne hip.
const frames=[
[51,0,0,-8,0,0,12,23,5,12,15,0,12,10,40,25,.94],
[55,0,0,-18,-7,6,27,36,-4,28,-20,24,24,18,18,24,.91],
[59,0,0,-42,-15,10,30,54,-19,34,18,62,55,23,12,15,.86],
[62,0,0,-71,-10,8,20,39,-55,22,64,83,70,18,12,14,.90],
[64,-16,0,-78,1,1,21,17,-82,9,83,88,58,20,19,13,.96],
[65,-38,0,-70,6,-3,32,10,-87,5,85,80,40,26,21,17,1.00],
[66,-74,3,-52,13,-6,49,25,-72,9,68,53,29,22,35,40,1.06],
[67,-111,10,-36,21,-9,61,39,-51,18,42,29,19,14,62,75,1.12],
[68,-146,28,-22,32,-6,56,52,-20,26,22,12,11,8,93,103,1.14],
[69,-175,59,-12,36,0,41,59,6,37,11,6,7,5,116,112,1.15],
[70,-199,97,-6,31,5,27,55,20,44,6,4,4,6,120,113,1.15],
[71,-224,133,-4,21,10,21,47,25,48,5,9,5,6,116,108,1.12],
[72,-251,158,-6,13,11,19,34,25,42,9,13,8,11,107,102,1.07],
[73,-279,171,-10,8,10,16,24,23,30,16,22,16,20,87,80,1.01],
[74,-306,177,-15,5,7,12,17,23,23,27,34,28,31,58,49,.96],
[75,-331,180,-19,2,5,11,14,24,21,38,44,37,43,36,30,.93],
[76,-350,180,-22,0,5,14,21,29,28,42,46,41,46,27,26,.92],
[77,-360,180,-25,-2,7,22,37,36,45,40,45,39,42,27,32,.89],
[79,-360,180,-43,-6,15,52,91,64,99,31,38,30,35,40,48,.68],
[81,-360,180,-50,-7,19,61,111,65,108,22,28,22,27,53,55,.59],
[84,-360,180,-36,-3,15,43,82,48,77,12,18,25,31,43,47,.76],
[89,-360,180,-14,2,6,21,36,13,31,0,7,15,18,27,32,.91],
[94,-360,180,-4,0,1,6,10,6,12,0,0,9,9,15,15,.94]]
const D=Math.PI/180,q=new Quaternion(),base=new Quaternion(),axis=new Vector3(0,1,0),pivot=new Vector3()
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
function sample(f,frames){
 let i=0
 while(i<frames.length-2&&frames[i+1][0]<f)i++
 const a=frames[Math.max(0,i-1)],b=frames[i],c=frames[i+1],d=frames[Math.min(i+2,frames.length-1)]
 const h=c[0]-b[0],u=(f-b[0])/h
 return b.map((x,j)=>x+(c[j]-x)*smooth(u)+h*u*(1-u)*((1-u)*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-x)/(d[0]-b[0])))
}
export function halfPose(w,body,chest,head,sides,shadow,p,lift){
 const back=w.variant===3,f=w.f,k=sample(f,back?arabian:frames),weight=smooth((f-51)/6)*(1-smooth((f-81)/13))
 const air=smooth((f-64)/4)*(1-smooth((f-73)/4))
 const miss=w.bias*Math.abs(w.bias)*smooth((f-72)/5)*(1-smooth((f-77)/9))
 const joint=(o,x,y=0,z=0)=>{
  base.copy(o.quaternion)
  o.rotation.set(x*D,y*D,z*D,'YXZ')
  o.quaternion.slerp(base,1-weight)
 }
 base.copy(body.quaternion)
 body.rotation.set(k[1]*D,w.heading,0,'YXZ')
 body.quaternion.multiply(q.setFromAxisAngle(axis,k[2]*D)).slerp(base,1-weight)
 pivot.set(0,.946,0).applyQuaternion(body.quaternion)
 body.position.x+=(p.x-body.position.x-pivot.x)*weight
 body.position.z+=(p.z-body.position.z-pivot.z)*weight
 joint(chest,k[3]+miss*16,k[4],-5*air+7*miss)
 joint(head,k[5],k[4]*.48)
 for(const s of sides){
  const j=s.i===1?0:1,h=k[6+j*2],bend=k[7+j*2]
  joint(s.thigh,h,0,s.i*(5+6*air+4*Math.abs(miss)))
  joint(s.shin,-bend)
  const flat=Math.max(-38,Math.min(38,bend-h+(back?k[1]-(f>=72?360:0):-k[1]-(f>=72?360:0))))
  const point=smooth((f-(back?63:j?56:62))/3)*(1-smooth((f-73)/3))
  joint(s.boot,flat*(1-point)-22*point)
  joint(s.arm,k[10+j],s.i*(back?13:44)*air,s.i*(k[12+j]+22*Math.abs(miss)))
  joint(s.fore,k[14+j])
 }
 let support=0
 for(const {boot} of sides){
  boot.updateWorldMatrix(true,false)
  const m=boot.matrixWorld.elements
  support=Math.max(support,body.position.y+pivot.y-m[13]+.0935*m[5]+.086*Math.abs(m[1])+Math.max(.2*m[9],-.1*m[9]))
 }
 const flight=smooth((f-63)/2)*(1-smooth((f-76)/1))
 const height=support+(k[16]-support)*flight
 body.position.y+=(p.y+lift+Math.max(height,support-lift)-pivot.y-body.position.y)*weight
 shadow.scale.setScalar(1-.26*Math.min(1,lift))
}
