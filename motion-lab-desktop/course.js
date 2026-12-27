import * as T from './three.js'
import {RoundedBoxGeometry} from './round.js'
const routes=[[-4,'01   PLATFORMS',0x008d90],[0,'02   CASTAWAY',0xff5921],[4,'03   STREET',0xf7bf33]]
export const blocks=[
 ...[.4,.6,.8,1,1.2,1,.8,.6].map((h,i)=>[-4,-4.5-i*3.28,h,1.32,1.06]),
 ...[.8,1,.6,1,.8].map((h,i)=>[0,-9-i*4.2,h,.97,.105,'hurdle']),
 [4,-4,.8,1.32,.14,'wall'],[4,-8.1,.6,1.25,1.08],
 [4,-12.5,1,1.04,.18,'wall'],[4,-16.3,.4,.94,.68],
 [4,-20.6,.8,1.36,1.12],[4,-25,1,1.2,.13,'wall']
].map(([x,z,h,w,d,type='deck'])=>({x,z,h,w,d,type,bar:type!=='deck'}))
const abs=Math.abs
let seed=78
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
function texture(width,height,paint){
 const c=document.createElement('canvas');c.width=width;c.height=height
 paint(c.getContext('2d'),width,height)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function aggregate(floor){
 return texture(512,512,(c,w,h)=>{
  const data=c.createImageData(w,h)
  for(let i=0;i<data.data.length;i+=4){
   const v=(floor?161:193)+30*(rnd()-.5)-(rnd()<.02?rnd()*65:0)
   data.data.set([v+2,v+1,v-3,255],i)
  }
  c.putImageData(data,0,0)
  for(let i=0;i<500;i++){
   c.fillStyle=rnd()<.5?'#2c292606':'#fffefa0a'
   c.beginPath();c.arc(rnd()*512,rnd()*512,2+rnd()*28,0,7);c.fill()
  }
  c.fillStyle='#38373765';c.fillRect(0,0,2,512);c.fillRect(0,0,512,2)
  c.fillStyle='#ffffff66';c.fillRect(2,2,1,510);c.fillRect(2,2,510,1)
  if(!floor){
   for(let i=0;i<700;i++){c.fillStyle='#413b3009';c.fillRect(rnd()*512,rnd()*512,1+rnd()*3,rnd()*147)}
   for(const x of [54,256,458])for(const y of [104,408]){
    for(const [dy,col] of [[2,'#e0dcd3'],[0,'#696862']]){
     c.fillStyle=col;c.beginPath();c.arc(x,y+dy,5,0,7);c.fill()
    }
   }
  }
 })
}
export function build(scene){
 const slab=aggregate(true);slab.wrapS=slab.wrapT=T.RepeatWrapping;slab.repeat.set(100,100)
 const floor=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({map:slab,roughness:.5,roughnessMap:slab,bumpMap:slab,bumpScale:.012}))
 floor.rotation.x=-Math.PI/2;scene.add(floor)
 const concrete=new T.MeshStandardMaterial({map:aggregate(false),roughness:.94})
 concrete.bumpMap=concrete.map;concrete.bumpScale=.016
 const steel=new T.MeshStandardMaterial({roughness:.47,metalness:.19})
 const batches=new Map(),plates=[]
 function part(x,y,z,w,h,d,color){
  if(!batches.has(color))batches.set(color,[])
  batches.get(color).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
 }
 const ink=0x282e31,edge=0x515758,white=0xeee9d7
 const contact=texture(128,128,c=>{
  for(let i=0;i<18;i++){c.fillStyle='#14100d0b';c.fillRect(i,i,128-2*i,128-2*i)}
 })
 const shade=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false})
 function flat(x,y,z,w,d,mat){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),mat)
  mesh.receiveShadow=mat.isMeshStandardMaterial===true;mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);scene.add(mesh)
 }
 for(const [x,name,color] of routes){
  const accent='#'+new T.Color(color).getHexString()
  const road=texture(512,4096,(c,w,h)=>{
   c.fillStyle=accent;c.fillRect(0,0,w,12);c.fillRect(0,h-72,w,72)
   c.fillStyle='#202728';c.font='900 44px Arial';c.textAlign='center';c.fillText(name,256,h-21)
   for(const i of [18,494]){
    c.fillStyle='#fff7e5';c.fillRect(i-2,0,4,h-72)
    for(let j=0;j<32;j++){c.fillStyle=j%4?whiteCSS:accent;c.fillRect(i<200?24:456,j*128,32,8)}
   }
   for(let j=0;j<8;j++){
    c.fillStyle=accent;c.beginPath()
    for(const [u,v] of [[0,-28],[55,6],[55,23],[0,-10],[-55,23],[-55,6]])c.lineTo(256+u,202+j*512+v)
    c.fill()
   }
   c.globalCompositeOperation='destination-out'
   for(let i=0;i<19000;i++)c.fillRect(rnd()*w,rnd()*h,1+rnd()*3,rnd()*5)
  })
  flat(x,.006,-13.25,3.9,31.2,new T.MeshStandardMaterial({map:road,roughness:.68,transparent:true,depthWrite:false}))
  for(const b of blocks.filter(o=>o.x===x)){
   const {z,h,w,d,type}=b
   flat(x,.009,z,w*2+.54,d*2+.58,shade)
   if(type==='hurdle'){
    for(const s of [-1,1]){
     part(x+s*.84,h/2,z,.102,h-.04,.116,ink)
     part(x+s*.84,.023,z,.24,.046,.48,edge)
     part(x+s*.84,h-.16,z,.11,.1,.126,color)
    }
    part(x,h-.06,z,w*2,.12,d*2,ink)
    for(const s of [-1,1])for(let j=0;j<3;j++)part(x+s*(.43+j*.185),h-.06,z,.093,.124,d*2+.006,j===1?white:color)
   }else{
    const body=new T.Mesh(new RoundedBoxGeometry(2*w,h-.065,2*d,1,.018),concrete)
    body.position.set(x,h/2+.019,z);scene.add(body)
    part(x,.028,z,2*w-.06,.056,2*d-.04,ink)
    for(const s of [-1,1]){
     part(x,h-.02,z+s*(d-.035),2*w,.04,.07,edge)
     part(x+s*(w-.19),h-.035,z,.15,.076,2*d+.008,color)
     for(const t of [-1,1])part(x+s*(w-.19),h-.14,z+t*d,.15,.145,.008,color)
    }
   }
   for(const side of [-1,1])plates.push({x,y:h-(type==='hurdle'?.06:.16),z:z+side*(d+.006),side,h,accent})
  }
 }
 // Atlas all height tags so every lane shares one draw.
 const pos=[],uv=[]
 const tags=texture(384,64*blocks.length,c=>{
  plates.forEach(({x,y,z,side,h,accent},i)=>{
   const row=i>>1
   if(!(i%2)){
    c.save();c.translate(0,row*64)
    c.fillStyle='#22282a';c.fillRect(0,0,384,64)
    c.fillStyle='#f6f1e4';c.font='bold 44px monospace';c.fillText(h.toFixed(2)+' M',16,48)
    c.fillStyle=accent;c.transform(1,0,-.45,1,0,0)
    for(let j=0;j<5;j++)c.fillRect(225+j*35,0,18,64)
    c.restore()
   }
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    pos.push(x+(u-.5)*side*.6,y+(v-.5)*.1,z)
    uv.push(u,1-(row+.97-.94*v)/blocks.length)
   }
  })
 })
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:tags})))
 const unit=new T.BoxGeometry()
 for(const [color,list] of batches){
  const mat=steel.clone();mat.color.setHex(color)
  const batch=new T.InstancedMesh(unit,mat,list.length)
  list.forEach((m,i)=>batch.setMatrixAt(i,m));scene.add(batch)
 }
}
const whiteCSS='#fff7e5'
export function top(x,z){
 for(const b of blocks)if(abs(x-b.x)<=b.w&&abs(z-b.z)<=b.d)return b.h
 return 0
}
export function resolve(c,p,ox,oz,dt){
 const y=c.air?c.y:p.y
 const clearance=y+(c.air?Math.max(0,c.speed*dt-6*dt*dt):0)
 for(const b of blocks){
  if(clearance+.0001>=b.h)continue
  const w=b.w+.22,d=b.d+.22
  // Let a departing runner cross the clearance margin without a position snap.
  if(((abs(ox-b.x)>=b.w&&abs(p.x-b.x)>=abs(ox-b.x))||(abs(oz-b.z)>=b.d&&abs(p.z-b.z)>=abs(oz-b.z))))continue
  if(abs(p.x-b.x)>=w||abs(p.z-b.z)>=d)continue
  if(abs(ox-b.x)>=w-.0001)p.x=b.x+Math.sign(ox-b.x)*w
  else if(abs(oz-b.z)>=d-.0001)p.z=b.z+Math.sign(oz-b.z)*d
  else if(w-abs(p.x-b.x)<d-abs(p.z-b.z))p.x=b.x+Math.sign(p.x-b.x)*w
  else p.z=b.z+Math.sign(p.z-b.z)*d
 }
 let h=top(p.x,p.z)
 if(c.web&&c.web.f<65&&h<p.y){p.x=ox;p.z=oz;h=p.y}
 if(!c.air&&h<p.y){
  c.air=true;c.speed=c.age=c.flip=c.angle=c.fold=c.error=c.momentum=0
  c.y=p.y;c.takeX=c.lastX;c.takeZ=c.lastZ
  c.recovery=1;c.brace=c.unstable=0
 }
 p.y=h
 if(c.air)c.lift=Math.max(0,c.y-h)
}
export function ballFloor(b,dt){
 const p=b.position,v=b.vel
 for(const a of blocks){
  if(abs(p.x-a.x)>a.w+.127||abs(p.z-a.z)>a.d+.127)continue
  if(p.y-.127>=a.h||p.y-.127-v.y*dt>=a.h-.001)return a.h
  if(abs(p.x-a.x)-a.w>abs(p.z-a.z)-a.d){
   p.x=a.x+Math.sign(p.x-a.x)*(a.w+.128);v.x*=-.64
  }else{p.z=a.z+Math.sign(p.z-a.z)*(a.d+.128);v.z*=-.64}
 }
 return 0
}
