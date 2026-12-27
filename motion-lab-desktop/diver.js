import {bindCloth} from './outfit.js'
import {hoodie,sleeve,sweats} from './kit.js'
import {indexed} from './mesh.js'
import {locomotion} from './motion.js'
import * as T from './three.js'
import {RoundedBoxGeometry} from './round.js'

export function diver(S){
const body=new T.Group(),studio=new T.Group();S.add(body,studio)
const white=0xe9e5d6,black=0x15222b,dark=0x32444a,orange=0xe46420,brass=0xffac58,light=0xadffff
const suit=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.035})
const glass=new T.MeshStandardMaterial({color:0x153742,roughness:.16,metalness:.34})
const dyes=[]
function joint(parent,x,y,z){
 const ranges=[]
 let part=new T.Group();part.position.set(x,y,z);parent.add(part)
 const positions=[],colors=[],normals=[]
 function add(g,c,x,y,z,angle=0){
  g.rotateX(angle);g.translate(x,y,z)
  if(g.index)g=g.toNonIndexed()
  const col=new T.Color(c)
  ranges.push([positions.length/3,positions.length/3+g.attributes.position.count,c])
  positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array)
  const shade=g.attributes.shade?.array
  for(let i=0;i<g.attributes.position.count;i++){
   const v=shade?shade[i]:1
   colors.push(col.r*v,col.g*v,col.b*v)
  }
 }
 part.addShape=add
 part.box=(c,x,y,z,w,h,d,r=.012,a=0)=>add(new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z,a)
 part.ov=(c,x,y,z,w,h,d)=>add(new T.SphereGeometry(1,24,14).scale(w,h,d),c,x,y,z)
 part.tube=(c,x,y,z,r,b,h)=>add(new T.CylinderGeometry(r,b,h,24),c,x,y,z)
 part.end=(slot)=>{
  const g=indexed(positions,normals,colors)
  if(slot!==undefined)dyes.push(bindCloth(g,slot,ranges))
  const o=new T.Mesh(g,suit);o.receiveShadow=true;part.add(o)
 }
 return part
}
const chest=joint(body,0,.95,0)
hoodie(chest);chest.end(0)
const head=joint(chest,0,.586,0)
head.ov(white,0,.116,0,.166,.175,.169)
head.ov(black,0,.104,-.057,.169,.139,.147)
let visor=new T.Mesh(new T.SphereGeometry(1,36,24),glass)
visor.scale.set(.163,.118,.148);visor.position.set(0,.103,-.068);head.add(visor)
head.box(dark,0,.103,.157,.164,.051,.028)
head.box(orange,0,.103,.174,.093,.016,.008)
for(let i of [-1,1]){
 head.ov(black,i*.158,.099,0,.028,.078,.074)
 head.ov(orange,i*.18,.099,0,.017,.057,.051)
 head.ov(white,i*.19,.099,0,.01,.038,.034)
}
head.end()
const sides=[]
for(let i of [-1,1]){
 const arm=joint(chest,.243*i,.455,0),fore=joint(arm,0,-.31,0)
 sleeve(arm,fore,i)
 fore.box(dark,0,-.323,0,.098,.134,.11,.031)
 fore.ov(black,-i*.034,-.316,-.051,.029,.054,.027)
 for(let f=0;f<4;f++)fore.box(black,0,-.39,.036-f*.024,.075,.055,.022,.01)
 const thigh=joint(body,.107*i,.946,0),shin=joint(thigh,0,-.426,0)
 const boot=joint(shin,0,-.426,0)
 sweats(thigh,shin,boot,i)
 for(let p of [arm,fore,thigh,shin,boot])p.end(p===boot?2:p===arm||p===fore?0:1)
 sides.push({i,arm,fore,thigh,shin,boot})
}
const shadow=new T.Mesh(new T.PlaneGeometry(1.45,1.45),new T.ShaderMaterial({
 transparent:true,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.012,.018,.022,.53*exp(-dot(v,v)*26.));}`}))
shadow.rotation.x=-Math.PI/2;shadow.raycast=()=>{};studio.add(shadow)
return {body,chest,head,sides,shadow,studio,paint:colors=>dyes.forEach(d=>d(colors)),...locomotion({body,chest,head,sides,shadow,impact:()=>{}})}
}
