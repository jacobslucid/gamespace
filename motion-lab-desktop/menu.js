import {lineMenu} from './builder.js'
const ids=['castaway','webster','half','full','front','back','arabian','safety','quickVault','throw','jump','repeat']
const key='motion-lab:manual-controls:1'
const defaults=['castaway','webster','front','back','throw','jump']
const $=id=>document.getElementById(id)
export function setupMenu(assist,pause,spawn){
 const choices={
  Parkour:'Vaults only. Approach straight on. Walk for a Safety Vault or run for a Speed Vault.',
  Normal:'Front flips, backflips and straight Websters. Vault over hurdles and walls. Hold opposite your landing direction for an Arabian.',
  Master:'All flips and vaults. Lane 02 pairs castaways with vaults. Elsewhere, speed and landing space guide the choice. Hold opposite your landing direction for an Arabian.'
 }
 const modeKey='motion-lab:auto-mode'
 function choose(mode){
  assist.repeatVault=''
  assist.line.active=false
  assist.mode=mode
  assist.toggle(assist.enabled)
  $('modeName').textContent=mode
  $('modeInfo').textContent=choices[mode]
  for(const name of Object.keys(choices))$('mode'+name).setAttribute('aria-pressed',String(name===mode))
 }
 let initial
 try{initial=localStorage.getItem(modeKey)}catch{}
 choose(Object.keys(choices).includes(initial)?initial:'Normal')
 for(const name of Object.keys(choices))$('mode'+name).onclick=()=>{
  choose(name)
  try{localStorage.setItem(modeKey,name)}catch{}
 }

 const panel=$('settings'),grid=$('pad')
 const buttons=ids.map($)
 const fields=ids.map(id=>$('show-'+id))
 let saved
 try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 function apply(visible,save=true){
  const count=visible.length,idFirst=visible[0]
  for(let i=0;i<ids.length;i++){
   const show=visible.includes(ids[i])
   fields[i].checked=show
   buttons[i].hidden=!show
   // The remaining controls form a compact, bottom-aligned thumb pad.
   buttons[i].classList.toggle('lead',show&&idFirst===ids[i])
  }
  grid.classList.toggle('odd',count%2===1)
  grid.classList.toggle('solo',count===1)
  grid.hidden=count===0
  grid.classList.toggle('crowded',count>9)
  if(assist.repeatVault&&!visible.includes('repeat')&&!visible.includes(assist.repeatVault==='Safety Vault'?'safety':'quickVault'))assist.repeatVault=''
  $('moves').classList.toggle('compact',!visible.some(id=>ids.indexOf(id)<9))
  $('hint').hidden=count!==ids.length&&count!==defaults.length||!defaults.every(id=>visible.includes(id))
  $('done').textContent=count?'Done · '+count+' shown':'Done · All hidden'
  if(save)try{localStorage.setItem(key,JSON.stringify(visible))}catch{}
 }
 fields.forEach(field=>field.onchange=()=>apply(ids.filter((id,i)=>fields[i].checked)))
 $('showAll').onclick=()=>apply(ids)
 $('hideAll').onclick=()=>apply([])
 $('restore').onclick=()=>apply(defaults)
 const builder=lineMenu(assist,pause,spawn)
 $('manage').onclick=()=>{pause();panel.showModal();builder.tab(assist.line.active);panel.scrollTop=0}
 $('done').onclick=()=>panel.close()
 panel.onclick=e=>{if(e.target===panel)panel.close()}
 apply(Array.isArray(saved)?ids.filter(id=>saved.includes(id)):defaults,false)
 return builder.show
}
