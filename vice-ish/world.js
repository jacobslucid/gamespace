import * as T from './vendor/three.module.min.js';
export {T};
export const GRID=48, LIMIT=144;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const rng=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s>>>8)/16777216;};
const box=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(.5,.58,1,6), leaf=new T.ConeGeometry(.5,1,5);
const _o=new T.Object3D(),_c=new T.Color();
export const matte=(c=0xffffff)=>new T.MeshLambertMaterial({color:c});
const blockmat=matte(), bright=new T.MeshBasicMaterial({color:0xffffff});
export function mesh(parent,g,m,x,y,z,sx=1,sy=1,sz=1){const ob=new T.Mesh(g,m);ob.position.set(x,y,z);ob.scale.set(sx,sy,sz);parent.add(ob);return ob;}
export function cube(parent,m,x,y,z,a,b,c){return mesh(parent,box,m,x,y,z,a,b,c);}
export function batch(parent, geo, mat, entries, label){
 if(!entries.length)return;
 const obj=new T.InstancedMesh(geo,mat,entries.length);obj.name=label;
 for(let i=0;i<entries.length;i++){const [x,y,z,a,b,c,color,ry=0,rz=0,rx=0]=entries[i];_o.position.set(x,y,z);_o.scale.set(a,b,c);_o.rotation.set(rx,ry,rz);_o.updateMatrix();obj.setMatrixAt(i,_o.matrix);obj.setColorAt(i,_c.set(color));}
 obj.instanceMatrix.needsUpdate=true;
 if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
 obj.computeBoundingSphere();parent.add(obj);return obj;
}
export function label(parent,top,bottom,pos,colors=['#17172b','#ff9bc4'],sx=7.1,sy=2.15){
 const cvs=document.createElement('canvas');cvs.width=384;cvs.height=112;
 const ct=cvs.getContext('2d');ct.fillStyle=colors[0];ct.fillRect(0,0,384,112);ct.fillStyle=colors[1];ct.fillRect(0,0,384,5);ct.fillRect(0,107,384,5);ct.font='900 45px system-ui';ct.textAlign='center';ct.fillText(top,192,52,350);ct.fillStyle='#fff5eb';ct.font='600 23px system-ui';ct.fillText(bottom,192,87,350);
 const tex=new T.CanvasTexture(cvs);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
 const ob=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));ob.position.set(...pos);parent.add(ob);return ob;
}
const roadVerts=[];
function mapRoads(host){
 cube(host,matte(0xbca286),-2,-.34,0,291,.68,288);
 const lanes=matte(0x323848), curb=matte(0xcdaba1), lights=[];
 for(let i=-3;i<=3;i++){
  const k=i*GRID;
  cube(host,lanes,k,.024,0,12,.047,288);
  cube(host,lanes,0,.028,k,288,.047,12);
  for(let j=-140;j<143;j+=7){
    if(Math.abs(j-Math.round(j/GRID)*GRID)<8)continue;
    if(i!==3 && i!==-3)lights.push([k,.057,j,.10,.018,2.7,0xeab578]);
    if(i!==3 && i!==-3)lights.push([j,.062,k,2.7,.018,.10,0xeab578]);
  }
  if(i>-3&&i<3){
   for(const q of [-5.65,5.65]){
    cube(host,curb,k+q,.07,0,.32,.12,287.8);
    cube(host,curb,0,.075,k+q,287.8,.12,.32);
   }
  }
 }
 for(let xx=-2;xx<=2;xx++)for(let zz=-2;zz<=2;zz++){
  const x=xx*GRID,z=zz*GRID;
  for(let i=-4;i<=4;i+=2)for(const q of [-5.9,5.9]){
   lights.push([x+i,.092,z+q,.64,.014,.85,0xe8d5bc]);
   lights.push([x+q,.092,z+i,.85,.014,.64,0xe8d5bc]);
  }
 }
 batch(host,box,matte(),lights,'Road paint');
}
const backColors=[0xcf918e,0xb88fba,0xe4b49f,0x8696b8,0xcdbcb2,0xb4a8d9];
const windowColors=[0x6ea3b7,0x8ca7bb,0xb494a6,0x5c829a];
const signs=[
 ['JELLY RADIO','97.3 • UNSOLICITED OPINIONS','#543e6f','#fdb0cc'],
 ['GULL & GO','SNACKS / BATTERIES / APOLOGIES','#274854','#8dfaeb'],
 ['MANGO MOTOR','WE PUT THE CAR IN CART','#53394e','#ffc788'],
 ['SODA LEGAL','FULLY CARBONATED LAW','#383955','#e5b5fb'],
 ['SUNSET MOTEL','NO REFUNDS ON SUNSETS','#4d3b60','#ff9caf'],
 ['PARKING HQ','WE PUT THE FINE IN FINE','#414559','#ffde9c']
];
function makeChunk(world, tx,tz){
 const main=new T.Group(),detail=new T.Group(),rnd=rng(153699+tx*8377+tz*751);world.scene.add(main);main.add(detail);
 const x=tx*GRID,z=tz*GRID,ss=[],ww=[],lights=[],palm=[],caps=[],small=[];
 const palms=(px,pz)=>{
  const h=3.8+rnd()*2.5;
  palm.push([px,h*.48,pz,.26,h,.26,0x976b64,0,-.10]);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*.4;
   caps.push([px+Math.sin(a)*.83,h+.02,pz+Math.cos(a)*.83,.67,1.8,.35,i%2?0x547a69:0x70966d,a,0,Math.PI*.46]);
  }
 };
 const solid=(sx,sz,w,d)=>world.cell(tx,tz).push({x:sx,z:sz,w:w*.5,d:d*.5});
 ss.push([x+24,.04,z+24,36,.14,36,tx===2?0xe0b890:0xc2a4ac]);
 const waterfront=tx===2, arcade=tx===-3&&tz%2===0, park=(tx===1&&tz===0)||(tx===-1&&tz===1);
 if(park||waterfront){
  ss.push([x+24,.115,z+24,29,.074,29,park?0x8ca589:0xe5c399]);
  for(let i=0;i<5;i++){const px=x+(i%2?14:34),pz=z+10+i*6;palms(px,pz);}
  if(waterfront){
   const standZ=z+25, standX=x+22;
   const stripe=tz%2?0xe788a5:0x72bfb1;
   ss.push([x+24,.17,z+24,30,.23,24,0xe3b48f],[standX,.58,standZ,9.5,.95,5.3,0xc58b78],[standX,2.56,standZ,10.1,.19,5.8,0xffdfb1]);
   for(let i=0;i<9;i++)small.push([standX+(i-4)*1.12,2.69,standZ,1.11,.12,5.88,i%2?stripe:0xf1cb9f]);
   for(const ox of [-4.5,4.5])for(const oz of [-2.46,2.46])small.push([standX+ox,1.41,standZ+oz,.19,2.58,.19,0xb3788b]);
   solid(standX,standZ,9.5,5.3);
   for(let i=0;i<8;i++){
    small.push([x+40,.23,z+9+i*4,.18,.34,.19,0x916680]);
    if(i<7)small.push([x+40,.42,z+11+i*4,.10,.095,4.0,0xad8396]);
   }
   for(let i=0;i<3;i++){
    small.push([x+32.4,.55,z+17+i*6,2.3,.36,.63,0xa96b82],[x+32.4,.93,z+17.33+i*6,2.3,.47,.12,0xa96b82]);
   }
   label(detail,tz%2?'SALT & SUN':'PALMETTO PIER',tz%2?'MANGO ICE / FISH TALES':'BOARDWALK • OPEN LATE',[standX,3.28,standZ+3.06],['#5e3e58','#ffce9e'],8.75,2.08);
  }else{
   ss.push([x+24,.15,z+24,12,.14,12,0xd9b3a2]);
   const b=mesh(detail,cylinder,matte(0x6e91a1),x+24,.44,z+24,4.4,.63,4.4);
   mesh(detail,cylinder,matte(0x84c4bc),x+24,.78,z+24,3.83,.07,3.83);
   solid(x+24,z+24,3.5,3.5);
  }
 }else{
  const positions=[[15,14],[32,15],[15,32],[32,31]].filter((_,i)=>!arcade||i<3);
  positions.forEach(([bx,bz],i)=>{
   const w=9.0+rnd()*4.3,d=8.4+rnd()*4.1,h=5.5+rnd()*((Math.abs(tx)+Math.abs(tz)<2)?9.7:17.5),px=x+bx,pz=z+bz,co=backColors[Math.floor(rnd()*backColors.length)];
   const top=[0xe2aeaa,0xd4bad2,0xe5b993,0xc4b8ce][(i+Math.abs(tx)+Math.abs(tz))%4];
   ss.push([px+.88,.115,pz-.69,w+1.40,.024,d+1.28,0x977f9b],[px+.52,.127,pz-.36,w+.73,.025,d+.76,0x8b7394]);
   ss.push([px,h*.5+.083,pz,w,h,d,co],[px,h+.14,pz,w+.49,.29,d+.48,top]);
   if(i%2===0){ss.push([px+.93,h+.39,pz-.72,w*.48,.29,d*.51,0xb48ba6]);small.push([px+.93,h+.55,pz-.72,w*.387,.06,d*.43,0xdeb6c6]);}
   if(i===2){small.push([px+w*.47,h+.48,pz+d*.32,.10,.46,d*.32,0xad839d],[px+w*.30,h+.48,pz+d*.49,w*.34,.46,.095,0xad839d]);}
   solid(px,pz,w,d);
   if(h>13){ss.push([px-1.1,h+.73,pz+.5,3.4,1.14,2.7,0xa39cb2]);small.push([px+.98,h+1.03,pz-1.0,.14,2.0,.14,0x95829c]);}
   for(let yy=2.75;yy<h-1.3;yy+=2.35){
    const color=windowColors[Math.floor(rnd()*windowColors.length)];
    ww.push([px,yy,pz+d*.5+.025,w*.69,.61,.06,color],[px+w*.5+.029,yy,pz,.064,.61,d*.71,color]);
    if(rnd()<.72){
     const lit=[0xffd494,0xfbadca,0x8fe4de][Math.floor(rnd()*3)];
     lights.push([px+(rnd()-.5)*w*.54,yy,pz+d*.5+.062,w*.135,.43,.034,lit],[px+w*.5+.07,yy,pz+(rnd()-.5)*d*.54,.031,.43,d*.14,lit]);
    }
   }
   small.push([px,1.0,pz+d*.5+.032,w*.25,1.8,.074,0x33405b]);
   for(const ox of [-w*.34,w*.34]){
    small.push([px+ox,.27,pz+d*.5+.96,.82,.32,.73,0xad737f],[px+ox,.54,pz+d*.5+.96,.57,.45,.51,0x698f79]);
   }
   small.push([px,2.30,pz+d*.5+.55,w*.8,.23,1.18,i%2?0xffa5b7:0x8cdbcf]);
   if(i===1 && (tx+tz)%2===0){
    const words=signs[((tx*3+tz)%signs.length+signs.length)%signs.length];
    label(detail,words[0],words[1],[px,3.26,pz+d*.5+.08],[words[2],words[3]],w*.78,1.9);
   }
  });
  palms(x+8.1,z+9.0);palms(x+39.6,z+39.2);
 }
 for(const [px,pz] of [[x+7.5,z+39],[x+40.2,z+8]]){
  small.push([px,1.55,pz,.125,3.1,.125,0x68566f],[px,3.1,pz-.43,.15,.13,.95,0x7c6b86]);lights.push([px,3.05,pz-.83,.37,.10,.42,0xffdfa0]);
 }
 batch(main,box,blockmat,ss,'Buildings and sidewalks');
 batch(detail,box,blockmat,ww,'Windows');
 batch(detail,box,blockmat,small,'Street furniture');
 batch(detail,box,bright,lights,'Lit signs and windows');
 batch(main,cylinder,blockmat,palm,'Palm trunks');
 batch(main,leaf,blockmat,caps,'Palm canopy');
 world.chunks.push({main,detail,x:x+24,z:z+24});
}
export function buildWorld(scene){
 scene.background=new T.Color(0xa691b4);scene.fog=new T.Fog(0xa691b4,52,144);
 const hemi=new T.HemisphereLight(0xffe5ed,0x847693,2.03), sun=new T.DirectionalLight(0xffc88b,2.17);sun.position.set(-80,64,32);scene.add(hemi,sun);
 mapRoads(scene);
 const water=new T.ShaderMaterial({uniforms:{uTime:{value:0}},vertexShader:`
 varying vec2 p;void main(){p=(modelMatrix*vec4(position,1.)).xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec2 p;uniform float uTime;void main(){
 float a=sin(p.x*.57+p.y*.21-uTime*.65),b=sin(p.y*1.07-p.x*.31+uTime*.91);
 float c=sin(p.y*.45+p.x*.48-uTime*.47),r=pow(max(0.,a*.55+b*.45),5.);
 float coast=max(0.,1.-abs(p.x-148.)*.35);
 float threads=pow(max(0.,sin(p.x*1.18+p.y*.28+a*.56-uTime*.8)),11.);
 vec3 col=mix(vec3(.105,.40,.55),vec3(.35,.69,.67),exp(-abs(p.x-150.)*.052));
 col+=vec3(.14,.21,.28)*r+vec3(.15,.10,.18)*c*.32+vec3(.08,.13,.15)*threads;
 col+=vec3(.42,.50,.49)*coast*smoothstep(-.55,.91,c);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`});
 const sea=mesh(scene,new T.PlaneGeometry(126,380),water,205,-.24,0);sea.rotation.x=-Math.PI*.5;
 cube(scene,matte(0xe6bf95),147,.06,0,4.5,.31,287);
 for(const z of [-108,-34,36,101]){
  cube(scene,matte(0xb38375),155,.035,z,17,.3,2.25);
  for(const x of [148,153,160,164])cube(scene,matte(0xa0786b),x,.2,z,.26,.88,.26);
  const hull=mesh(scene,new T.CylinderGeometry(.66,1.0,1.0,5),matte(z<0?0xeacecc:0x7ed2d0),161,.07,z+3.1,1.26,.47,3.4);hull.rotation.y=.11;
  cube(scene,matte(0xfaf0d8),161,.41,z+2.8,1.15,.36,1.5);
  const nameZ=z-2.63;
  const boat=mesh(scene,new T.CylinderGeometry(.72,.95,1.0,5),matte(z<0?0xcf8fa9:0x9faee4),158,.08,nameZ,1.34,.45,4.1);
  boat.rotation.y=.24;cube(scene,matte(0xf2ccb2),158,.41,nameZ,1.21,.31,2.2);cube(scene,matte(0xe7c0a5),158,.65,nameZ-.26,.17,1.44,.17);
 }
 const solids=new Map();
 const world={scene,chunks:[],water,cell:(x,z)=>{const key=(x+8)*32+z+8;if(!solids.has(key))solids.set(key,[]);return solids.get(key);},
 blocked(x,z,r){
  if(x-r<-142||x+r>147.2||z-r<-142||z+r>142)return true;
  const a=Math.floor((x-r)/GRID),b=Math.floor((x+r)/GRID),c=Math.floor((z-r)/GRID),d=Math.floor((z+r)/GRID);
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
   const objs=solids.get((i+8)*32+j+8);if(!objs)continue;
   for(const ob of objs)if(Math.abs(x-ob.x)<ob.w+r&&Math.abs(z-ob.z)<ob.d+r)return true;
  }return false;
 },
 update(x,z,budget){
  let v=0;
  const far=budget==='high'?128:106,near=budget==='performance'?48:68;
  for(const k of this.chunks){const q=(x-k.x)**2+(z-k.z)**2;k.main.visible=q<far*far;k.detail.visible=k.main.visible&&q<near*near;if(k.main.visible)v++;}
  return v;
 }};
 for(let ix=-3;ix<3;ix++)for(let iz=-3;iz<3;iz++)makeChunk(world,ix,iz);
 return world;
}
