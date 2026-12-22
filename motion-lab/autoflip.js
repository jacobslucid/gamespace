import {fit,launch,cross} from './flow.js'
import {Line,skills} from './line.js'
// New flips and vaults must use a verified Parkour Theory demonstration.
// Record its move URL alongside the pose data before adding it here.
import {vault} from './vault.js'
import {blocks,top} from './course.js'
import {rail,castInPlace} from './castaway.js'
import {request} from './combos.js'

const objects=[rail,...blocks]
const {min,max,abs,hypot,sin,cos,sqrt}=Math
// Slab intersection in metres along the actual direction of travel.
function span(p,dx,dz,b){
 let lo=-Infinity,hi=Infinity
 for(const [v,r,d] of [[b.x-p.x,b.w,dx],[b.z-p.z,b.d,dz]]){
  if(abs(d)<.00001){if(abs(v)>r)return null;continue}
  const a=(v-r)/d,k=(v+r)/d
  lo=max(lo,min(a,k));hi=min(hi,max(a,k))
 }
 return hi>=lo&&hi>=0?{b,lo,hi}:null
}
export class AutoFlip{
 line=new Line()
 mode='Normal'
 enabled=false
 last=''
 repeatVault=''
 resetLine(){
  this.line.reset()
  this.last=this.repeatVault=''
  this.turn=null
 }
 // Observe actual launches, including manual combos and delayed castaways.
 // Walking, changing mode and cancelling an approach do not erase history.
 observe(c){
  const name=c.vault?(c.vault.fast?'Speed Vault':'Safety Vault'):
   c.cast?'Castaway':c.web?['Webster','Webster ½','Full Roll','Arabian'][c.web.variant]:
   c.flip===1?'Backflip':c.flip===-1?'Front flip':''
  if(name&&name!==this.last){this.last=name;this.repeatVault=''}
 }
 repeat(c){
  if(!this.last)return
  if(this.last.endsWith('Vault')){
   this.repeatVault=this.repeatVault?'':this.last
   return
  }
  const variant=['Webster','Webster ½','Full Roll','Arabian'].indexOf(this.last)
  const dir=variant>=0?2:this.last==='Castaway'?3:this.last==='Backflip'?1:-1
  request(c,dir,.6,Math.max(0,variant))
 }
 toggle(on){
  this.turn=null
  this.enabled=on
  this.until=0
  this.blocked=null
  this.hint=''
 }
 // Capture the facing at impact, before Face stick can pivot the runner.
 touchdown(c,x,z,charging){
  const w=c.web
  const contact=w?w.f>=77&&!w.checked:c.cast?c.cast.f>=85&&!c.cast.checked:c.landed
  if(!contact)return
  if(w)w.checked=true
  if(c.cast)c.cast.checked=true
  this.turn=null
  if(this.line.active||!this.enabled||this.mode==='Parkour'||this.last==='Arabian'||charging||c.next||this.repeatVault)return
  const h=w?.landing??w?.heading??c.cast?.heading??c.heading
  if(this.opposite(h,x,z))this.turn={h}
 }
 opposite(h,x,z){
  const mag=hypot(x,z)
  return mag>.32&&(sin(h)*x+cos(h)*z)>.84*mag
 }
 // Preview the live selector on an isolated controller. Re-read a queued
 // move until touchdown, without consuming the line or changing its history.
 prepare(c,p,vx,vz,dt,manual){
  const v=c.vault,w=c.web,a=c.cast
  const speed=hypot(vx,vz)
  const contact=c.landed||c.justVaulted||a&&a.f>=85&&!a.planted
  if(a&&contact)a.planted=true
  c.justVaulted=false
  const previous=c.landing
  if(w?.variant===2||(!contact&&!v&&!a&&(!c.air||c.speed>=0))){c.landing=null;return}
  const left=contact?0:v?v.duration-v.time:a?(85-a.f)/30:c.remaining()
  if(left>.18||left<0){c.landing=null;return}
  const dx=speed>.08?vx/speed:-sin(c.heading),dz=speed>.08?vz/speed:-cos(c.heading)
  const yaw=w&&(w.variant===1||w.variant===3)?w.heading+Math.PI:c.heading
  let dir=c.next?.dir,variant=c.next?.variant||0
  if(dir==null&&this.enabled&&!manual&&speed>.5){
   if(this.line.active){
    const next=skills[this.line.current]
    if(next){dir=next[1];variant=next[2]||0}
   }else if(this.opposite(yaw,dx,dz)&&this.mode!=='Parkour'&&this.last!=='Arabian'){
    dir=2;variant=3
   }else{
    const pace=c.arc?speed:min(speed,c.flow?.pace??speed)*(w?.boost??1)
    const x=v?v.endX:p.x+dx*pace*left,z=v?v.endZ:p.z+dz*pace*left
    const y=top(x,z)
    const probe=new AutoFlip()
    probe.enabled=true;probe.mode=this.mode;probe.last=this.last
    for(const delay of [0,.12,.26]){
     const point={x:x+dx*speed*delay,y,z:z+dz*speed*delay}
     if(top(point.x,point.z)!==y)break
     const candidate={heading:yaw,free:c.free,recovery:1,unstable:0}
     probe.check(candidate,point,vx,vz,dx,dz,dt)
     if(candidate.cast){dir=3;break}
     if(candidate.vault){dir=4;break}
     if(candidate.next){dir=candidate.next.dir;variant=candidate.next.variant;break}
    }
   }
  }
  if(dir==null&&(!this.enabled||speed<.5)){c.landing=null;return}
  // Keep the committed support leg through the last few frames even
  // when steering changes which skill will follow it.
  const committed=previous&&!previous.contact&&previous.left<.075
  const lead=committed?previous.lead:dir===2?(variant===3?-1:1):v?-v.side:c.lead
  c.landing={dir:dir??0,variant,lead,
   contact:!!contact,yaw,x:dx,z:dz,speed,left}
 }
 check(c,p,vx,vz,inputX,inputZ,dt){
  this.hint=''
  const speed=hypot(vx,vz),stick=hypot(inputX,inputZ)
  if(this.turn){
   const h=this.turn.h
   if(c.next||c.air||c.run||c.vault||this.repeatVault||this.last==='Arabian'||!this.opposite(h,inputX,inputZ))this.turn=null
   else{
    if(c.recovery<.11+.065*c.unstable||c.web&&c.web.f<(c.web.variant===2?97:80)||c.cast&&c.cast.f<88)return
    this.turn=null
    const dx=inputX/stick,dz=inputZ/stick
    // Leave room for the set and avoid launching into the solid rail.
    const bar=span(p,dx,dz,rail)
    if(bar&&bar.lo>=0&&bar.lo<min(3,stick*3)*1.08+.45)return
    // Stay backwards until the Arabian can reach the next deck.
    if(this.mode==='Master'){
     let edge=Infinity,ahead=null
     for(const b of blocks){
      const s=span(p,dx,dz,b)
      if(!s)continue
      if(s.lo<=0&&p.y===b.h)edge=s.hi
      if(s.lo>0&&(!ahead||s.lo<ahead.lo))ahead=s
     }
     const pace=min(speed,2.26),set=pace*.235
     if(edge<set+.04)return
     if(ahead&&ahead.lo<pace*(1.15+p.y*.2)+.65){
      const disc=5.01**2-24*(ahead.b.h-p.y)
      if(ahead.b.bar||disc<0)return
      const travel=set+pace*(5.01+sqrt(disc))/12
      if(travel<ahead.lo+.29){
       if(edge<Infinity&&travel>=ahead.lo-edge+set+.36)this.turn={h}
       return
      }
      if(travel>ahead.hi-.25)return
     }
    }
    c.heading=c.target=h
    request(c,2,.60,3)
    this.hint='Arabian'
    return
   }
  }
  if(this.line.active)this.line.wait=stick<.13?'Steer to play':''
  if(stick<.13){this.blocked=null;return}
  const clean=c.unstable<.13
  const linked=this.line.active||this.mode==='Master'
  const load=linked&&clean?.079:.1+.065*c.unstable
  const canExitCast=linked&&clean&&c.cast?.f>=91
  if((!this.enabled&&!this.repeatVault)||c.vault||speed<.65||c.next||c.run||c.cast&&!canExitCast||
     c.air||c.recovery<load||c.web&&c.web.f<(c.web.variant===2?97:linked&&clean?80:81))return
  const dx=vx/speed,dz=vz/speed
  if(dx*inputX+dz*inputZ<.92*stick)return
  const facing=-dx*sin(c.heading)-dz*cos(c.heading)
  if(!this.line.active&&(abs(facing)<.87||c.web?.variant===1&&c.free&&facing<0))return
  if(this.blocked&&dx*this.blocked.x+dz*this.blocked.z<.6)this.blocked=null
  let here=null,next=null
  for(const b of objects){
   const s=span(p,dx,dz,b)
   if(!s)continue
   if(s.lo<=0&&b.h===p.y)here=s
   else if(s.lo>0&&(!next||s.lo<next.lo))next=s
  }
  const distance=next?.lo??Infinity
  const master=this.mode==='Master'
  if(this.repeatVault){
   if(next&&facing>.94){
    this.hint=vault(c,p,next,dx,dz,speed,this.repeatVault==='Speed Vault')||''
    if(this.hint)this.repeatVault=''
   }
   return
  }
  if(this.line.active){
   if(speed<min(stick*3,1.75)*.94&&!here)return
   this.hint=this.line.tryMove(c,p,next,dx,dz,speed,facing,here)||''
   return
  }
  // Pick an arrival and an exit together. Stay on the takeoff surface
  // until the next deck is in range, or shorten a dismount before a wall.
  if(master&&(here||speed>=1.38)&&facing>.94&&(here||next&&!next.b.bar&&next.b!==rail)){
   const deck=next&&!next.b.bar&&next.b!==rail
   const names=['Webster','Webster ½','Full Roll']
   const order=!next?[2,0,1]:deck&&speed<1.85?[0]:deck?(this.last==='Webster'?[1,0]:[0,1]):[2,0]
   // Break up recurring half-to-Arabian pairs on a descending series.
   if(deck&&here&&next.b.h<p.y&&this.last==='Arabian')order.unshift(2)
   const choices=order.map(i=>[2,i,names[i]])
   choices.push([-1,0,'Front flip'],[1,0,'Backflip'])
   for(const onto of deck?[true,false]:[false]){
    if(!onto&&!here)break
    if(!onto&&deck&&here.hi>.34&&next.lo-here.hi<1.95)return
    for(const [dir,variant,name] of choices){
     if(name===this.last)continue
     const follow=variant===1?'reverse':onto?(speed<1.85&&variant===0?-1:2):4
     const plan=fit(p,here,next,speed,dir,variant,onto,follow)
     if(!plan)continue
     if(onto&&here&&dir===2&&here.hi>plan.pace*plan.prep+.58)continue
     if(!onto&&here.hi>plan.pace*plan.prep+1.05)continue
     launch(c,plan);this.hint=name;return
    }
   }
   if(here&&here.hi>.08)return
  }
  // Street walls can be cleared in one arc. Leave the dedicated
  // castaway lane and vault-only mode to their own selectors.
  if(!here&&next?.b.type==='wall'&&this.mode!=='Parkour'&&facing>.94&&speed>1.95&&distance<speed*.51){
   const dir=this.last==='Front flip'?1:-1
   const plan=cross(p,next,speed,dir,0)
   if(plan){
    launch(c,plan);this.hint=dir===1?'Backflip':'Front flip';return
   }
  }
  // Master keeps a light approach for castaways. At running speed
  // a reachable lip is a vault opportunity even with no flip runway.
  if(master&&next&&(next.b===rail||next.b.type==='hurdle')&&this.last!=='Castaway'&&facing>.94&&distance<1.2){
   if(castInPlace(c,p,next.b,dx,dz,.6)){this.hint='Castaway';return}
   if(distance>.82)return
  }
  const closeVault=(master||this.mode==='Normal'&&!here)&&next&&distance<=.78+.065*speed&&
   (speed>=1.42||this.last==='Castaway')&&
   (next.b===rail||next.b.h>p.y)
  if(this.mode==='Parkour'||(!master&&(next?.b===rail||next?.b.bar))||closeVault){
   if(next&&facing>.94){
    const fast=this.last==='Safety Vault'||((master||this.mode==='Parkour')&&speed>2.05&&this.last!=='Speed Vault')
    if(fast||this.last!=='Safety Vault')
     this.hint=vault(c,p,next,dx,dz,speed,fast)||''
   }
   if(!master||this.hint)return
  }
  // Hands must already be in reach. No approach or steering in assisted mode.
  if(master&&!here&&next&&facing>.94&&distance<.83&&
     (next.b===rail||speed<1.42||next.b.h>1.08)){
   if(!c.cast&&this.last!=='Castaway'&&this.blocked?.b!==next.b&&castInPlace(c,p,next.b,dx,dz,.46+.065*speed)){
    this.blocked={b:next.b,x:dx,z:dz}
    this.hint='Castaway'
    return
   }
  }
  // Narrow gaps can rule out the backswing. Vault instead.
  if(master&&!here&&next&&distance<.82&&facing>.94&&speed<1.42){
   this.hint=vault(c,p,next,dx,dz,speed,this.last==='Safety Vault')||''
   return
  }
  if(speed<1.33)return
  // All three Webster entries have the same setup and flight clock.
  // Prefer the straight entry at a jog, half at pace, full at a sprint.
  const preferred=stick<.60?0:stick>.78?2:1
  const variants=['Webster','Webster ½','Full Roll']
  const twist=variants[preferred]!==this.last?preferred:(preferred+1)%3
  const flip=(back,power)=>{
   // Both simple flips share a trajectory. Keep the tested landing.
   if(this.last==='Front flip')back=true
   if(this.last==='Backflip')back=false
   request(c,back?1:-1,power)
   this.hint=back?'Backflip':'Front flip'
  }
  if(next&&next.b!==rail&&distance<4.3&&next.hi-distance>.65){
   const rise=next.b.h-p.y
   const power=min(.86,max(.48,.43+.19*rise+.052*speed))
   // Predict the descending crossing of the next top. A Webster needs
   // additional room for its single-leg setup before the airborne phase.
   const runway=min(speed,2.26)*14/30+.04
   const web=(!here||here.hi>=runway)&&(master||this.last!=='Webster')&&facing>.96&&rise<.85&&distance>1.18&&
    (speed<2.42||distance>speed*.8+.38)
   const impulse=web?4.05+1.6*power:4.15+1.5*power+.23*speed/3
   const disc=impulse*impulse-24*rise
   if(disc>=0){
    const travel=(web?min(2.26,speed):speed)*((impulse+sqrt(disc))/12+(web?.43:0))
    const margin=min(.36,(next.hi-distance)*.27)
    if(travel>=distance+margin&&travel<=next.hi-margin&&
       (!here||here.hi<speed*.56+.18)){
     if(web){
      // Reserve the recovery phase of a roll on the actual landing surface.
      let variant=master?twist:0
      if(variant===2&&next.hi-travel<speed*.73+.14)
       variant=this.last==='Webster'?1:0
      request(c,2,power,variant)
      this.hint=variants[variant]
     }else flip(facing<0,power)
     return
    }
   }
  }
  if(!here&&next&&distance<.85&&facing>.94){this.hint=vault(c,p,next,dx,dz,speed,this.last==='Safety Vault')||'';return}
  if(!here)return
  // Keep space to land and recover before the next obstacle.
  const room=distance-speed*(.97+.18*p.y)
  if(master&&next&&room<.88)return
  const runup=min(speed,2.26)*14/30
  if(master&&facing>.96&&speed>=1.8&&here.b.h>=.6&&
     here.hi>=runup+.04&&here.hi<runup+.24&&room>runup+1.35){
   request(c,2,min(.78,.46+.065*speed),twist)
   this.hint='Webster'
   return
  }
  if(here.hi>speed*.30+dt*speed||distance<here.hi+1.15)return
  const back=facing<0||here.b.h>=.95||speed<2.15
  flip(back,min(.7,.47+.055*speed))
 }
}
