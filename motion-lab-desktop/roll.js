import {Quaternion,Vector3} from './three.js'
// Parkour Theory 9af2b162. Visual keys, with the slow-motion section
// retimed to the game's ballistic flight. All joint angles are local degrees.
// f, pitch, twist, chest, lead, neck, L thigh/knee, R thigh/knee,
// L/R arm, L/R flare, L/R elbow, flight hip, bank, lateral flex.
const keys=[
[51,0,0,-9,0,3,14,18,6,20,19,-8,12,20,42,40,.94,0,0],
[55,0,0,-14,-9,4,46,47,-8,18,62,26,31,55,78,65,.94,0,-4],
[59,0,0,-35,-14,8,31,39,-13,36,85,67,19,50,44,83,.91,0,-5],
[62,-5,0,-59,-8,5,26,36,-42,32,88,72,21,43,21,65,.91,0,-4],
[65,-36,0,-68,12,-6,30,9,-81,16,75,59,19,36,22,39,.99,0,0],
[66,-79,12,-53,26,-8,54,31,-58,19,54,32,17,24,51,78,1.05,3,2],
[67,-128,42,-34,38,-6,56,54,-25,32,26,11,13,12,81,107,1.12,7,3],
[68,-166,89,-14,41,0,37,52,6,43,12,7,9,7,100,108,1.15,11,4],
[69,-192,145,-4,34,6,21,38,19,37,21,4,17,9,76,109,1.13,14,5],
[70,-216,203,-4,31,6,13,23,21,30,29,9,21,11,60,94,1.12,15,3],
[71,-240,256,-10,27,2,29,33,37,47,13,19,15,8,81,90,1.09,12,2],
[72,-276,307,-20,19,-4,59,71,79,88,14,16,8,9,104,99,1.05,8,1],
[73,-319,341,-23,10,-4,72,97,100,114,24,22,11,10,91,93,1.03,5,0],
[74,-362,356,-24,4,0,63,104,95,120,47,42,16,13,54,62,1.01,1,-3],
[75,-400,360,-29,-2,0,52,101,79,114,81,72,17,18,22,35,1.0,-3,-6],
[76,-433,360,-34,-8,-9,44,91,65,105,106,99,14,21,12,22,.98,-7,-11],
[77,-453,360,-38,-17,-21,39,82,56,96,119,98,15,20,19,43,.94,-11,-17],
[79,-477,360,-39,-28,-38,37,72,47,85,104,102,22,16,60,111,.77,-17,-27],
[81,-495,360,-41,-34,-51,36,60,43,72,79,91,25,12,90,132,0,-23,-38],
[83,-515,360,-44,-36,-54,35,42,47,56,61,27,27,10,99,117,0,-26,-48],
[85,-551,360,-48,-26,-48,52,66,71,76,31,26,26,13,105,95,0,-29,-40],
[87,-588,360,-44,-15,-29,65,101,84,84,0,31,38,19,63,69,0,-26,-27],
[89,-626,360,-39,-7,-13,62,124,91,81,-14,39,40,24,29,43,0,-21,-21],
[91,-663,360,-34,0,4,54,132,90,74,19,56,28,31,15,30,0,-15,-18],
[93,-698,360,-44,4,14,40,132,82,81,44,59,20,38,10,32,0,-8,-16],
[95,-718,360,-50,7,18,27,114,70,86,60,37,18,35,15,43,0,-2,-10],
[98,-720,360,-36,5,15,21,75,50,72,46,7,22,23,33,54,0,0,-4],
[102,-720,360,-14,0,7,22,35,18,27,23,-12,14,16,41,39,0,0,0],
[106,-720,360,-5,0,2,7,13,6,15,6,-4,10,12,23,21,0,0,0]]
const D=Math.PI/180,base=new Quaternion(),q=new Quaternion(),y=new Vector3(0,1,0),x=new Vector3(1,0,0),pivot=new Vector3()
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
function sample(f){
 let i=0
 while(i<keys.length-2&&keys[i+1][0]<f)i++
 const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(keys.length-1,i+2)]
 const h=c[0]-b[0],u=(f-b[0])/h
 return b.map((v,j)=>v+(c[j]-v)*ease(u)+h*u*(1-u)*((1-u)*(c[j]-a[j])/(c[0]-a[0])-u*(d[j]-v)/(d[0]-b[0])))
}
// Project the indexed suit along the floor normal. Contact can transfer
// between gloves, shoulder armor, pack and feet without a hard pivot swap.
function floor(body){
 body.updateMatrixWorld(true)
 let low=Infinity
 body.traverse(o=>{
  if(!o.isMesh)return
  const m=o.matrixWorld.elements,a=o.geometry.attributes.position.array
  const u=m[1],v=m[5],w=m[9],h=m[13]
  for(let i=0;i<a.length;i+=3)low=Math.min(low,h+u*a[i]+v*a[i+1]+w*a[i+2])
 })
 return low
}
export function rollPose(w,body,chest,head,sides,shadow,p,lift){
 const f=w.f,k=sample(f),blend=ease((f-51)/6)*(1-ease((f-96)/10))
 const close=ease((f-65)/3)*(1-ease((f-73)/3))
 const load=w.bias*ease((f-73)/4)*(1-ease((f-94)/6))
 function joint(o,a,b=0,c=0){
  base.copy(o.quaternion)
  o.rotation.set(a*D,b*D,c*D,'YXZ')
  o.quaternion.slerp(base,1-blend)
 }
 base.copy(body.quaternion)
 body.rotation.set(0,w.heading,k[17]*D,'YXZ')
 body.quaternion.multiply(q.setFromAxisAngle(x,k[1]*D)).multiply(q.setFromAxisAngle(y,k[2]*D)).slerp(base,1-blend)
 pivot.set(0,.946,0).applyQuaternion(body.quaternion)
 body.position.x+=(p.x-pivot.x-body.position.x)*blend
 body.position.z+=(p.z-pivot.z-body.position.z)*blend
 const curl=ease((f-77)/4)*(1-ease((f-85)/4))
 joint(chest,k[3]-4*load-20*curl,k[4],k[18]-14*curl)
 const tuck=ease((f-77)/3)*(1-ease((f-85)/3))
 joint(head,k[5]-15*tuck,k[4]*.56+60*tuck,k[18]*.9)
 for(const s of sides){
  const j=s.i===1?0:1,h=k[6+j*2],b=k[7+j*2]
  joint(s.thigh,h,s.i*8*ease((b-85)/20),s.i*(6+7*close+12*ease((f-80)/6)*(1-ease((f-94)/6))))
  joint(s.shin,-b)
  const point=ease((f-(j?57:62))/3)*(1-ease((f-86)/6))
  const flat=Math.max(-38,Math.min(38,b-h-k[1]-(f>80?720:0)))
  joint(s.boot,flat*(1-point)-22*point)
  joint(s.arm,k[10+j],s.i*42*close,s.i*(k[12+j]+load*4))
  joint(s.fore,k[14+j])
 }
 const low=floor(body),support=body.position.y+pivot.y-low
 const air=ease((f-63)/2)*(1-ease((f-77)/2))
 const hip=Math.max(support,lift+support+(k[16]-support)*air)
 body.position.y+=(p.y+hip-pivot.y-body.position.y)*blend
 shadow.scale.setScalar(1-.26*Math.min(1,lift))
}
