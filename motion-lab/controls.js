import {face} from './steering.js'
const {sin,cos,atan2,exp,hypot,max,min,sqrt,abs,PI,log}=Math
const G=12, TAU=2*PI, clamp=(x,a,b)=>min(b,max(a,x))
export class Controls {
 free=false
 reset(yaw){
  this.arc=null;this.yawSpeed=0;this.planted=false
  this.justVaulted=false;this.landing=null
  this.flow=this.vault=this.run=this.next=this.outgoing=this.cast=this.web=null
  this.heading=this.target=yaw
  this.holdCharge=this.air=this.landed=false
  this.y=this.lift=this.speed=this.tuck=this.land=this.flip=0
  this.angle=this.fold=this.momentum=this.spinTime=this.opening=this.spot=0
  this.impulse=this.compression=this.age=this.error=this.impact=this.turnLoad=0
  this.sway=this.swayV=this.bend=this.bendV=this.sink=this.sinkV=0
  this.side=this.forward=this.lastX=this.lastZ=0
  this.lead=1
  this.charge=this.prep=this.catchYaw=this.unstable=this.brace=0
  this.recovery=1
  this.power=.6
 }
 remaining(){
  return (this.speed+sqrt(this.speed**2+2*G*this.lift))/G
 }
 stepSpeed(){
  const t=this.recovery
  return t<.38?-Math.sign(this.error)*this.unstable*1.42*sin(PI*t/.38):0
 }
 jump(ground,flip=0,power=.6){
  if(this.web||this.cast)return false
  if(this.air){
   if(!flip||this.flip||this.speed<1.65)return false
  }else{
   if(this.brace>0)this.sink+=this.brace*((this.error<0?-.37:-.47)+.023+.165*this.prep-this.sink)
   this.air=true
   this.lead=abs(this.side)>.21?Math.sign(this.side):-this.lead
   this.age=this.error=this.turnLoad=this.lift=0
   this.y=ground
   this.speed=flip?4.15+1.5*power+.23*min(1,hypot(this.lastX,this.lastZ)/3):4.55
   this.land=this.impulse=0
   this.takeX=this.lastX;this.takeZ=this.lastZ
  }
  this.recovery=1;this.brace=this.unstable=0
  this.flip=flip
  this.power=clamp(power,0,1)
  this.angle=this.fold=this.spinTime=this.opening=this.spot=0
  if(flip){
   // A tap during ascent adds a rotational impulse without changing vertical velocity.
   const flight=this.clock=this.remaining()
   this.rate=15*.85/flight
   // Spotting can correct moderate errors. At either extreme the diver
   // reaches the limit of how early or late they can open.
   const bias=(this.power-.6)/(this.power<.6?.6:.4)
   this.limit=TAU+.66*bias*abs(bias)+.045*bias
   this.momentum=flip*(3.54+.56*bias+.07*this.forward*(-flip)+.025*flip)/flight
  }
  return true
 }
 rotate(h){
  this.spinTime+=h
  const left=this.clock
  // Inertia relative to an extended body. Predict how far the diver would
  // coast if the knees started extending now, including the unfolding tail.
  const a=.61, k=this.rate*1.16
  const coast=abs(this.momentum)*(left+log((1-a*this.fold*exp(-k*left))/(1-a*this.fold))/k)
  if(abs(this.angle)+coast>=this.limit||left<1.7/k)this.opening=1
  const goal=this.opening||this.spinTime*this.rate<.94?0:1
  const old=this.fold
  this.fold+=(goal-old)*(1-exp(-h*(this.opening?k:this.rate)))
  this.angle+=this.momentum*h/(1-a*(old+this.fold)*.5)
  this.spot=clamp((abs(this.angle)-3.7)/1.45,0,1)
 }
 contact(dx,dz,wet){
  this.air=false;this.landed=true;this.lift=0
  this.impact=min(1.5,abs(this.speed)/5.18)
  const c=cos(this.heading),s=sin(this.heading)
  const brake=((dx-this.takeX)*s+(dz-this.takeZ)*c)/3
  const drift=((dx-this.takeX)*c-(dz-this.takeZ)*s)/3
  this.error=this.angle-this.flip*TAU
  this.recovery=0
  this.catchYaw=this.heading
  this.unstable=clamp((abs(this.error)-.075)/.51,0,1)
  const tilt=this.side*.44+drift*.38-this.turnLoad*.33
  const load=abs(this.error)+.14*abs(brake)+.09*abs(tilt)
  this.land=min(1.42,this.impact*(.72+.18*hypot(dx,dz)/3+.16*abs(this.flip)+load))
  this.impulse=-this.land*(wet?2.5:3.3)
  this.swayV+=clamp(-tilt*4.5-this.lead*.58,-5,5)*this.land
  // Feet take the braking impulse. Transfer remaining pitch to the torso.
  this.bend+=this.error
  this.bendV+=clamp(.45*this.momentum-1.7*this.forward-2*brake-1.45,-6,4)*this.land
  this.speed=this.flip=this.angle=this.fold=this.momentum=this.spot=0
 }
 update(dt,ground,yaw,x,z,dx=0,dz=0,wet=false){
  const before=this.heading
  if(this.setHeading!==undefined)this.target=this.setHeading
  else if(this.vault)this.target=this.vault.heading
  else if(this.run)this.target=this.run.heading
  else if(this.cast&&this.cast.f<90)this.target=this.cast.heading
  else if(this.web&&this.web.f<(this.web.variant===2?97:81))this.target=this.web.landing??this.web.heading
  else if(!this.free)this.target=yaw
  else if(hypot(x,z)>.1)this.target=yaw+atan2(-x,-z)
  if(this.air||this.arc){
   // The reference pose owns twists. Do not add joystick yaw over a flip.
   this.target=this.heading;this.yawSpeed=0
  }else face(this,dt)
  const turn=this.heading-before
  this.lastX=dx;this.lastZ=dz
  const c=cos(this.heading),s=sin(this.heading)
  this.side=(dx*c-dz*s)/3
  this.forward=(-dx*s-dz*c)/3
  this.landed=false
  if(this.air)this.turnLoad=this.turnLoad*exp(-4*dt)+atan2(sin(turn),cos(turn))
  const n=max(1,Math.ceil(dt*240)),step=dt/n
  for(let j=0;j<n;j++){
   this.land*=exp(-8*step)
   this.compression+=(this.land-this.compression)*(1-exp(-26*step))
   if(this.air){
    const h=min(step,this.remaining())
    // Stretch the rotation clock to the current ballistic touchdown.
    if(this.flip){
     const tick=this.clock*Math.min(1,h/Math.max(.000001,this.remaining()))
     this.rotate(tick);this.clock-=tick
    }
    this.age+=h
    this.y+=h*(this.speed-G*h/2)
    this.speed-=G*h
    this.lift=max(0,this.y-ground)
    if(this.lift<1e-8&&this.speed<=0){this.y=ground;this.contact(dx,dz,wet)}
   }
   const absorbed=this.impulse*(1-exp(-44*step))
   this.impulse-=absorbed
   this.sinkV+=absorbed
   this.sinkV+=(-198*this.sink-23*this.sinkV)*step
   this.sink+=this.sinkV*step
   this.bendV+=(-118*this.bend-14*this.bendV)*step
   this.bend+=this.bendV*step
   this.swayV+=(-95*this.sway-11*this.swayV)*step
   this.sway+=this.swayV*step
  }
  this.recovery+=dt
  const rise=clamp(this.recovery/.155,0,1),fall=clamp((.69-this.recovery)/.41,0,1)
  this.brace=this.unstable*rise*rise*(3-2*rise)*fall*fall*(3-2*fall)
  this.prep+=((this.air?0:this.charge)-this.prep)*(1-exp(-18*dt))
  this.tuck+=(min(1,this.lift*2.5)-this.tuck)*(1-exp(-15*dt))
 }
}
