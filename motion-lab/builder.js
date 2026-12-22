import {skills} from './line.js'
const $=id=>document.getElementById(id)
const key='motion-lab:line:1'
export function lineMenu(a,pause,spawn){
 const line=a.line,panel=$('settings'),track=$('sequence'),loop=$('loopLine')
 let draft=[],drag=null,frameId=0
 try{
  const s=JSON.parse(localStorage.getItem(key))
  if(Array.isArray(s?.list)){draft=s.list.filter(k=>Object.hasOwn(skills,k));loop.checked=!!s.loop}
 }catch{}
 function tab(builder){
  $('movePage').hidden=builder;$('linePage').hidden=!builder
  $('manualTab').setAttribute('aria-pressed',String(!builder))
  $('lineTab').setAttribute('aria-pressed',String(builder))
  panel.scrollTop=0;render()
 }
 $('manualTab').onclick=()=>tab(false)
 $('lineTab').onclick=()=>tab(true)
 function button(title,label,fn){
  const btn=document.createElement('button')
  btn.textContent=title;btn.setAttribute('aria-label',label);btn.onclick=fn;return btn
 }
 function changed(){
  try{localStorage.setItem(key,JSON.stringify({list:draft,loop:loop.checked}))}catch{}
  render()
 }
 function insert(id,from,to){
  if(from>=0){draft.splice(from,1);if(to>from)to--}
  draft.splice(to,0,id);changed()
  track.children[to]?.scrollIntoView({block:'nearest'})
 }
 function mark(){
  const rows=Array.from(track.children)
  const i=rows.findIndex(row=>{const r=row.getBoundingClientRect();return drag.y<r.top+r.height/2})
  drag.to=i<0?rows.length:i
  rows.forEach((r,j)=>r.classList.toggle('before',j===i))
  track.classList.toggle('tail',i<0)
 }
 function scrollDrag(){
  if(!drag?.ghost)return
  const r=panel.getBoundingClientRect()
  if(drag.y>r.bottom-100)panel.scrollTop+=7
  if(drag.y<r.top+72)panel.scrollTop-=7
  mark();frameId=requestAnimationFrame(scrollDrag)
 }
 function clearDrag(){
  cancelAnimationFrame(frameId);drag?.ghost?.remove();drag=null
  track.classList.remove('tail')
  for(const row of track.children)row.classList.remove('before')
 }
 function handle(btn,id,from){
  btn.onpointerdown=e=>{
   if(e.button||drag)return
   btn.setPointerCapture(e.pointerId)
   drag={id,from,x:e.clientX,y:e.clientY,pointer:e.pointerId}
  }
  btn.onpointermove=e=>{
   if(drag?.pointer!==e.pointerId)return
   if(!drag.ghost){
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
    const ghost=drag.ghost=document.createElement('div')
    ghost.className='lineGhost';ghost.textContent=skills[id][0];panel.append(ghost)
    frameId=requestAnimationFrame(scrollDrag)
   }
   drag.y=e.clientY;drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';mark()
  }
  btn.onpointerup=e=>{
   if(drag?.pointer!==e.pointerId)return
   const rect=track.getBoundingClientRect(),to=drag.to
   const moved=!!drag.ghost
   clearDrag()
   if(moved&&e.clientY>=rect.top-18&&e.clientY<=rect.bottom+24&&e.clientX>=rect.left-16&&e.clientX<=rect.right+16)insert(id,from,to)
   else if(!moved&&from<0)insert(id,-1,draft.length)
  }
  btn.onpointercancel=btn.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)clearDrag()}
 }
 for(const [id,[name]] of Object.entries(skills)){
  const b=button(name,'Add '+name,e=>{if(!e.detail)insert(id,-1,draft.length)})
  handle(b,id,-1);$('skillShelf').append(b)
 }
 function render(){
  track.replaceChildren()
  draft.forEach((id,i)=>{
   const row=document.createElement('div'),name=skills[id][0]
   const grip=button('⠿','Drag '+name,()=>{});handle(grip,id,i)
   const text=document.createElement('strong');text.textContent=(i+1)+'. '+name
   const up=button('↑','Move '+name+' up',()=>insert(id,i,i-1))
   const down=button('↓','Move '+name+' down',()=>insert(id,i,i+2))
   up.disabled=i===0;down.disabled=i===draft.length-1
   row.append(grip,text,up,down,button('×','Remove '+name,()=>{draft.splice(i,1);changed()}));track.append(row)
  })
  $('lineCount').textContent='Your line · '+draft.length
  $('playLine').disabled=$('clearLine').disabled=!draft.length
  $('playLine').textContent=line.active?'Restart line':'Start line'
  $('stopLine').hidden=!line.active
 }
 loop.onchange=changed
 $('clearLine').onclick=()=>{draft=[];changed()}
 $('closeLine').onclick=()=>panel.close()
 panel.addEventListener('close',clearDrag)
 function enable(on){
  a.repeatVault='';a.toggle(on)
  $('auto').setAttribute('aria-pressed',String(on))
  $('modeName').textContent=line.active?'Line':a.mode
 }
 $('stopLine').onclick=()=>{line.active=false;enable(false);tab(false)}
 $('playLine').onclick=()=>{
  if(!draft.length)return
  if($('lane').value!=='here')spawn(Number($('lane').value))
  line.start(draft,loop.checked);enable(true);panel.close()
 }
 const hud=$('lineHUD')
 function show(c){
  hud.hidden=!line.active
  if(!line.active)return
  if(!line.current&&!c.air&&!c.web&&!c.cast&&!c.vault&&c.recovery>.12)line.finished=true
  const name=line.current?skills[line.current][0]:'Landing'
  const title=line.finished?'Line complete · Replay':!a.enabled?'Line paused · Resume':
   Math.min(line.index+1,line.list.length)+' / '+line.list.length+'  ·  '+name+(line.wait?'  ·  '+line.wait:'')
  if(hud.textContent!==title)hud.textContent=title
 }
 hud.onclick=()=>{
  if(line.finished){if($('lane').value!=='here')spawn(Number($('lane').value));line.reset();enable(true)}
  else if(!a.enabled)enable(true)
  else{pause();panel.showModal();tab(true)}
 }
 return {tab,show}
}
