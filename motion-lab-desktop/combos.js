import {approach} from './castaway.js'
import {begin} from './webster.js'
// Keep the released power even if the player charges the next move early.
export function request(c,dir,power,variant=c.variant||0){
 if(c.air&&!c.flip&&Math.abs(dir)===1&&c.jump(c.y-c.lift,dir,power))return
 c.next={dir,power,variant}
}
export function link(c,p,dt){
 if(c.outgoing?.fresh){c.outgoing.fresh=false;return}
 if(c.outgoing){
  c.outgoing.age+=dt
  if(c.outgoing.age>=(c.outgoing.duration??.15))c.outgoing=null
 }
 if(c.vault||!c.next||c.run||c.air)return
 // Let the first foot load before handing off. Hard landings need more time.
 if(c.web&&c.web.f<(c.web.variant===2?97:80)||c.cast&&c.cast.f<88)return
 if(c.recovery<.075+.062*c.unstable)return
 const {dir,power,variant}=c.next
 // A recent landing supplies the knee load for the next takeoff.
 const rebound=c.recovery<.31||!!c.web||!!c.cast
 const strain=Math.min(1,c.unstable)
 const moving=Math.hypot(c.lastX,c.lastZ)>.55
 if(c.web||c.cast){
  c.outgoing={age:0,web:c.web,cast:c.cast}
  c.cast=c.web=null
  c.recovery=1;c.brace=c.unstable=0
 }
 c.next=null
 if(dir===3)approach(c,p,power)
 else if(dir===2){
  begin(c,power,p,variant)
  if(rebound||moving||c.flow){
   const back=variant===3
   c.web.setTime=rebound?(back?.105:.155)+.085*strain:back?.165:.215
   if(rebound){
    c.web.entry=back?53:55
    c.outgoing={...c.outgoing,age:0,duration:back?.077:.105}
   }
  }
 }
 else c.jump(p.y,dir,power)
}
