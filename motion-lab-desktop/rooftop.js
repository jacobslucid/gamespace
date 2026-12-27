import * as T from './three.js'
let seed=907
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
function windows(type){
 const c=document.createElement('canvas');c.width=256;c.height=1024
 const g=c.getContext('2d')
 g.fillStyle=['#334655','#625866','#464751','#374c62'][type];g.fillRect(0,0,256,1024)
 for(let j=0;j<32;j++)for(let i=0;i<9;i++){
  const warm=rand()<.125
  g.fillStyle=warm?['#ffcc8a','#f9a568','#ffebbf'][Math.floor(rand()*3)]:['#243342','#3c4a59','#495464','#2d3d53'][Math.floor(rand()*4)]
  g.fillRect(i*28+4,j*32+3,22,21)
  g.fillStyle='#0a111f77';g.fillRect(i*28+4,j*32+3,22,rand()*10)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
export function rooftop(scene,renderer,player){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.fog=new T.FogExp2(0xffc299,.013)
 scene.add(new T.HemisphereLight(0xc5dcff,0xffc4aa,1.78))
 const sun=new T.DirectionalLight(0xffc68e,3.1)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:85})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.017;sun.shadow.bias=-.00022
 scene.add(sun,sun.target)
 const fill=new T.DirectionalLight(0xb2d9ff,.95);fill.position.set(-5,7,6);scene.add(fill)
 scene.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return
  if(o.material.isMeshStandardMaterial){
   o.castShadow=o.geometry.type!=='PlaneGeometry';o.receiveShadow=true
   if(o.material.map)o.material.map.anisotropy=8
  }
 })
 player.body.traverse(o=>{if(o.isMesh)o.castShadow=true})
 const data=new Uint8Array(256*256)
 for(let i=0;i<data.length;i++)data[i]=rand()*256
 const noise=new T.DataTexture(data,256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true
 const sky=new T.Mesh(new T.SphereGeometry(150,48,26),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{grain:{value:noise}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform sampler2D grain;
 void main(){
 vec3 d=normalize(ray);float h=max(.0,d.y);
 vec3 col=mix(vec3(1.,.57,.34),vec3(.28,.40,.62),smoothstep(.0,.32,h));
 col=mix(col,vec3(.036,.102,.212),smoothstep(.22,.78,h));
 vec2 p=d.xz/(h+.035)*vec2(.027,.064);
 float n=.53*texture2D(grain,p).r+.27*texture2D(grain,p*2.1).r+.14*texture2D(grain,p*4.3).r+.06*texture2D(grain,p*8.7).r;
 col=mix(col,mix(vec3(1.,.59,.43),vec3(.4,.44,.56),smoothstep(.12,.52,h)),smoothstep(.47,.74,n)*smoothstep(.02,.14,h)*.8);
 float r=length(d-normalize(vec3(.48,.185,-1.)));
 col+=vec3(1.,.57,.23)*(.65*exp(-r*4.)+1.4*exp(-r*24.));
 col=mix(col,vec3(1.,.95,.78),1.-smoothstep(.022,.024,r));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`}))
 sky.renderOrder=-5;scene.add(sky)
 const cube=new T.BoxGeometry(),sets=new Map()
 function box(mat,x,y,z,w,h,d,angle=0){
  if(!sets.has(mat))sets.set(mat,[])
  const m=new T.Matrix4().makeRotationZ(angle)
  m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);sets.get(mat).push(m)
 }
 const dark=new T.MeshStandardMaterial({color:0x28313d,roughness:.56,metalness:.32})
 const pale=new T.MeshStandardMaterial({color:0x878987,roughness:.82})
 const gold=new T.MeshStandardMaterial({color:0xfc6325})
 const lit=new T.MeshBasicMaterial({color:0xffdfae})
 const red=new T.MeshBasicMaterial({color:0xff4726})
 const towers=[0,1,2,3].map(i=>new T.MeshBasicMaterial({map:windows(i)}))
 for(let ring=0;ring<3;ring++)for(let i=0;i<54;i++){
  const a=(i+ring*.44)*Math.PI/27,r=49+ring*25+rand()*9
  const x=r*Math.cos(a),z=r*Math.sin(a)-13
  const w=3+rand()*5,h=rand()**2*(17+ring*14)+1
  if(Math.abs(x/(13-z)-.48)<.09&&z<0)continue
  box(towers[i%4],x,h-24,z,w,48,w*.88)
  box(dark,x,h+.17,z,w+.14,.36,w*.88+.14)
  box(pale,x,h+.88,z,w*.64,1.5,w*.65)
  if(rand()<.36){
   box(dark,x,h+3,z,.11,5,.11);box(red,x,h+5.55,z,.23,.18,.23)
  }
 }
 // Perimeter railings and floodlight towers, leaving the runouts open.
 for(const side of [-1,1]){
  const x=side*13
  box(pale,x,.18,-13,.32,.36,52)
  for(let j=0;j<=26;j++)box(dark,x,.76,13-j*2,.065,1.02,.065)
  for(const y of [.57,.89,1.27])box(dark,x,y,-13,.066,.055,52)
  for(const z of [7,-9,-24,-36]){
   box(dark,x,3.65,z,.15,7.3,.15)
   box(gold,x,.9,z,.22,1.8,.22)
   box(dark,x,7.2,z,.36,1,2.25)
   for(let j=-2;j<=2;j++)for(const v of [7,7.4])box(lit,x-side*.2,v,z+j*.43,.06,.31,.35)
   box(red,x,7.78,z,.15,.14,.15)
  }
  // Painted service strips and drainage slots.
  for(let j=0;j<26;j++){
   box(pale,side*7.9,.006,11-j*2,.48,.012,1.98)
   for(let k=0;k<13;k++)box(dark,side*7.9,.015,11.9-j*2-k*.15,.36,.01,.056)
   box(gold,side*7.28,.008,11-j*2,.055,.01,1.7)
  }
  for(let j=0;j<7;j++){
   const z=9-j*7,x=side*(16+rand()*3)
   box(pale,x,1.1,z,3.6,2.2,4.9)
   box(dark,x,2.23,z,3.7,.11,5)
   for(let k=0;k<12;k++)box(dark,x-side*1.81,.38+k*.13,z,.05,.065,4.1)
  }
 }
 // Two lattice construction cranes on the skyline.
 for(const [x,z,h] of [[-20,-46,12],[29,-38,17]]){
  for(const s of [-1,1])box(gold,x+s*.46,h/2,z,.12,h,.19)
  for(let i=0;i<h;i++)box(gold,x,i+.5,z,.09,1.39,.13,i%2?.74:-.74)
  for(const y of [h,h+.85])box(gold,x+4,y,z,20,.115,.32)
  for(let j=0;j<20;j++)box(gold,x-5.5+j,h+.42,z,.08,1.32,.12,j%2?.86:-.86)
  box(dark,x-4.6,h+.4,z,2.4,1.55,1.5)
  box(dark,x+11,h-2.5,z,.05,5,.05);box(red,x+14,h+.94,z,.19,.19,.18)
 }
 for(const [mat,items] of sets){
  const mesh=new T.InstancedMesh(cube,mat,items.length)
  items.forEach((m,i)=>mesh.setMatrixAt(i,m))
  mesh.castShadow=mat===dark||mat===pale||mat===gold;mesh.receiveShadow=mesh.castShadow
  scene.add(mesh)
 }
 let lastX=Infinity,lastZ=Infinity
 return function(camera,pos){
  sky.position.copy(camera.position)
  if(Math.abs(pos.x-lastX)>2||Math.abs(pos.z-lastZ)>2){
   lastX=Math.round(pos.x);lastZ=Math.round(pos.z)
   sun.target.position.set(lastX,0,lastZ-3)
   sun.position.set(lastX+16,17,lastZ-36)
  }
 }
}
