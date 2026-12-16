'use strict'
const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d'),video=$('video'),feed=$('#feed'),panel=$('section'),go=$('#go'),notice=$('#notice'),modes=[...document.querySelectorAll('nav button')]
let W,H,mode=0,state,stream,tracker,version=0,lastVideo=-1,sample=0,seen=-Infinity,center=.5,stable=[],x=.5,target=.5,clock=0,points=0,hp=3,chain=0,shield=0,next=0,items=[],sparks=[],count=0,best=0,audio
try{best=+localStorage.orbitBest||0}catch{}
const clamp=v=>Math.max(.065,Math.min(.935,v)),rand=Math.random
function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight
 const d=Math.min(devicePixelRatio,2)
 canvas.width=W*d;canvas.height=H*d;c.setTransform(d,0,0,d,0,0)
}
resize();window.onresize=resize
function tone(f,d=.12){
 if(!audio)return
 let o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=f;g.gain.value=.07;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d)
 o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d)
}
function stop(){
 version++
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null
 tracker?.close();tracker=null;feed.hidden=true;seen=-Infinity;lastVideo=-1
}
function dialog(title,copy,label,action,note=''){
 panel.hidden=false;$('h2').textContent=title;$('p').textContent=copy;go.textContent=label;go.onclick=action;go.hidden=!label
 $('aside').textContent=note;$('aside').hidden=!note;notice.textContent=''
 $('h1').hidden=$('nav').hidden=state!=='menu';$('#back').hidden=state==='menu'
 $('header').hidden=$('footer').hidden=true
}
function menu(){
 stop();state='menu';x=target=.5;items=[];sparks=[];shield=0
 modes.forEach((b,i)=>{b.classList.toggle('selected',i===mode);b.setAttribute('aria-pressed',i===mode)})
 dialog('',['Move your head left and right to steer.','Lean left and right with both shoulders in view.','Slide a finger anywhere to steer.'][mode]+' Catch aqua gems and dodge red rocks for 60 seconds.',mode===2?'Play with touch':'Enable camera',start,mode===2?'Best score · '+best:'Front camera · Processed on this device')
}
modes.forEach((b,i)=>b.onclick=()=>{mode=i;menu()});$('#back').onclick=menu
function failure(message){
 stop();state='error';dialog('Camera unavailable',message,'Play with touch',()=>{mode=2;start()})
}
async function start(resume=false){
 try{audio??=new AudioContext();audio.resume()}catch{}
 if(resume!==true){clock=points=chain=shield=0;next=.35;hp=3;items=[];sparks=[];x=target=.5}
 if(mode===2)return countdown()
 if(!navigator.mediaDevices?.getUserMedia)return failure('Open the hosted game in Safari over HTTPS to use the camera.')
 state='loading';dialog('Connecting','Allow front camera access in Safari.','','')
 const id=++version
 try{
 const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false})
 if(id!==version)return s.getTracks().forEach(t=>t.stop())
 stream=s;video.srcObject=s;feed.hidden=false;feed.className=''
 await video.play()
 if(id!==version)return
 $('p').textContent='Loading motion tracking…'
 const {FilesetResolver,FaceDetector,PoseLandmarker}=await import('./vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks('./wasm')
 if(id!==version)return
 const opts={baseOptions:{modelAssetPath:mode?'./pose.task':'./face.tflite'},runningMode:'VIDEO'}
 const model=await (mode?PoseLandmarker:FaceDetector).createFromOptions(files,opts)
 if(id!==version)return model.close()
 tracker=model;calibrate()
 }catch(e){if(id===version)failure(stream?'Tracking failed to load. Check your connection and reload the page.':'Allow camera access in Safari and close other apps using the camera.')}
}
function calibrate(){
 state='setup';video.play().catch(()=>{});stable=[];feed.className='';feed.hidden=false
 dialog('Find your center',mode?'Prop your phone upright. Keep your head and both shoulders in frame.':'Prop your phone upright and face it straight on. Keep your whole face in frame.','','','Hold still to start automatically')
}
function countdown(){
 panel.hidden=true;$('h1').hidden=true;$('header').hidden=$('footer').hidden=false;feed.className='mini';feed.hidden=mode===2
 state='count';count=3;hud()
}
function detect(now){
 if(!tracker||!['play','setup','count','lost'].includes(state))return
 if(stream.getVideoTracks()[0].readyState==='ended')return failure('Camera disconnected. Return to the menu to reconnect.')
 if(now-sample<(mode?80:50)||video.readyState<2||lastVideo===video.currentTime)return
 sample=now;lastVideo=video.currentTime
 let pos
 if(mode){
 const p=tracker.detectForVideo(video,now).landmarks[0]
 if(p&&[11,12].every(i=>p[i].visibility>.55&&p[i].x>0&&p[i].x<1&&p[i].y<1))pos=(p[11].x+p[12].x)/2
 }else{
 const box=tracker.detectForVideo(video,now).detections[0]?.boundingBox
 if(box)pos=(box.originX+box.width/2)/video.videoWidth
 }
 if(state==='setup'){
 if(pos==null||Math.abs(pos-.5)>.14){stable=[];$('aside').textContent=pos==null?(mode?'Looking for both shoulders…':'Looking for your face…'):'Move toward the center line';return}
 if(stable.length&&Math.abs(pos-stable[0].pos)>.04)stable=[]
 stable.push({pos,now})
 const t=now-stable[0].now
 $('aside').textContent='Hold still · '+Math.min(100,Math.floor(t/12))+'%'
 if(t<1200||stable.length<5)return
 center=stable.reduce((sum,a)=>sum+a.pos,0)/stable.length;countdown()
 }
 if(pos==null)return
 seen=now;target=clamp(.5+(center-pos)*(mode?3.5:2.65))
 if(state==='lost')countdown()
}
function pause(){
 if(!['play','lost','count'].includes(state))return
 state='paused';feed.hidden=true;dialog('Paused','Score '+points+'  ·  '+Math.ceil(60-clock)+' seconds left',mode===2?'Resume':'Recenter & resume',mode===2?countdown:calibrate)
}
$('#pause').onclick=pause
document.onvisibilitychange=()=>{if(document.hidden){if(['loading','setup'].includes(state))menu();else pause();if(state==='paused'&&mode!==2){stop();go.onclick=()=>start(true);go.textContent='Reconnect & resume'}}}
window.onpagehide=menu
function steer(e){if(mode===2&&['play','count'].includes(state))target=clamp((e.clientX-canvas.getBoundingClientRect().left)/W)}
window.onpointerdown=steer;window.onpointermove=e=>{if(e.buttons)steer(e)}
function hud(){
 $('#score').textContent=String(points).padStart(5,'0');$('#time').textContent=Math.ceil(60-clock)+'s';$('#life').textContent='♥'.repeat(hp)
 $('#combo').textContent='×'+mult();$('#signal').textContent=['FACE','BODY','TOUCH'][mode]
}
function mult(){return Math.min(5,1+Math.floor(chain/4))}
function finish(){
 stop();state='end';best=Math.max(best,points);try{localStorage.orbitBest=best}catch{}
 dialog(hp?'Orbit complete':'Ship down',points+' points · Best '+best+' · '+Math.floor(clock)+'s survived','Fly again',start)
 tone(hp?880:100,.55)
}
function update(dt,now){
 if(!['play','count','lost'].includes(state))return
 if(mode!==2&&now-seen>550){state='lost';notice.textContent=mode?'Show both shoulders':'Face the camera';return}
 x+=(target-x)*(1-Math.exp(-dt*15))
 if(state==='count'){
 notice.textContent=Math.ceil(count);count-=dt
 if(count<=0){state='play';notice.textContent='';tone(600)}
 return
 }
 clock=Math.min(60,clock+dt);shield=Math.max(0,shield-dt)
 if(clock>=next){
 let lane=Math.floor(rand()*5),bad=(lane+1+Math.floor(rand()*4))%5
 items.push({x:.1+lane*.2,y:-.05,gem:true},{x:.1+bad*.2,y:-.05})
 if(clock>25)items.push({x:.1+((bad+1)%5===lane?(bad+2)%5:(bad+1)%5)*.2,y:-.05})
 next+=1.05-clock*.007
 }
 for(let a of items){
 a.y+=dt*(.39+clock*.004)
 if(Math.hypot((x-a.x)*W,(.78-a.y)*H)<(a.gem?36:25)){
 a.dead=true
 if(a.gem){points+=10*mult();chain++;tone(520+chain%8*55)}
 else if(!shield){hp--;chain=0;shield=1.35;tone(90,.3)}
 for(let j=0;j<15;j++)sparks.push({x:a.x*W,y:a.y*H,vx:rand()*300-150,vy:rand()*300-150,t:.4,gem:a.gem})
 }else if(a.y>.85&&a.gem){chain=0;a.dead=true}
 }
 items=items.filter(a=>!a.dead&&a.y<1.1)
 sparks=sparks.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;return (p.t-=dt)>0})
 hud();if(!hp||clock===60)finish()
}
menu()
const stars=Array.from({length:145},()=>[rand(),rand(),rand()]),mint='#78ffed'
function poly(color,...p){
 c.fillStyle=color;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()
}
function oval(color,x,y,r,h=r){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fill()
}
function planet(home){
 c.save();c.translate(home?W*.49:W*.86,home?Math.min(H*.425,$('section').offsetTop*.69):H*.27)
 c.rotate(-.28);let r=Math.min(W*.239,H*.102)
 if(!home)c.globalAlpha=.23
 let g=c.createLinearGradient(0,-r,0,r)
 g.addColorStop(0,'#ffbb83');g.addColorStop(.4,'#f466a1');g.addColorStop(1,'#5832af')
 c.shadowColor='#f763d9';c.shadowBlur=35;oval(g,0,0,r);c.shadowBlur=0
 c.save();c.clip()
 for(let i=-6;i<9;i++)oval('#50117c33',0,i*r*.13,r*1.1,r*(i%3===0?.06:.022))
 c.restore()
 for(let j=0;j<3;j++){
 c.beginPath();c.ellipse(0,0,r*(1.77+j*.14),r*(.27+j*.045),0,-.99,Math.PI+.99)
 c.strokeStyle=['#ffb88d','#ffe4c8','#ff94db'][j];c.lineWidth=[6,2,1][j];c.stroke()
 }
 c.restore()
}
function ship(t,home){
 c.save();c.translate(x*W,home?Math.min(H*.44,$('section').offsetTop*.71):H*.78)
 c.rotate(home?.43:(target-x)*.65)
 const k=home?1.55:1;c.scale(k,k)
 if(shield&&Math.sin(t*35)<0)c.globalAlpha=.45
 c.shadowColor=mint;c.shadowBlur=12
 poly('#44e9ff',-7,11,0,33+Math.sin(t*42)*5,7,11);c.shadowBlur=0
 poly('white',-4,12,0,26,4,12)
 for(let i of [-1,1]){
 c.save();c.scale(i,1)
 poly('#211750',0,-31,24,21,8,16,0,20)
 poly('#b0baff',0,-26,21,17,6,10)
 poly('#674cb6',6,-4,17,14,5,9)
 poly('#fff',0,-30,8,12,0,16)
 poly('#ff6090',13,2,22,17,17,15)
 c.restore()
 }
 oval('#161841',0,-5,5,10);oval(mint,0,-7,3,6);c.restore()
}
function draw(t){
 c.clearRect(0,0,W,H)
 const home=state==='menu'
 for(let [u,v,s] of stars){
 let y=(v+t*.018*(1+3*s))%1*H
 c.fillStyle=s>.8?'#ffffffaa':'#babcff88';c.fillRect(u*W,y,1+s,1+s*(state==='play'?5:1))
 }
 planet(home)
 if(home){ship(t,true);return}
 if(['loading','setup','error','end'].includes(state))return
 c.fillStyle='#a6adff25'
 for(let j=1;j<5;j++)c.fillRect(W*j/5,H*.1,1,H*.74)
 for(let a of items){
 c.save();c.translate(a.x*W,a.y*H)
 c.shadowBlur=14;c.shadowColor=a.gem?mint:'#ff4235'
 if(a.gem){
 poly(mint,0,-18,13,0,0,18,-13,0);c.shadowBlur=0
 poly('#008fab',-11,0,0,15,10,0);poly('white',0,-16,0,0,-11,0)
 }else{
 c.rotate(t*1.6+a.x*19)
 poly('#ff6c57',-18,-5,-11,-17,8,-18,18,-5,15,12,-1,19,-15,11);c.shadowBlur=0
 poly('#ae2547',-14,-4,-8,-14,7,-12,14,-4,11,10,0,15,-11,8)
 oval('#621d43',-5,-5,5);oval('#651942',6,5,4);oval('#ffad69',3,-14,5,2)
 }
 c.restore()
 }
 for(let p of sparks){c.fillStyle=p.gem?mint:'#ff8063';c.fillRect(p.x,p.y,p.t*10,p.t*10)}
 ship(t,false)
}
let prev=performance.now()
function frame(now){
 try{detect(now)}catch(e){console.error(e);failure('Tracking stopped. Reload Safari to try again.')}
 update(Math.min(.075,(now-prev)/1000),now);prev=now;draw(now/1000);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
