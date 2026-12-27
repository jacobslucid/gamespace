import {Vector3,Quaternion} from './three.js'
import {plant} from './vault.js'
import {top} from './course.js'
const {max,min,sin,cos,abs,hypot}=Math
const ease=x=>(x=max(0,min(1,x)),x*x*(3-2*x))
const up=new Vector3(0,1,0),hip=new Vector3(),rot=new Quaternion(),flat=new Quaternion()
// A support contact lives in world space. The free leg is still driven by the
// reference pose. A roll uses the original shoulder transfer instead.
export function supportFoot(body,sides){
 const anchor=new Vector3(),target=new Vector3()
 let age=1,side,heading,stance,lead,dir,release
 return function(c,p,h,dt,reset){
  if(reset){age=1;return}
  const plan=c.landing
  const arrival=plan?.contact
  const approach=plan&&!arrival&&plan.left>0&&plan.left<.115
  if(approach||arrival){
   age=approach?-plan.left:0
   heading=plan.yaw
   dir=plan.dir
   const stride=dir===2||dir===4
   side=sides.find(s=>s.i===plan.lead)
   lead=side.i
   stance=stride?.134:.165
   const width=lead*stance
   const reach=min(.17,plan.speed*.052)*(stride?1:.76)
   const x=p.x+width*cos(heading),z=p.z-width*sin(heading)
   anchor.set(x+plan.x*reach,h+.094,z+plan.z*reach)
   if(!approach&&abs(top(anchor.x,anchor.z)-h)>.03)anchor.set(x,h+.094,z)
   if(!approach&&abs(top(anchor.x,anchor.z)-h)>.03){age=1;return}
   release=stride?.125:.112
   flat.setFromAxisAngle(up,heading-lead*.055)
   // Hand the same plant back to the normal gait as the pose fades out.
   if(approach){
    anchor.y+=c.lift+min(.11,plan.left*.94)
   }else{
    side.x=anchor.x;side.z=anchor.z;side.y=h;side.lift=0;side.angle=heading
   }
  }else age+=dt
  // Keep contact through the next set, releasing into toe-off. Never
  // drag the planted ankle around a pivot or pin the kicking leg.
  if(c.planted&&side&&age>=0&&age<=release+.06&&cos(heading-c.heading)>.8&&
    (!c.web||c.web.f>=77||lead===1||c.web.variant===3)){
   release=max(release,age)
  }
  if(age>release+.06||!approach&&(age<0||c.air&&c.age>.06||abs(anchor.y-h-.094)>.035))return
  target.copy(anchor)
  const leaving=c.air&&!approach
  if(leaving)target.y+=c.lift
  const {thigh,shin,boot}=side
  const drift=hypot(p.x-anchor.x,p.z-anchor.z)
  const toe=c.web&&c.web.f<65?1-ease((c.web.f-62)/3):1
  // Wait for the pelvis to come upright before reaching for the floor.
  // Otherwise the knee solver can pull through the tuck on a short arc.
  const upright=approach?ease((1-2*(body.quaternion.x**2+body.quaternion.z**2)-.25)/.65):1
  const w=upright*toe*(leaving?1-ease(c.age/.06):1)*ease(1+age/.115)*(1-ease((age-release)/.06))*(1-ease((drift-.27)/.16))
  if(!w)return
  const load=1-min(1,c.unstable)
  const knee=dir===1?.055:dir===4?.032:.041
  const lift=ease(age/.065)*(1-ease((age-.07)/.11))*w*load
  body.position.y-=lift*knee
  // Keep the leg within anatomical reach even at the instant of impact.
  hip.copy(thigh.position).applyQuaternion(body.quaternion).add(body.position)
  const d2=(hip.x-anchor.x)**2+(hip.z-anchor.z)**2
  const excess=hip.y-target.y-Math.sqrt(max(0,.848**2-d2))
  body.position.y-=w*min(.072,max(0,excess))
  plant(thigh,shin,target,w,true)
  rot.copy(body.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(flat)
  boot.quaternion.slerp(rot,w)
 }
}
