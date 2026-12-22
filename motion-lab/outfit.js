import * as T from './three.js'
const defaults=['#16635f','#292e3b','#ffedca','#ff6325']
const names=['Hoodie','Sweatpants','Sneakers','Accents']
const swatches=[['Ink','#191d26'],['Ash','#80848e'],['Cloud','#f7f7f2'],['Oat','#ffedca'],['Clay','#bc7751'],['Orange','#ff6325'],['Cherry','#c82f47'],['Pink','#f495b8'],['Lilac','#a287ee'],['Cobalt','#3556c9'],['Sky','#65c6f2'],['Pine','#16635f'],['Lime','#b9e751'],['Gold','#f5c33e']]
const key='motion-lab:outfit:1'
const $=id=>document.getElementById(id)
// Cache paintable vertex ranges after indexing. Preserve the fold shading
// and the original colors for reset. No per-frame color work.
const shades=new Map([[0x16635f,1],[0x104642,.51],[0x0c3536,.3],[0x145553,.73],[0x292e3b,1],[0x3c4250,1.55],[0x181d29,.42],[0xffedca,1],[0xff6325,1]])
export function bindCloth(g,slot,ranges){
 const a=g.attributes.color,ids=g.index.array,original=a.array.slice(),parts=new Map()
 for(const [first,end,color] of ranges){
  if(!shades.has(color))continue
  const channel=color===0xff6325?3:color===0xffedca?slot===2?2:4:color===0x16635f&&slot===2?0:slot
  if(channel>3)continue
  if(!parts.has(channel))parts.set(channel,new Map())
  const base=new T.Color(color),factor=shades.get(color)/Math.max(base.r,base.g,base.b)
  const region=parts.get(channel)
  for(let j=first;j<end;j++){
   const i=ids[j]
   region.set(i,factor*Math.max(a.getX(i),a.getY(i),a.getZ(i)))
  }
 }
 return colors=>{
  for(const [channel,indices] of parts){
   const c=new T.Color(colors[channel]),reset=colors[channel]===defaults[channel]
   for(const [i,v] of indices){
    if(reset)a.setXYZ(i,original[3*i],original[3*i+1],original[3*i+2])
    else a.setXYZ(i,c.r*v,c.g*v,c.b*v)
   }
  }
  a.needsUpdate=true
 }
}
export function outfit(player,scene,pause){
 const dialog=$('outfit'),canvas=$('look'),picker=$('customColor')
 let saved=defaults.slice(),draft,selected=0,angle=Math.PI-.38,renderer,drag
 try{
  const s=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(s)&&s.length===4&&s.every(c=>/^#[0-9a-f]{6}$/i.test(c)))saved=s
 }catch{}
 player.paint(saved)
 const model=player.body.clone(true),room=new T.Scene(),lens=new T.OrthographicCamera(-.92,.92,1.09,-1.09,.1,12)
 room.add(model)
 for(const o of scene.children)if(o.isLight)room.add(o.clone())
 lens.position.set(0,1.45,5);lens.lookAt(0,.94,0)
 for(const o of model.children){
  if(o.position.y===.95){
   for(const arm of o.children)if(arm.isGroup&&arm.position.x)arm.rotation.z=Math.sign(arm.position.x)*.18
  }else if(o.isGroup)o.rotation.z=Math.sign(o.position.x)*.09
 }
 function draw(){
  if(!dialog.open)return
  if(!renderer){
   renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
   renderer.setSize(480,568,false)
  }
  model.rotation.y=angle;renderer.render(room,lens)
 }
 const tabs=names.map((name,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<i></i>'+name;b.onclick=()=>{selected=i;update()}
  $('garments').append(b);return b
 })
 const chips=swatches.map(([name,color])=>{
  const b=document.createElement('button')
  b.setAttribute('aria-label',name);b.title=name;b.style.background=color
  b.onclick=()=>{draft[selected]=color;update()}
  $('swatches').append(b);return b
 })
 function update(){
  tabs.forEach((b,i)=>{b.firstChild.style.background=draft[i];b.setAttribute('aria-pressed',String(selected===i))})
  chips.forEach((b,i)=>b.setAttribute('aria-pressed',String(draft[selected]===swatches[i][1])))
  picker.value=draft[selected];$('hex').textContent=picker.value.toUpperCase()
  player.paint(draft);draw()
 }
 picker.oninput=()=>{draft[selected]=picker.value;update()}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.pointerId,e.clientX,angle]}
 canvas.onpointermove=e=>{if(drag?.[0]===e.pointerId){angle=drag[2]+(e.clientX-drag[1])*.021;draw()}}
 canvas.onlostpointercapture=()=>drag=null
 $('spin').onclick=()=>{angle+=Math.PI;draw()}
 $('styleBtn').onclick=()=>{pause();draft=saved.slice();dialog.showModal();update()}
 $('original').onclick=()=>{draft=defaults.slice();update()}
 $('cancelLook').onclick=()=>dialog.close()
 $('saveLook').onclick=()=>{
  saved=draft.slice()
  try{localStorage.setItem(key,JSON.stringify(saved))}catch{}
  dialog.close()
 }
 dialog.onclose=()=>{player.paint(saved);drag=null}
}
