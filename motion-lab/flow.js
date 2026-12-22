// Work in metres along the player's current steering direction. A plan only
// changes the stride while input is held. It never moves the runner on its own.
import {request} from './combos.js'
const {min,max,sqrt}=Math
export function fit(p,here,next,speed,dir,variant,deck,following){
 const input=speed
 if(here&&deck)speed=max(2.12,speed)
 const web=dir===2, roll=web&&variant===2
 const rise=(deck?next.b.h:0)-p.y
 const power=dir===0?.6:min(.77,.61+.11*max(0,rise))
 const v=web?4.05+1.6*power:dir===0?4.55:4.15+power*1.5+.23*min(1,speed/3)
 const disc=v*v-24*rise
 if(disc<0)return
 const flight=(v+sqrt(disc))/12
 const runway=here?here.hi:Infinity
 const gap=next?.lo??Infinity
 const normal=web?(variant===3?.235:14/30):0
 // Shorten the step into the set on a small landing, preserving the flight.
 const prep=web?min(normal,(runway-.055)/speed,deck?(gap-.28)/speed-(v-sqrt(disc))/12:Infinity):0
 if(web&&prep<(variant===3?.18:.275))return
 const time=prep+flight
 const reserve=roll?1.62:following===2||following>=3?1:.96
 let pace
 if(deck){
  const inside=min(next.hi-gap-.26,max(.32,next.hi-gap-reserve))
  if(inside<.27||roll&&next.hi-gap<reserve+.27)return
  // Place a two-foot rebound deeper on the deck. Retain runway for
  // single-leg entries and room to turn on a backward landing.
  const depth=roll?.38:following==='reverse'?.42:following===2?.47:following>=3?.56:.68
  pace=min(speed,(gap+min(depth,inside))/time)
  if(pace*time<gap+.27||pace*prep>runway-.04)return
  const at=(gap-.22)/pace-prep
  if(at<0||at*v-6*at*at<rise+.015)return
 }else{
  pace=min(speed,(gap-reserve-.12)/time)
  if(pace*time<.35+(here?runway:0))return
 }
 if(pace<min(speed,web?1.26:1.04))return
 return {pace,prep,flight,power,dir,variant,roll,gain:max(1,pace/input),exit:!deck&&web&&next?max(.85,(gap-pace*time-.77)/(roll?.74:.22)):Infinity}
}
// Clear both edges of a thin wall, with the apex over its center.
export function cross(p,next,speed,dir,variant){
 const prep=dir===2?(variant===3?.235:.31):0
 const power=next.b.type==='wall'&&next.b.h>=1?.79:.72,v=dir===2?4.05+power*1.6:dir===0?4.55:4.15+power*1.5+.23*Math.min(1,speed/3)
 const pace=min(speed,(next.lo+next.hi)*.5/(prep+v/12))
 if(pace<1.2)return
 for(const d of [next.lo-.23,next.hi+.23]){
  const t=d/(pace*(1+prep*12/v))
  if(t<=0||v*t-6*t*t<next.b.h-p.y+.045)return
 }
 return {pace,prep,flight:v/12,power,dir,variant}
}
export function launch(c,plan){
 request(c,plan.dir,plan.power,plan.variant)
 c.flow=plan
}
