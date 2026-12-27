import {fit,launch,cross} from './flow.js'
import {vault} from './vault.js'
import {rail,castInPlace} from './castaway.js'

export const skills={
 front:['Front flip',-1],back:['Backflip',1],jump:['Jump',0],
 webster:['Webster',2,0],half:['Webster ½',2,1],full:['Full Roll',2,2],
 arabian:['Arabian',2,3],castaway:['Castaway',3],safety:['Safety Vault',4],quickVault:['Speed Vault',4]
}
export class Line {
 active=false
 list=[]
 loop=false
 reset(){this.index=0;this.pending=null;this.wait='';this.finished=false}
 start(list,loop){
  this.list=list.slice();this.loop=loop;this.active=!!list.length;this.reset()
 }
 get current(){return this.list[this.index]}
 // Consume only launches confirmed by the movement controller.
 confirm(c){
  if(!this.pending)return
  const [name,dir,variant]=skills[this.pending]
  this.pending=null
  if(dir===4?!c.vault:dir===3?!c.cast:dir===2?c.web?.variant!==variant:!c.air||c.flip!==dir)return
  this.index++;this.wait=''
  if(this.index===this.list.length&&this.loop)this.index=0
 }
 tryMove(c,p,next,dx,dz,speed,facing,here){
  const id=this.current
  if(!id)return
  const [name,dir,variant]=skills[id]
  const distance=next?.lo??Infinity
  const after=this.list[this.index+1]??(this.loop?this.list[0]:null)
  const follow=after==='arabian'?'reverse':skills[after]?.[1]
  if(dir>=3){
   this.wait=dir===3?'Face an edge':'Approach straight'
   if(!next||facing<.94||dir===3&&c.web||c.outgoing)return
   if(dir===3){
    if(!castInPlace(c,p,next.b,dx,dz,.6))return
   }else if(!vault(c,p,next,dx,dz,speed,id==='quickVault'))return
  }else{
   const reverse=id==='arabian'
   if(!reverse&&dir===2&&facing<.93){this.wait='Face forward';return}
   if(reverse&&c.free)c.setHeading=Math.atan2(dx,dz)
   if(reverse&&facing>-.93){
    // A queued Arabian sets backwards, including after a forward landing.
    this.wait='Setting up';return
   }
   const deck=next&&next.b!==rail&&!next.b.bar
   let plan=deck&&fit(p,here,next,speed,dir,variant, true,follow)
   if(!plan){
    const approach=deck&&distance<4.15&&follow!==4&&follow!==3
    if(!approach||here&&here.hi<1.1&&distance-here.hi>1.95)
     plan=fit(p,here,next,speed,dir,variant,false,follow)
   }
   if(!plan&&!here&&next&&!deck)plan=cross(p,next,speed,dir,variant)
   if(!plan){
    this.wait=next?.b.bar||next?.b===rail?'Need room before wall':'Finding takeoff'
    return
   }
   launch(c,plan)
  }
  this.pending=id
  return name
 }
}
