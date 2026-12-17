import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {SVGRenderer} from 'three/examples/jsm/renderers/SVGRenderer.js'
const $=s=>document.querySelector(s),main=$('main'),scene=new T.Scene(),V=T.Vector3,cam=new T.OrthographicCamera(-1,1,1,-1,1,3500)
let renderer,svg=false
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2))}catch{renderer=new SVGRenderer();svg=true;renderer.domElement.style.cssText='touch-action:none;width:100%;height:100%'}
const canvas=renderer.domElement;main.prepend(canvas)
const ctrl=new OrbitControls(cam,canvas);ctrl.minZoom=.4;ctrl.maxZoom=13;ctrl.zoomToCursor=true;ctrl.screenSpacePanning=true
import {CSG} from 'three-csg-ts'
const building=new T.Group(),floor=new T.Group()
scene.add(building,floor,new T.HemisphereLight(0xffffff,0xb4c8d8,1.65))
function lamp(x,y,z,k){let l=new T.DirectionalLight(0xffffff,k);l.position.set(x,y,z);scene.add(l)}
lamp(-300,500,320,1.72);lamp(400,160,-100,.74)
function mesh(g,c,group=scene){let m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.51,metalness:.09}));group.add(m);return m}
function box(x,y,z,w,h,d,c,group=building){let m=mesh(new T.BoxGeometry(w,h,d),c,group);m.position.set(x,y,z);return m}
const dark=0x203743
box(0,-17,0,298,112,125,0x467581)
box(0,60,0,302,42,130,0xeeeae1)
box(0,-74,0,305,7,134,0xb6c3c8)
box(0,-81,0,332,7,158,0xb3c5cc)
box(0,82,0,306,2,134,0x435565)
for(let s of [-1,1]){
 for(let j=-4;j<=4;j++)box(j*37,-17,63*s, j%4?2:6,112,4,dark)
 for(let j=-2;j<=2;j++)box(149*s,-17,j*31,4,112,2.4,dark)
 for(let y of [-69,37]){box(0,y,63*s,302,3,4,dark);box(150*s,y,0,3,3,128,dark)}
}
const posts=[]
for(let y of [52,0,-52]){
 for(let x of [-135,-52,52,135])posts.push(box(x,y,75,3,3,29,0x778b9b))
 for(let s of [-1,1])for(let z of [-44,27])posts.push(box(s*161,y,z,25,3,3,0x778b9b))
}
let grid=new T.GridHelper(1400,70,0x97aebd,0xa6bdc9);grid.position.y=-88;grid.material.transparent=true;grid.material.opacity=.32;floor.add(grid)
if(!svg){
let c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d');ctx.filter='blur(13px)';ctx.fillStyle='#173a50';ctx.fillRect(25,32,206,192)
const plane=new T.Mesh(new T.PlaneGeometry(420,229),new T.MeshBasicMaterial({transparent:true,opacity:.25,map:new T.CanvasTexture(c),depthWrite:false}));plane.rotation.x=-Math.PI/2;plane.position.set(4,-87,2);floor.add(plane)
}
const colors=[0x1979c1,0x009988,0xe37827],levels=['Top','Middle','Bottom'],runs=['Back','Middle','Front'],roles=['Left side','Left corner','Center left','Center right','Right corner','Right side'],pieces=[]
let level=-1,run=-1,selected=null,showHouse=true,labels=false,metal=false,ex=0,view=0
function part(i,r,k,points,dx,dz){
 const id=(i+1)+'BMF'[r]+'LABCDR'[k]
 let shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)))
 let geo=new T.ExtrudeGeometry(shape,{depth:4,bevelEnabled:false});geo.rotateX(Math.PI/2);geo.translate(0,2,0)
 const side=k===0||k===5, sign=k<3?-1:1
 let solid=CSG.fromGeometry(geo)
 const slots=side?[-44,27]:[sign*((k===1||k===4)?135:52)]
 for(const a of slots){
  const tool=side?new T.BoxGeometry(28,3.18,3.18).translate(sign*160,0,a):new T.BoxGeometry(3.18,3.18,30).translate(a,0,75)
  solid=solid.subtract(CSG.fromGeometry(tool))
 }
 geo=new T.BufferGeometry().copy(CSG.toGeometry(solid,new T.Matrix4()))
 let m=mesh(geo,colors[i]);geo.computeBoundingBox();let anchor=geo.boundingBox.getCenter(new V())
 if(k==0||k==5)anchor.set(Math.sign(points[0][0])*(157+8*r),2,-5)
 else anchor.z=73+r*8
 let edge=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:0x153046,transparent:true,opacity:.75}));m.add(edge)
 let tag=document.createElement('span');tag.className='tag';tag.textContent=id;$('#tags').append(tag)
 pieces.push({i,r,k,id,m,dx,dz,tag,anchor,edge})
}
for(let i=0;i<3;i++)for(let r=0;r<3;r++){
 let x=159+8*r,z=75+8*r
 for(let sign of [-1,1]){
  let flip=p=>p.map(([a,b])=>[sign*a,b])
  part(i,r,sign<0?0:5,flip(r==2?[[x,66.8],[x,-65],[151,-65],[151,-61],[x-4,-61],[x-4,66.8]]:[[x,66.8],[x,-57],[x-4,-57],[x-4,66.8]]),sign*(27+17*r),-19)
  part(i,r,sign<0?1:4,flip([[x,67.2],[x,z],[87.7,z],[87.7,z-4],[x-4,z-4],[x-4,67.2]]),sign*(24+17*r),20+19*r)
  part(i,r,sign<0?2:3,flip([[.2,z],[87.3,z],[87.3,z-4],[.2,z-4]]),sign*10,20+19*r)
 }
}
function button(parent,str,fn){let b=document.createElement('button');b.textContent=str;b.onclick=fn;$(parent).append(b);return b}
function active(el,val){el.classList.toggle('active',val);el.setAttribute('aria-pressed',val)}
const modes=['3D','Front','Left','Right','Plan']
let vb=modes.map((n,i)=>button('#views',n,()=>orient(i)))
let lb=['All',...levels].map((n,i)=>button('#levels',n,()=>{level=i-1;selected=null;update()}))
let rb=['All',...runs].map((n,i)=>button('#runs',n,()=>{run=i-1;selected=null;update()}))
let dirty=false
function invalidate(){if(!dirty){dirty=true;requestAnimationFrame(draw)}}
function draw(){
 dirty=false
 floor.visible=showHouse&&cam.position.y>-80&&!svg
 renderer.render(scene,cam)
 const taken=[],w=main.clientWidth,h=main.clientHeight
 for(let a of pieces){
 let on=labels&&a.m.visible
 if(on){let p=a.anchor.clone().add(a.m.position).project(cam),x=(p.x+1)*w/2,y=(1-p.y)*h/2
 on=y>58&&y<h-34&&x>19&&x<w-19&&!taken.some(([u,v])=>Math.abs(x-u)<39&&Math.abs(y-v)<23)
 if(on){a.tag.style.left=x+'px';a.tag.style.top=y+'px';taken.push([x,y])}}
 a.tag.hidden=!on
 }
}
function size(){
 let w=main.clientWidth,h=main.clientHeight,scale=Math.max(495/w,330/h)*(1+ex*.29)
 cam.left=-w*scale/2;cam.right=-cam.left;cam.top=h*scale/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();renderer.setSize(w,h,false);invalidate()
}
function orient(i){
 view=i;ctrl.target.set(0,0,10+ex*16);cam.position.set(...[[.74,.57,1],[0,0,1],[-1,0,0],[1,0,0],[0,1,.0001]][i]).normalize().multiplyScalar(1000).add(ctrl.target);cam.zoom=1;cam.updateProjectionMatrix();ctrl.update();vb.forEach((b,j)=>active(b,i==j));invalidate()
}
function update(){
 let count=0
 for(let a of pieces){
 let {m,i,r,dx,dz}=a
 m.visible=(level<0||level==i)&&(run<0||run==r)
 if(m.visible)count++
 const scatter=Math.max(0,(ex-.75)*4),slide=Math.min(1,ex/.75)*(23+13*r)
 const side=a.k===0||a.k===5
 m.position.set(side?Math.sign(dx)*slide:dx*scatter,(1-i)*(52+scatter*40),side?dz*scatter:slide+10*scatter)
 m.material.color.setHex(selected===a?0xffbd24:metal?0xc4cfd6:colors[i])
 m.material.emissive.setHex(selected===a?0x905100:0)
 a.edge.material.color.setHex(selected===a?0xb93c00:0x153046)
 }
 for(const post of posts){
  post.visible=level<0||post.position.y===(1-level)*52
  post.material.color.setHex(ex>0?0x476174:0x778b9b)
 }
 building.visible=showHouse
 $('#readout').textContent=count+' pieces · Schematic'
 $('#pct').textContent=Math.round(ex*100)+'%'
 $('#spread').value=ex*100
 active($('#house'),showHouse);active($('#labels'),labels);active($('#silver'),metal);active($('#color'),!metal)
 lb.forEach((b,i)=>active(b,level==i-1));rb.forEach((b,i)=>active(b,run==i-1))
 $('#hint').hidden=!!selected;$('#info').hidden=!selected
 $('#legend').hidden=metal||!!selected
 if(selected){
 let {i,r,k,id}=selected
 $('#info').innerHTML='<strong>'+id+'</strong><div>'+levels[i]+' · '+runs[r]+' run<small>'+roles[k]+((k===0||k===5)&&r===2?' with rear return':'')+'</small></div>'
 button('#info','Isolate',()=>{level=i;run=r;orient(4);update()})
 button('#info','×',()=>{selected=null;update()}).ariaLabel='Clear selection'
 }
 size()
}
$('#legend').innerHTML=levels.map((s,i)=>'<span><i class=dot style="background:#'+colors[i].toString(16).padStart(6,'0')+'"></i>'+s+'</span>').join('')
for(let i=0;i<3;i++)for(let r=0;r<3;r++){
 let title=document.createElement('b');title.textContent=levels[i]+' · '+runs[r]+' run';$('#list').append(title)
 pieces.filter(a=>a.i==i&&a.r==r).sort((a,b)=>a.k-b.k).forEach(a=>button('#list',a.id,()=>{$('dialog').close();level=i;run=r;selected=a;orient(4);update()}))
}
$('#parts').onclick=()=>$('dialog').showModal();$('#close').onclick=()=>$('dialog').close()
$('#house').onclick=()=>{showHouse=!showHouse;update()}
$('#labels').onclick=()=>{labels=!labels;update()}
$('#silver').onclick=()=>{metal=true;update()}
$('#color').onclick=()=>{metal=false;update()}
$('#spread').oninput=e=>{ex=+e.target.value/100;update()}
$('#reset').onclick=()=>{level=run=-1;selected=null;ex=0;metal=labels=false;showHouse=true;orient(0);update()}
for(let [sel,f] of [['#plus',1.3],['#minus',1/1.3]])$(sel).onclick=()=>{cam.zoom=Math.max(.4,Math.min(13,cam.zoom*f));cam.updateProjectionMatrix();invalidate()}
let down,ray=new T.Raycaster()
canvas.addEventListener('pointerdown',e=>{down=e.isPrimary?[e.clientX,e.clientY]:null})
canvas.addEventListener('pointerup',e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return
 let b=canvas.getBoundingClientRect()
 const candidates=pieces.filter(a=>a.m.visible).map(a=>a.m).concat(showHouse?building.children.filter(m=>m.visible):[])
 selected=null
 outer:for(const radius of [0,2,4,7,10])for(let i=0;i<(radius?8:1);i++){
 const x=e.clientX+radius*Math.cos(i*Math.PI/4),y=e.clientY+radius*Math.sin(i*Math.PI/4)
 ray.setFromCamera({x:(x-b.left)/b.width*2-1,y:1-(y-b.top)/b.height*2},cam)
 let hit=ray.intersectObjects(candidates,false)[0]
 selected=pieces.find(a=>a.m===hit?.object)||null
 if(selected)break outer
 }
 update()
})
ctrl.addEventListener('change',invalidate);canvas.addEventListener('pointermove',e=>{if(e.buttons)vb.forEach(b=>active(b,false))})
new ResizeObserver(size).observe(main);orient(0);update()
