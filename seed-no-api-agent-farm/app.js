/* SEED — autonomous tiny farm. All logic runs in the browser, with no API keys. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('farmCanvas');
  const ctx = canvas.getContext('2d');
  const STORAGE = 'seed-ai-farmer-v1';
  const WORKER_DEFS = [
    { id:'terra', name:'Terra', title:'SOIL SPECIALIST', field:'soil', icon:'⌁', color:'#dab882', effect:32, work:2.9, speed:128 },
    { id:'dew', name:'Dew', title:'WATER KEEPER', field:'water', icon:'◈', color:'#83cfdd', effect:40, work:2.6, speed:136 },
    { id:'sol', name:'Sol', title:'LIGHT TENDER', field:'light', icon:'☀', color:'#f1da88', effect:31, work:2.9, speed:130 },
    { id:'sage', name:'Sage', title:'LEARNING COACH', field:'knowledge', icon:'✧', color:'#c5adf2', effect:40, work:3.5, speed:142 },
  ];
  const RECIPES = {
    ai: {
      explorer:{name:'EXPLORER',color:'#85d6d2',icon:'✦',shape:'star',desc:'Learns through curiosity, observation, and trying new routes.',needs:{water:52,soil:50,light:75,knowledge:66},rate:1.10,keywords:['explore','discover','scout','adventure','curious','world','travel','search','wander']},
      creator:{name:'CREATOR',color:'#dfa9dd',icon:'✳',shape:'flower',desc:'Grows imagination, experiments, and unusual ideas.',needs:{water:62,soil:56,light:73,knowledge:75},rate:1.02,keywords:['artist','art','draw','design','music','create','creative','imagine','story','invent','paint']},
      builder:{name:'BUILDER',color:'#edc183',icon:'⬡',shape:'hex',desc:'Learns to make structures, tools and useful systems.',needs:{water:55,soil:80,light:57,knowledge:69},rate:1.05,keywords:['build','architect','construct','engineer','craft','tool','house','code','program']},
      guardian:{name:'GUARDIAN',color:'#a8dc9c',icon:'♡',shape:'ring',desc:'Develops teamwork, kindness, and protective instincts.',needs:{water:72,soil:67,light:58,knowledge:64},rate:1.07,keywords:['care','help','protect','heal','support','friend','social','kind','guard','teach','empathy']},
      mover:{name:'MOVER',color:'#ffa590',icon:'➶',shape:'star',desc:'Learns navigation, balance, obstacles, and movement.',needs:{water:71,soil:60,light:77,knowledge:60},rate:1.15,keywords:['parkour','movement','move','motion','jump','run','body','navigate','dance','agility','athlete']},
      analyst:{name:'ANALYST',color:'#b4b9f3',icon:'◈',shape:'diamond',desc:'Learns to recognize patterns, reason and solve problems.',needs:{water:49,soil:61,light:56,knowledge:89},rate:.94,keywords:['analyze','logic','think','math','science','plan','reason','puzzle','research','strategy','intelligent']}
    },
    nature: {
      sunflower:{name:'SUNFLOWER',color:'#eec96c',icon:'✿',shape:'flower',desc:'A bright flower that thrives on sunlight and regular water.',needs:{water:61,soil:62,light:86,knowledge:0},rate:1.33,keywords:['sunflower','sun flower','daisy','marigold','flower']},
      tomato:{name:'TOMATO',color:'#e99276',icon:'●',shape:'fruit',desc:'A hungry fruiting vine that wants rich soil, water and sun.',needs:{water:83,soil:81,light:72,knowledge:0},rate:1.18,keywords:['tomato','pepper','vegetable','corn','cucumber']},
      mushroom:{name:'MUSHROOM',color:'#cdb2c7',icon:'◕',shape:'mushroom',desc:'Prefers moist soil and gentle, indirect light.',needs:{water:88,soil:72,light:26,knowledge:0},rate:1.28,keywords:['mushroom','fungus','fungi','mycelium']},
      herb:{name:'HERB',color:'#9be3a3',icon:'❋',shape:'herb',desc:'A fragrant, leafy plant that prefers balanced conditions.',needs:{water:66,soil:63,light:62,knowledge:0},rate:1.48,keywords:['basil','mint','rosemary','sage','parsley','herb','cilantro']},
      berry:{name:'BERRY',color:'#ed9db4',icon:'❀',shape:'fruit',desc:'A little berry bush that needs patient attention.',needs:{water:74,soil:70,light:73,knowledge:0},rate:1.22,keywords:['strawberry','berry','blueberry','raspberry','fruit']},
      tree:{name:'TREE',color:'#a6d287',icon:'♣',shape:'tree',desc:'A slow-growing tree with strong roots and a long life.',needs:{water:64,soil:85,light:66,knowledge:0},rate:.82,keywords:['tree','oak','pine','maple','apple','forest','sapling']}
    }
  };
  const PRESETS={ai:['Explorer AI','Creative artist','Parkour AI','Helpful guardian'],nature:['Sunflower','Tomato','Basil','Mushroom']};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const hexToRgb=hex=>{const n=parseInt(hex.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]};
  const rgba=(hex,a)=>{const [r,g,b]=hexToRgb(hex);return `rgba(${r},${g},${b},${a})`};
  const seedHash=s=>{let h=2166136261;for(const c of s.toLowerCase()){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0};
  const names={soil:'Soil',water:'Water',light:'Light',knowledge:'Learning'};
  const fieldIcons={soil:'⌁',water:'◈',light:'☀',knowledge:'✧'};
  let state, selected=null, selectedAIId=null, lastAIResult='', collectionStamp='', mode='ai', predicted=null, play=true, rate=1;
  let W=1040,H=610,isMobile=false,scale=1,offX=0,offY=0,cssWidth=0,cssHeight=0;
  let last=0,uiTimer=0,autosaveTimer=0,cosmeticTime=0,toastTimeout;

  function makeRecipe(name,kind){
    name=(name||'').trim().slice(0,70)|| (kind==='ai'?'Explorer intelligence':'Sunflower');
    const normalized=name.toLowerCase();
    const all=RECIPES[kind];
    const match=Object.entries(all).find(([,r])=>r.keywords.some(k=>normalized.includes(k)));
    let key=match?.[0];
    if(!key){const keys=Object.keys(all);key=keys[seedHash(name)%keys.length]}
    const base=all[key], custom=!match, variation=custom?Math.round((seedHash(name+'soil')%13)-6):0;
    const needs=Object.fromEntries(Object.entries(base.needs).map(([k,v])=>[k,k==='knowledge'&&kind==='nature'?0:clamp(v+variation,10,93)]));
    return{label:name,kind,family:key,familyName:base.name,shape:base.shape,color:base.color,icon:base.icon,desc:custom?`${base.desc} This custom seed gets its own variation of the growing plan.`:base.desc,needs,rate:base.rate};
  }
  function getPositions(){
    if(isMobile){return Array.from({length:8},(_,i)=>({x:i%2===0?203:537,y:205+Math.floor(i/2)*199}));}
    return Array.from({length:8},(_,i)=>({x:165+(i%4)*238,y:215+Math.floor(i/4)*243}));
  }
  function barnPos(){return isMobile?{x:109,y:73}:{x:83,y:81}}
  function createPlot(recipe,growth=0){return{status:growth>=100?'ready':'growing',recipe,growth,water:43+(seedHash(recipe.label)%12),soil:46+(seedHash(recipe.label+'soil')%15),light:53+(seedHash(recipe.label+'sun')%15),knowledge:recipe.kind==='ai'?21:0,lastAction:'Workers are assessing the seed.',worked:0,age:0};}
  function initWorker(def,i){const b=barnPos();return{id:def.id,x:b.x+30+i*22,y:b.y+68,task:null,working:0,activity:'Looking for seeds',phase:i*1.8};}
  function resetFarm(){
    const slots=Array(8).fill(null);
    slots[1]=createPlot(makeRecipe('Sunflower','nature'),42);
    slots[5]=createPlot(makeRecipe('Explorer AI','ai'),14);
    state={version:2,time:0,planted:2,harvested:0,slots,queue:[],collection:[],creatures:[],workers:WORKER_DEFS.map(initWorker),farmer:{x:barnPos().x+40,y:barnPos().y+68,activity:'Watching over the field',task:null},events:[]};
    selected=5;selectedAIId=null;lastAIResult='';collectionStamp='';$('workbench').hidden=true; play=true;rate=1;
    logEvent('Welcome to your growing laboratory.','✳');
    logEvent('Your farmer has planted a sunflower and an Explorer AI.','✦');
    logEvent('Four specialist workers are ready for their next task.','◈');
    syncControls();persist();renderUI();
  }
  function logEvent(message,icon='✳') {state.events.unshift({message,icon,time:state.time});state.events=state.events.slice(0,12)}
  function persist(){try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch(e){ /* Safari private mode may block local storage */ }}
  function restore(){
    try{
      const parsed=JSON.parse(localStorage.getItem(STORAGE)||'null');
      if(!parsed||![1,2].includes(parsed.version)||!Array.isArray(parsed.slots)||parsed.slots.length!==8||!Array.isArray(parsed.workers)||parsed.workers.length!==4)return false;
      state=parsed;
      if(!Array.isArray(state.queue))state.queue=[];
      if(!Array.isArray(state.creatures))state.creatures=[];
      if(!Array.isArray(state.collection)){
        // Preserve AI creatures grown in older saves by promoting them into usable profiles.
        state.collection=state.creatures.filter(c=>c?.recipe?.kind==='ai').map((c,i)=>{
          const id=`legacy-${seedHash(c.recipe.label+'-'+i).toString(36)}`;
          c.aiId=id;
          return{id,recipe:c.recipe,born:Math.max(0,state.time-60),jobs:0,lessons:[]};
        });
      }
      state.collection.forEach(ai=>{if(!Array.isArray(ai.lessons))ai.lessons=[];if(!Number.isFinite(ai.jobs))ai.jobs=0});
      state.version=2;
      if(!Array.isArray(state.events))state.events=[];
      if(!state.farmer)state.farmer={...barnPos(),task:null};
      state.workers.forEach((w,i)=>{if(!w||typeof w!=='object')state.workers[i]=initWorker(WORKER_DEFS[i],i)});
      selected=state.slots.findIndex(p=>p?.status==='growing');
      if(selected<0)selected=null;
      return true;
    } catch(e){return false}
  }
  function move(a,target,dt,speed){
    const dx=target.x-a.x,dy=target.y-a.y,d=Math.hypot(dx,dy);
    if(d<=speed*dt||d<2){a.x=target.x;a.y=target.y;return true}
    a.x+=dx/d*speed*dt;a.y+=dy/d*speed*dt;return false;
  }
  function chooseJob(worker,def){
    let best=null,score=8;
    const spots=getPositions();
    for(let i=0;i<8;i++){
      const p=state.slots[i];if(!p||p.status!=='growing')continue;
      const difference=p.recipe.needs[def.field]-p[def.field];
      // The light worker can either add light or give shade (important for mushrooms).
      const deficit=def.field==='light'?Math.abs(difference):difference;
      const distance=Math.hypot(worker.x-spots[i].x,worker.y-spots[i].y);
      const urgency=deficit+Math.max(0,70-p.growth)*.045-distance*.009;
      if(deficit>8&&urgency>score){score=urgency;best=i}
    }
    if(best!==null){worker.task=best;worker.working=0;worker.activity=`Heading to plot ${String(best+1).padStart(2,'0')}`;}
    else {worker.task=null;worker.activity='Checking the fields';}
  }
  function updateWorkers(dt){
    const spots=getPositions();
    for(let i=0;i<state.workers.length;i++){
      const worker=state.workers[i], def=WORKER_DEFS[i];
      if(worker.task!==null&&worker.task!==undefined){
        const target=state.slots[worker.task],location=spots[worker.task];
        if(!target||target.status!=='growing'){worker.task=null;worker.working=0;continue}
        const point={x:location.x-62+(i%2)*120,y:location.y+57};
        if(move(worker,point,dt,def.speed)){
          worker.activity=`${def.id==='sage'?'Training':'Tending'} ${target.recipe.label.slice(0,20)}`;
          worker.working+=dt;
          if(worker.working>=def.work){
            const change=def.field==='light'&&target.light>target.recipe.needs.light?-def.effect:def.effect;
            target[def.field]=clamp(target[def.field]+change,0,100);
            target.lastAction=`${def.name} ${def.id==='sage'?'trained':def.id==='dew'?'watered':def.id==='sol'?'adjusted the light for':'restored the soil for'} this seed.`;
            target.worked++;
            worker.task=null;worker.working=0;
            if(target.worked%5===1&&Math.random()<.32)logEvent(`${def.name} helped ${target.recipe.label.slice(0,26)} grow.`,def.icon);
          }
        }
      }else {
        const home=barnPos(),pt={x:home.x+26+i*31,y:home.y+67};
        if(move(worker,pt,dt,def.speed*.45))worker.activity='Watching the fields';
        worker.phase=(worker.phase||0)+dt;
        if(worker.phase>1.1){worker.phase=0;chooseJob(worker,def)}
      }
    }
  }
  function updateFarmer(dt){
    const f=state.farmer;
    if(!f.task && state.queue.length) {f.task=state.queue.shift();f.activity='Carrying a new seed';}
    if(f.task){
      const item=f.task, pos=getPositions()[item.slot];
      if(move(f,{x:pos.x-10,y:pos.y+69},dt,160)){
        state.slots[item.slot]=createPlot(item.recipe);
        f.task=null;f.activity='Seed safely planted';
        state.planted++;
        selected=item.slot;
        logEvent(`Farmer planted “${item.recipe.label.slice(0,36)}” in plot ${String(item.slot+1).padStart(2,'0')}.`,item.recipe.icon);
        renderUI();
      }
    }else{const b=barnPos();move(f,{x:b.x+39,y:b.y+67},dt,78);if(!state.queue.length)f.activity='Planning the next crop';}
  }
  function growthQuality(p){
    const fields=p.recipe.kind==='ai'?['water','soil','light','knowledge']:['water','soil','light'];
    const vals=fields.map(field=>{
      const target=p.recipe.needs[field],actual=p[field];
      const diff=Math.abs(actual-target);return clamp(1.16-diff/75,.14,1.16)
    });
    return vals.reduce((a,b)=>a+b,0)/vals.length;
  }
  function updatePlots(dt){
    for(let i=0;i<8;i++){
      const p=state.slots[i];if(!p||p.status!=='growing')continue;
      p.age+=dt;
      p.water=clamp(p.water-dt*.39,0,100);
      p.soil=clamp(p.soil-dt*.19,0,100);
      p.light=clamp(p.light+(58-p.light)*dt*.018,0,100);
      if(p.recipe.kind==='ai')p.knowledge=clamp(p.knowledge-dt*.16,0,100);
      // Different requirements affect growth. Very poor conditions dramatically slow progress.
      const quality=growthQuality(p);
      p.growth=clamp(p.growth+dt*p.recipe.rate*quality,0,100);
      if(p.growth>=100){p.status='ready';p.growth=100;p.lastAction=p.recipe.kind==='ai'?'A new intelligence is ready to explore.':'The crop is ready to harvest.';logEvent(`${p.recipe.label.slice(0,30)} has fully grown!`,p.recipe.icon);}
    }
  }
  function updateCreatures(dt){
    for(const c of state.creatures){
      c.phase+=dt;
      const pace={explorer:23,creator:14,builder:9,guardian:12,mover:30,analyst:8}[c.recipe.family]||12;
      c.x=clamp(c.x+Math.cos(c.direction)*dt*pace,33,W-33);
      c.y=clamp(c.y+Math.sin(c.direction)*dt*pace,50,H-33);
      if(c.phase>2.9){c.phase=0;c.direction+=((seedHash(c.recipe.label+Math.floor(state.time))%180)-90)/95;}
      if(c.x<=33||c.x>=W-33||c.y<=50||c.y>=H-33)c.direction+=Math.PI;
    }
  }
  function tick(dt){state.time+=dt;updateFarmer(dt);updateWorkers(dt);updatePlots(dt);updateCreatures(dt)}
  function findEmpty(){for(let i=0;i<8;i++)if(!state.slots[i])return i;return -1}
  function plant(){
    const slot=findEmpty();if(slot<0){notice('All 8 beds are full. Release a grown seed to make room.');return}
    const recipe=makeRecipe($('seedInput').value,mode);
    state.slots[slot]={status:'pending',recipe,growth:0,age:0};
    state.queue.push({slot,recipe});selected=slot;
    logEvent(`A new ${recipe.kind==='ai'?'AI':'nature'} seed was handed to the farmer.`,recipe.icon);
    notice(`Seed received! The farmer is walking to plot ${String(slot+1).padStart(2,'0')}.`);
    renderUI();persist();
    if(!play){play=true;syncControls();}
  }
  function release(){
    if(selected===null)return;
    const p=state.slots[selected];if(!p||p.status!=='ready')return;
    const kind=p.recipe.kind;
    if(kind==='ai'){
      const pos=getPositions()[selected];
      const ai={id:`ai-${Date.now().toString(36)}-${(state.harvested+1).toString(36)}`,recipe:p.recipe,born:state.time,jobs:0,lessons:[]};
      state.collection.push(ai);
      state.creatures.push({x:pos.x,y:pos.y-50,recipe:p.recipe,aiId:ai.id,direction:Math.random()*Math.PI*2,phase:0});
      if(state.creatures.length>18)state.creatures.shift();
    }
    state.harvested++;
    logEvent(kind==='ai'?`“${p.recipe.label.slice(0,32)}” awakened and joined the farm!`:`Harvested ${p.recipe.label.slice(0,32)}.`,p.recipe.icon);
    notice(kind==='ai'?'Your AI is ready! Opening its workbench.':'Harvest complete!');
    state.slots[selected]=null;selected=null;collectionStamp='';renderUI();persist();
    if(kind==='ai')openWorkbench(state.collection[state.collection.length-1].id);
  }
  function notice(s){const t=$('toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>t.classList.remove('show'),3000)}
  function syncControls(){ $('pauseBtn').textContent=play?'Ⅱ':'▶';$('pauseBtn').setAttribute('aria-label',play?'Pause farm':'Resume farm');$('speedBtn').textContent=`${rate}×`;}
  function setMode(next){mode=next;
    for(const b of document.querySelectorAll('.seed-kind-btn')){const a=b.dataset.kind===mode;b.classList.toggle('active',a);b.setAttribute('aria-selected',String(a))}
    $('seedInputLabel').textContent=mode==='ai'?'WHAT SHOULD THIS AI BECOME?':'WHAT SHOULD THE FARM GROW?';
    $('seedInput').placeholder=mode==='ai'?'e.g. An AI that learns parkour':'e.g. Strawberries';
    $('seedInput').value=mode==='ai'?'An AI that learns parkour':'Sunflower';
    const examples=$('seedExamples');examples.replaceChildren();
    for(const text of PRESETS[mode]){
      const b=document.createElement('button');b.type='button';b.className='seed-example';b.textContent=`+ ${text}`;
      b.addEventListener('click',()=>{$('seedInput').value=text;updatePreview()});examples.appendChild(b)
    }
    updatePreview();
  }
  function updatePreview(){predicted=makeRecipe($('seedInput').value,mode);
    $('previewTitle').textContent=predicted.label;
    $('previewFamily').textContent=predicted.familyName;
    $('previewDescription').textContent=predicted.desc;
    document.querySelector('.preview-icon').textContent=predicted.icon;
    const container=$('previewNeeds');container.replaceChildren();
    for(const key of ['water','soil','light','knowledge']){
      if(key==='knowledge'&&mode==='nature')continue;
      const b=document.createElement('span');b.className='need-tag';b.textContent=`${fieldIcons[key]} ${names[key]} ${predicted.needs[key]}%`;container.appendChild(b)
    }
  }
  function stage(p){
    if(p.status==='pending')return 'AWAITING FARMER';
    if(p.status==='ready')return p.recipe.kind==='ai'?'AWAKENED':'READY TO HARVEST';
    if(p.growth<18)return 'GERMINATING';
    if(p.growth<45)return p.recipe.kind==='ai'?'FORMING INSTINCTS':'SPROUTING';
    if(p.growth<75)return p.recipe.kind==='ai'?'LEARNING':'GROWING';
    return p.recipe.kind==='ai'?'NEARLY AWAKE':'BLOOMING';
  }
  function renderUI(){
    $('statPlanted').textContent=state.planted;
    $('statGrowing').textContent=state.slots.filter(p=>p?.status==='growing'||p?.status==='pending').length;
    $('statHarvested').textContent=state.harvested;
    $('workerDoing').textContent=state.workers.length;
    renderCollection();
    const day=Math.floor(state.time/120)+1, hours=8+(state.time%120)/120*14;
    $('farmClock').textContent=`DAY ${String(day).padStart(2,'0')} · ${String(Math.floor(hours)).padStart(2,'0')}:${String(Math.floor((hours%1)*60)).padStart(2,'0')}`;
    const list=$('workerList');list.replaceChildren();
    state.workers.forEach((w,i)=>{
      const def=WORKER_DEFS[i],el=document.createElement('div');el.className='worker';
      const ava=document.createElement('div');ava.className='worker-avatar';ava.style.background=rgba(def.color,.1);ava.style.color=def.color;ava.textContent=def.icon;
      const info=document.createElement('div');info.className='worker-info';const name=document.createElement('strong');name.textContent=def.name;
      const title=document.createElement('em');title.textContent=def.title;name.append(title);
      const status=document.createElement('small');status.textContent=w.activity||'Looking for seeds';info.append(name,status);el.append(ava,info);list.append(el);
    });
    const events=$('eventList');events.replaceChildren();
    state.events.slice(0,5).forEach(ev=>{
      const row=document.createElement('div');row.className='event';
      const glyph=document.createElement('span');glyph.className='event-glyph';glyph.textContent=ev.icon;
      const copy=document.createElement('span');copy.className='event-copy';copy.textContent=ev.message;
      const time=document.createElement('small');time.textContent=ev.time===0?'START':`${Math.floor(ev.time)}s`;
      row.append(glyph,copy,time);events.append(row);
    });
    const p=selected!==null?state.slots[selected]:null;
    $('inspectorEmpty').hidden=!!p;$('inspectorDetails').hidden=!p;
    if(p){
      $('inspectorTitle').textContent=p.recipe.label;
      $('inspectorCategory').textContent=`PLOT ${String(selected+1).padStart(2,'0')} / ${p.recipe.kind==='ai'?'AI INTELLIGENCE':'NATURE'} / ${p.recipe.familyName}`;
      $('inspectorEmoji').textContent=p.recipe.icon;
      $('growthStage').textContent=stage(p);
      $('growthPercent').textContent=`${Math.floor(p.growth||0)}%`;
      $('growthFill').style.width=`${p.growth||0}%`;
      $('inspectorThought').textContent=p.status==='pending'?'Your farmer is bringing this seed to the field.':p.lastAction;
      const needs=$('inspectorNeeds');needs.replaceChildren();
      if(p.status!=='pending')for(const f of ['water','soil','light','knowledge']){
        if(f==='knowledge'&&p.recipe.kind==='nature')continue;
        const wrap=document.createElement('div');wrap.className='need-item';
        const line=document.createElement('div');line.className='need-top';
        const title=document.createElement('span');title.textContent=names[f];
        const val=document.createElement('strong');val.textContent=`${Math.round(p[f])}% / ${p.recipe.needs[f]}%`;
        line.append(title,val);
        const bar=document.createElement('div');bar.className='need-bar';
        const fill=document.createElement('div');fill.style.width=`${p[f]}%`;if(p[f]<p.recipe.needs[f]-22)fill.classList.add('low');
        bar.append(fill);wrap.append(line,bar);needs.append(wrap);
      }
      $('harvestBtn').hidden=p.status!=='ready';
      $('harvestBtn').textContent=p.recipe.kind==='ai'?'✦ Awaken & add to collection':'✿ Harvest grown seed';
    }
  }

  // AI Collection and the offline Workbench: useful task generators, not remote language models.
  function findSelectedAI(){return state.collection.find(ai=>ai.id===selectedAIId)||null}
  function renderCollection(){
    const items=state.collection;
    const signature=items.map(x=>`${x.id}:${x.jobs}:${x.lessons?.length||0}`).join('|')+' / '+selectedAIId;
    $('collectionCount').textContent=items.length;
    $('collectionPanelCount').textContent=`${items.length} GROWN`;
    if(signature===collectionStamp)return;
    collectionStamp=signature;
    const list=$('collectionList');list.replaceChildren();
    if(!items.length){const p=document.createElement('p');p.className='collection-empty';p.textContent='No awakened AIs yet. Grow an AI seed to 100%, then tap “Awaken & add to collection.”';list.append(p);return;}
    for(const ai of [...items].reverse()){
      const b=document.createElement('button');b.type='button';b.className='collected-ai';
      if(ai.id===selectedAIId)b.classList.add('chosen');
      const icon=document.createElement('span');icon.className='collected-icon';icon.style.color=ai.recipe.color;icon.style.background=rgba(ai.recipe.color,.13);icon.textContent=ai.recipe.icon;
      const txt=document.createElement('span');txt.className='collected-details';
      const title=document.createElement('strong');title.textContent=ai.recipe.label;
      const sub=document.createElement('small');sub.textContent=`${ai.recipe.familyName} · ${ai.jobs||0} tasks · ${ai.lessons?.length||0} lessons`;
      txt.append(title,sub);
      const arrow=document.createElement('span');arrow.className='collection-arrow';arrow.textContent='↗';
      b.append(icon,txt,arrow);b.addEventListener('click',()=>openWorkbench(ai.id));list.append(b);
    }
  }
  function exampleFor(family){return({
    explorer:'Help me explore new places to practice outdoor movement near my neighborhood.',
    creator:'Generate original ideas for a fun community movement event.',
    builder:'Plan a small website that showcases a local parkour class.',
    guardian:'Help me organize a welcoming beginner-friendly group session.',
    mover:'Create a safe beginner parkour session focused on balance and landing.',
    analyst:'Analyze these practice times in seconds: 42, 38, 40, 36, 34, 35.'
  })[family]||'Give me a practical plan for my project.'}
  function openWorkbench(id){
    const ai=state.collection.find(x=>x.id===id);
    if(!ai)return;
    selectedAIId=id;collectionStamp='';renderCollection();
    const r=ai.recipe;
    $('workbench').hidden=false;
    $('aiProfileIcon').textContent=r.icon;$('aiProfileIcon').style.color=r.color;$('aiProfileIcon').style.borderColor=rgba(r.color,.55);
    $('aiProfileFamily').textContent=`${r.familyName} / OFFLINE SKILL ENGINE`;
    $('aiProfileName').textContent=r.label;
    $('aiProfileDescription').textContent=`${r.desc} Speciality: ${specialty(r.family)}.`;
    $('aiTask').placeholder=exampleFor(r.family);
    $('aiTask').value='';
    $('aiResult').hidden=true;lastAIResult='';
    $('teachQuestion').value='';$('teachAnswer').value='';$('teachStatus').textContent='';
    updateAIProfile();
    $('workbench').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function specialty(f){return({
    explorer:'exploration checklists and research plans',creator:'creative idea generation',builder:'project plans and construction breakdowns',guardian:'supportive action plans',mover:'movement practice planning',analyst:'data summaries and structured analysis'
  })[f]||'practical planning'}
  function updateAIProfile(){
    const ai=findSelectedAI();if(!ai)return;
    $('aiProfileJobs').textContent=ai.jobs||0;
    $('aiProfileLessons').textContent=ai.lessons?.length||0;
    $('aiProfileDay').textContent=String(Math.floor((ai.born||0)/120)+1).padStart(2,'0');
  }
  const STOPWORDS=new Set('a an the is are to for and or do me i my you your in on of how what can with that it this into as by from please aI ai help about make create plan'.toLowerCase().split(' '));
  function words(t){return new Set((t.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(w=>w.length>2&&!STOPWORDS.has(w)))}
  function findLesson(ai,task){
    const query=words(task);let best=null,bestScore=0;
    for(const l of (ai.lessons||[])){
      const example=words(l.question),overlap=[...query].filter(w=>example.has(w)).length;
      if(!overlap)continue;
      const similarity=overlap/Math.max(query.size,example.size,1);
      if(similarity>bestScore){bestScore=similarity;best=l;}
    }
    return bestScore>=.43?best:null;
  }
  function simplifyTask(t){return (t.trim().replace(/\s+/g,' ')||'your project').slice(0,240)}
  function analyzeNumbers(t){
    const numbers=(t.match(/[-+]?\d+(?:\.\d+)?/g)||[]).map(Number).filter(Number.isFinite);
    if(numbers.length<2)return null;
    const sorted=[...numbers].sort((a,b)=>a-b),n=sorted.length;
    const mean=numbers.reduce((a,b)=>a+b,0)/n,mid=Math.floor(n/2),median=n%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
    const variance=numbers.reduce((a,b)=>a+(b-mean)**2,0)/n;
    const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-US');
    return `DATA SUMMARY\n\nObservations: ${n}\nMinimum: ${fmt(sorted[0])}\nMaximum: ${fmt(sorted[n-1])}\nRange: ${fmt(sorted[n-1]-sorted[0])}\nMean: ${fmt(mean)}\nMedian: ${fmt(median)}\nStandard deviation (population): ${fmt(Math.sqrt(variance))}\n\nINTERPRETATION\n• Values span ${fmt(sorted[0])} to ${fmt(sorted[n-1])}.\n• Compare the mean (${fmt(mean)}) with the median (${fmt(median)}) to check for skew.\n• These calculations use all numbers found in the request; verify they are the data you intended.`;
  }
  function skillOutput(recipe,input){
    const task=simplifyTask(input),family=recipe.family;
    if(family==='analyst'){
      const stats=analyzeNumbers(input);if(stats)return stats;
      return `ANALYST • BREAK DOWN THE PROBLEM\n\nQUESTION: ${task}\n\n1. Define the exact outcome or decision you need.\n2. List known facts, unknowns, and assumptions separately.\n3. Choose 2–3 measurable criteria for success.\n4. Gather observations or data before forming a conclusion.\n5. Compare at least two plausible explanations or options.\n6. Test the leading hypothesis with a small experiment.\n\nOUTPUT TO CREATE\n• A simple table of evidence, assumptions, and next tests.\n• A recommendation only after the tests are complete.\n\nThis offline engine organizes analysis; it does not verify facts online.`;
    }
    if(family==='mover'){
      const beginner=!/advanced|expert|intermediate/i.test(task);
      const focus=/balance/i.test(task)?'balance and foot placement':/vault/i.test(task)?'low obstacle transitions':/landing|jump/i.test(task)?'controlled takeoffs and landings':/roll/i.test(task)?'ground-level rolling mechanics':'balance, basic locomotion, and controlled landings';
      return `MOVER • MOVEMENT SESSION\n\nYOUR GOAL: ${task}\nFOCUS: ${focus}\nLEVEL: ${beginner?'Beginner / low impact':'Intermediate (scale to your verified ability)'}\n\n5 MIN • WARM-UP\nWalk, rotate ankles and wrists, gently mobilize hips and shoulders.\n\n10 MIN • SKILL DEVELOPMENT\n1. Practice slow, precise foot placements on stable ground.\n2. Rehearse soft, quiet landings from ground level (no height needed).\n3. Add controlled quadrupedal movement and easy direction changes.\n\n10 MIN • CHALLENGE\nLink three low-risk movements in a repeatable sequence. Prioritize clean technique over speed.\n\n5 MIN • REFLECT\nRecord one movement that felt reliable and one to improve next session.\n\nSAFETY CHECK\nUse stable surfaces, check surroundings and stop if pain or dizziness occurs. Get qualified coaching for heights, drops or complex vaults.`;
    }
    if(family==='builder'){
      return `BUILDER • PROJECT BLUEPRINT\n\nPROJECT: ${task}\n\nPHASE 1 — DEFINE\n• Describe who this is for and what success looks like.\n• Sketch the smallest functional version.\n\nPHASE 2 — MATERIALS & STRUCTURE\n• Inventory the tools, materials, or software you already have.\n• Break the project into three independent components.\n• Identify the highest-risk component and test it first.\n\nPHASE 3 — BUILD\n• Produce a rough prototype of the main feature.\n• Check stability, usability, and edge cases.\n• Refine only what the first test reveals.\n\nPHASE 4 — DELIVER\n• Demonstrate the finished core behavior.\n• Write simple setup and maintenance instructions.\n\nFIRST ACTION\nWrite a one-sentence specification: “It is done when ___.”`;
    }
    if(family==='creator'){
      const options=[
        ['Playful contrast','Combine two unexpected ideas and make the contrast the main feature.'],
        ['Small and beautiful','Make a minimal version with one distinctive visual or interaction.'],
        ['Community co-creation','Let participants contribute one element and watch the result evolve.'],
        ['Nature as a system','Borrow a pattern from plant growth, weather, or animal movement.'],
        ['Generative rules','Design three simple rules that make many different outcomes possible.']
      ];
      const offset=seedHash(task+recipe.label)%options.length;
      return `CREATOR • IDEA STUDIO\n\nCREATIVE BRIEF: ${task}\n\nTHREE DIRECTIONS\n${[0,1,2].map((i)=>{const [head,desc]=options[(offset+i)%options.length];return `${i+1}. ${head}\n   ${desc}`}).join('\n\n')}\n\nQUICK EXPERIMENT\nChoose one direction and sketch or prototype it in 15 minutes.\n\nSELECT THE WINNER\nScore each idea from 1–5 on originality, feasibility, and excitement. Keep the idea with the strongest total.\n\nThese are template-assisted prompts, not model-generated artwork.`;
    }
    if(family==='guardian'){
      return `GUARDIAN • SUPPORT PLAN\n\nSITUATION: ${task}\n\n1. LISTEN & CLARIFY\nAsk what support people need, and give them room to explain.\n\n2. MAKE THE SPACE ACCESSIBLE\nOffer options for different abilities, backgrounds, and comfort levels.\n\n3. CREATE A PRACTICAL CHECKLIST\n• Identify the main concern.\n• Assign one person to each concrete next action.\n• Agree on a time to check progress.\n\n4. CHECK SAFETY\nMake the environment physically and emotionally comfortable. Escalate emergencies to appropriate professionals.\n\n5. FOLLOW THROUGH\nAsk whether the support was useful and adjust accordingly.\n\nGUIDING QUESTION\n“What would make the next step easier for you?”`;
    }
    return `EXPLORER • DISCOVERY PLAN\n\nMISSION: ${task}\n\n1. CHOOSE A DESTINATION\nDefine one thing you want to find, test, or understand.\n\n2. MAP WHAT YOU KNOW\nRecord current clues, useful places, and missing information.\n\n3. EXPLORE THREE PATHS\n• Direct: visit the most obvious place or source first.\n• Alternate: try a different route or point of view.\n• Unexpected: explore one option outside your normal habits.\n\n4. COLLECT OBSERVATIONS\nWrite down what surprised you, what worked, and what did not.\n\n5. RETURN WITH AN INSIGHT\nChoose the most promising discovery and propose one small follow-up experiment.\n\nThis tool creates a plan; it cannot browse the web or navigate the real world on its own.`;
  }
  function runAITask(){
    const ai=findSelectedAI();if(!ai)return;
    const input=$('aiTask').value.trim();if(!input){notice('Describe a task for this AI first.');$('aiTask').focus();return;}
    const lesson=findLesson(ai,input);
    lastAIResult=lesson?`RECALLED FROM A LESSON YOU TAUGHT\n\n${lesson.answer}\n\nMatched your task to the example: “${lesson.question}”` :skillOutput(ai.recipe,input);
    $('aiResultText').textContent=lastAIResult;
    $('aiResult').hidden=false;
    ai.jobs=(ai.jobs||0)+1;collectionStamp='';updateAIProfile();renderCollection();persist();
    $('aiResult').scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  function teachSelectedAI(){
    const ai=findSelectedAI();if(!ai)return;
    const question=$('teachQuestion').value.trim(),answer=$('teachAnswer').value.trim();
    if(question.length<6||answer.length<3){$('teachStatus').textContent='Enter both a sample request and a response.';return;}
    if(ai.lessons.length>=30){$('teachStatus').textContent='This prototype stores up to 30 examples per AI.';return;}
    ai.lessons.push({question,answer});
    $('teachQuestion').value='';$('teachAnswer').value='';
    $('teachStatus').textContent='Example saved. Try a similar task above to retrieve it.';
    collectionStamp='';updateAIProfile();renderCollection();persist();notice('Your AI learned a new example.');
  }
  function exportSelectedAI(){
    const ai=findSelectedAI();if(!ai)return;
    const blob=new Blob([JSON.stringify({format:'seed-ai-profile-v1',note:'Rule-based offline skill plus stored examples; not a trained neural model.',ai},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`seed-ai-${ai.id}.json`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    notice('AI profile exported as JSON.');
  }

  // Graphics use vector Canvas only, so they run without remote image assets.
  function rounded(x,y,w,h,r){const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,y);ctx.arcTo(x+w,y,x+w,y+h,rr);ctx.arcTo(x+w,y+h,x,y+h,rr);ctx.arcTo(x,y+h,x,y,rr);ctx.arcTo(x,y,x+w,y,rr);ctx.closePath();}
  function box(x,y,w,h,r,fill,stroke,line=1){rounded(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke()}}
  function line(x,y,X,Y,color,width=2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  function circle(x,y,r,fill,stroke,width=1){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
  function text(s,x,y,size,color,weight=700,align='left'){ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=`${weight} ${size}px ui-sans-serif,system-ui,-apple-system,sans-serif`;ctx.fillText(s,x,y)}
  function textLimit(s,limit=24){return s.length>limit?s.slice(0,limit-1)+'…':s}
  function backdrop(){
    const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#32573c');g.addColorStop(.6,'#274a32');g.addColorStop(1,'#34533a');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='#a6d69a0b';ctx.lineWidth=1;
    for(let x=0;x<W;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
    for(let y=0;y<H;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
    // Procedural flowers and tufts stay at deterministic positions across frames.
    for(let n=0;n<150;n++){
      const x=(n*307.33)%W,y=(n*173.61+29)%H;
      const v=.42+Math.sin(n*13.1)*.35;
      if(n%7===0){circle(x,y,2.3,n%3===0?'#f5d389':'#d4e2a3');circle(x+2,y-1,1,'#fff4b2')}
      else {line(x,y,x+2*v,y-3-v,'#a2d69040',1.1);line(x,y,x-2*v,y-2-v,'#b4dba440',1.1)}
    }
    // Organic farm paths between beds.
    if(isMobile){box(355,117,24,784,12,'#d7c69621');for(let y=295;y<820;y+=200)box(52,y,631,18,8,'#d7c69618');}
    else {box(69,333,912,24,12,'#d7c69625');for(let x=281;x<900;x+=238)box(x,108,17,453,9,'#d7c69616');}
    // Twinkly overhead pollen, purely aesthetic.
    for(let i=0;i<24;i++){const x=(i*109+22)%W,y=(i*247+15)%H;circle(x+Math.sin(cosmeticTime*.5+i)*3,y+Math.cos(cosmeticTime*.7+i)*3,1.1,'#dfefb24d');}
  }
  function drawBarn(){
    const b=barnPos();ctx.save();ctx.translate(b.x,b.y);
    circle(26,45,60,'#a3b77f13');
    box(-27,-12,113,76,9,'#926f52','#dbc5a263',2);
    // Roof with broad overhang.
    ctx.beginPath();ctx.moveTo(-46,-15);ctx.lineTo(29,-68);ctx.lineTo(103,-15);ctx.closePath();ctx.fillStyle='#cfad76';ctx.fill();ctx.strokeStyle='#e6cb9b';ctx.lineWidth=3;ctx.stroke();
    box(12,13,33,51,4,'#3e543c','#d8c39666');line(28,13,28,64,'#d4bd8e',2);
    box(-21,-12,37,22,3,'#ebd7a6','#725b38',1);text('SEED',-2,-1,11,'#4b603a',900,'center');
    box(57,11,20,21,3,'#dfe2a3','#725c42',1);line(67,11,67,32,'#516045',2);
    ctx.restore();
  }
  function drawPlantMark(p,x,y){
    const g=clamp(p.growth/100,0,1),scalePlant=.45+g*.9;
    ctx.save();ctx.translate(x,y);ctx.scale(scalePlant,scalePlant);
    if(p.status==='pending'){box(-22,-15,44,34,6,'#d7bc8e','#fce0b077');text('⌁',0,3,20,'#655037',750,'center');ctx.restore();return}
    if(g<.09){circle(0,5,10,'#caaf70','#e0c38b');circle(-3,2,3,'#8c7e4c');ctx.restore();return}
    if(p.recipe.kind==='ai'){
      const color=p.recipe.color,pulse=Math.sin(cosmeticTime*1.6+x*.01)*2.5;
      ctx.save();ctx.shadowColor=color;ctx.shadowBlur=12+g*18;
      circle(0,-6,25+g*10+pulse*.35,rgba(color,.12));
      ctx.restore();
      ctx.strokeStyle=rgba(color,.7);ctx.lineWidth=2.3;
      ctx.save();ctx.translate(0,-7);ctx.rotate(cosmeticTime*.22);
      for(let k=0;k<6;k++){const a=k*Math.PI/3;const b=(k+1)*Math.PI/3;line(Math.cos(a)*31,Math.sin(a)*31,Math.cos(b)*31,Math.sin(b)*31,rgba(color,.47),1.5)}
      ctx.restore();
      circle(0,-7,19,rgba(color,.34),color,2);
      circle(0,-7,10,color);
      for(let i=0;i<4;i++){const a=i*Math.PI/2+cosmeticTime*.3;circle(Math.cos(a)*43,Math.sin(a)*35-7,2.2,color)}
      ctx.globalAlpha=.85;text(p.recipe.icon,0,-8,18,'#183024',900,'center');ctx.globalAlpha=1;
      if(g>.7){ctx.strokeStyle=rgba(color,.85);ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-7,43,-1.2,-1.2+g*Math.PI*1.4);ctx.stroke()}
    }else{
      const family=p.recipe.family;
      if(family==='mushroom'){
        line(0,26,0,-9,'#ece3c7',14);
        ctx.beginPath();ctx.ellipse(0,-14,31,20,0,Math.PI,Math.PI*2);ctx.closePath();ctx.fillStyle='#d5a4be';ctx.fill();
        for(const [a,b] of [[-14,-18],[4,-25],[15,-13]])circle(a,b,4,'#ffe4e2');
      }else{
        const height=24+g*27;line(0,29,0,-height,'#78bc74',6);
        for(let j=0;j<(g>.48?4:2);j++){const side=j%2===0?-1:1,stemY=19-j*15;
          ctx.beginPath();ctx.ellipse(side*13,stemY,17,8,side*.5,0,Math.PI*2);ctx.fillStyle=j%2?'#75b36c':'#94d17b';ctx.fill();}
        if(g>.44){
          if(family==='tree'){circle(0,-height,27,'#73ae67');circle(-16,-height+8,17,'#7fb96d');circle(15,-height-4,18,'#a2d284')}
          else if(family==='herb'){for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ctx.beginPath();ctx.ellipse(Math.cos(a)*14,-height+Math.sin(a)*12,15,9,a,0,Math.PI*2);ctx.fillStyle='#a4dea0';ctx.fill()}}
          else if(family==='sunflower'){for(let j=0;j<10;j++){const a=j*Math.PI*2/10;ctx.beginPath();ctx.ellipse(Math.cos(a)*19,-height+Math.sin(a)*19,13,8,a,0,Math.PI*2);ctx.fillStyle='#edcb64';ctx.fill()}circle(0,-height,13,'#765130');circle(0,-height,7,'#af753a')}
          else {for(let j=0;j<5;j++){const a=j*2.5;circle(Math.cos(a)*15,-height+Math.sin(a)*18,9,family==='berry'?'#e88faf':'#df9277','#fff1bd55');}}
        }
      }
    }
    if(p.status==='ready'){ctx.save();ctx.shadowColor='#f9e69b';ctx.shadowBlur=17;text('✦',42,-53,22,'#ffefaa');ctx.restore()}
    ctx.restore();
  }
  function drawPlot(p,index,pt){
    const bw=isMobile?279:205,bh=isMobile?146:159;
    const x=pt.x-bw/2,y=pt.y-bh/2;
    const active=selected===index;
    ctx.save();ctx.shadowColor='#05120990';ctx.shadowBlur=18;ctx.shadowOffsetY=7;
    box(x-5,y-4,bw+10,bh+9,16,active?'#ccefa7':'#6f916c');ctx.restore();
    box(x,y,bw,bh,12,'#624c34','#9d825a',2);
    for(let j=0;j<5;j++){const fy=y+30+j*20;line(x+13,fy,x+bw-13,fy,'#9b785144',5)}
    box(x+5,y+5,bw-10,25,7,'#3e422a91');
    text(`PLOT ${String(index+1).padStart(2,'0')}`,x+15,y+18,10,'#d5ceaa',850);
    if(!p){
      circle(pt.x,pt.y+11,24,'#b18e5d44','#d6b17e7f',2);
      text('+',pt.x,pt.y+10,27,'#efd8a59d',400,'center');
      text('EMPTY BED',pt.x,y+bh-17,10,'#cfbd9a',850,'center');
    }else{
      if(p.status==='ready'){ctx.save();ctx.shadowBlur=20;ctx.shadowColor=p.recipe.color;rounded(x,y,bw,bh,12);ctx.strokeStyle=p.recipe.color;ctx.lineWidth=3;ctx.stroke();ctx.restore()}
      drawPlantMark(p,pt.x,pt.y+7);
      box(x+12,y+bh-31,bw-24,22,5,'#1c2e2399');
      text(textLimit(p.recipe.label,isMobile?29:23),x+19,y+bh-20,10,'#f1eacb',750);
      const progress=p.growth||0;
      box(x+12,y+bh-6,bw-24,3,1.5,'#2b2e21');
      if(progress>0)box(x+12,y+bh-6,(bw-24)*progress/100,3,1.5,p.recipe.color);
      if(p.status==='pending')text('FARMER EN ROUTE',pt.x,y+46,10,'#f8e0aa',800,'center');
    }
    ctx.restore();
  }
  function drawPerson(x,y,label,color,role,working){
    ctx.save();ctx.translate(x,y);
    ctx.shadowColor='#0a1a0ea0';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
    circle(0,9,16,'#0e25184c');
    // Little boots, body, face and a distinctive cap.
    box(-10,12,7,11,3,'#2c4335');box(3,12,7,11,3,'#2c4335');
    box(-13,-6,26,28,11,color,'#20352299',2);
    circle(0,-16,13,'#e6b88e','#6f583b',1.4);
    circle(-4,-15,1.4,'#384231');circle(4,-15,1.4,'#384231');
    if(role==='farmer'){
      box(-20,-29,40,7,3,'#e9d093');box(-13,-42,26,17,6,'#d2ae6c');line(-13,-29,13,-29,'#89683a',3);
      circle(14,4,6,'#d0b073');
    }else {
      box(-15,-31,30,8,3,color);box(-12,-39,24,9,5,color);
      if(working){text(role==='dew'?'◈':role==='sage'?'✧':role==='sol'?'☀':'⌁',17,-43,16,'#f2edbf');}
    }
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    const titleW=ctx.measureText(label).width;
    box(-29,29,58,19,7,'#172c1fdd','#88a77c45');text(label,0,39,10,'#e9f5d9',800,'center');
    ctx.restore();
  }
  function drawCreature(c){ctx.save();ctx.translate(c.x,c.y);const float=Math.sin(cosmeticTime*3+c.phase)*5;ctx.shadowColor=c.recipe.color;ctx.shadowBlur=16;circle(0,-12+float,10,c.recipe.color);ctx.shadowBlur=0;text(c.recipe.icon,0,-13+float,11,'#1b3023',900,'center');ctx.restore()}
  function draw(){
    if(!ctx)return;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    const pixel=canvas.width/cssWidth;
    ctx.setTransform(pixel*scale,0,0,pixel*scale,pixel*offX,pixel*offY);
    backdrop();drawBarn();
    const positions=getPositions();state.slots.forEach((p,i)=>drawPlot(p,i,positions[i]));
    for(const creature of state.creatures)drawCreature(creature);
    state.workers.forEach((w,i)=>drawPerson(w.x,w.y,WORKER_DEFS[i].name,WORKER_DEFS[i].color,WORKER_DEFS[i].id,w.task!==null&&w.working>0));
    drawPerson(state.farmer.x,state.farmer.y,'FARMER','#86be75','farmer',false);
  }
  function resize(){
    const nextMobile=window.innerWidth<=600;
    if(nextMobile!==isMobile&&state){isMobile=nextMobile;state.workers.forEach((w,i)=>{const p=barnPos();w.x=p.x+30+i*22;w.y=p.y+68;w.task=null;w.working=0});const p=barnPos();state.farmer.x=p.x+40;state.farmer.y=p.y+68;}
    else isMobile=nextMobile;
    W=isMobile?740:1040;H=isMobile?930:610;
    const rect=canvas.getBoundingClientRect();cssWidth=rect.width;cssHeight=rect.height;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));
    scale=Math.min(cssWidth/W,cssHeight/H);offX=(cssWidth-W*scale)/2;offY=(cssHeight-H*scale)/2;
  }
  function selectAt(clientX,clientY){
    const rect=canvas.getBoundingClientRect();const x=(clientX-rect.left-offX)/scale,y=(clientY-rect.top-offY)/scale;
    const creature=state.creatures.find(c=>c.aiId&&Math.hypot(c.x-x,c.y-12-y)<30);
    if(creature){openWorkbench(creature.aiId);return;}
    const points=getPositions();let found=null;
    points.forEach((point,i)=>{if(Math.abs(x-point.x)<(isMobile?142:106)&&Math.abs(y-point.y)<(isMobile?77:84))found=i});
    if(found!==null){selected=found;renderUI();if(!state.slots[found])notice(`Plot ${String(found+1).padStart(2,'0')} is empty. Give the farmer a seed to plant!`)}
  }
  function animate(timestamp){
    if(!last)last=timestamp;
    const real=clamp((timestamp-last)/1000,0,.055);last=timestamp;
    cosmeticTime+=real;
    if(play){const elapsed=real*rate;const steps=Math.max(1,Math.ceil(elapsed/.03));for(let i=0;i<steps;i++)tick(elapsed/steps);}
    uiTimer+=real;autosaveTimer+=real;
    if(uiTimer>.27){uiTimer=0;renderUI()}
    if(autosaveTimer>6){autosaveTimer=0;persist()}
    draw();requestAnimationFrame(animate);
  }
  function exportFarm(){
    const payload=JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2);
    const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='seed-farm-save.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    persist();notice('Farm saved on this device and exported as JSON.');
  }
  function init(){
    isMobile=window.innerWidth<=600;W=isMobile?740:1040;H=isMobile?930:610;
    if(!restore())resetFarm();
    setMode('ai');syncControls();resize();renderUI();
    document.querySelectorAll('.seed-kind-btn').forEach(el=>el.addEventListener('click',()=>setMode(el.dataset.kind)));
    $('seedInput').addEventListener('input',updatePreview);
    $('seedInput').addEventListener('keydown',e=>{if(e.key==='Enter')plant()});
    $('plantBtn').addEventListener('click',plant);
    $('pauseBtn').addEventListener('click',()=>{play=!play;syncControls();notice(play?'Farm resumed':'Farm paused')});
    $('speedBtn').addEventListener('click',()=>{rate=rate===1?2:rate===2?4:rate===4?8:1;syncControls()});
    $('harvestBtn').addEventListener('click',release);
    $('openCollection').addEventListener('click',()=>{
      if(state.collection.length){openWorkbench(state.collection[state.collection.length-1].id)}
      else {$('collectionPanel').scrollIntoView({behavior:'smooth',block:'center'});notice('Grow and awaken an AI seed to add it to your collection.');}
    });
    $('closeWorkbench').addEventListener('click',()=>{$('workbench').hidden=true;selectedAIId=null;collectionStamp='';renderCollection()});
    $('runAI').addEventListener('click',runAITask);
    $('fillExample').addEventListener('click',()=>{const ai=findSelectedAI();if(ai){$('aiTask').value=exampleFor(ai.recipe.family);$('aiTask').focus()}});
    $('teachAI').addEventListener('click',teachSelectedAI);
    $('copyAIResult').addEventListener('click',async()=>{
      if(!lastAIResult)return;
      try{await navigator.clipboard.writeText(lastAIResult);notice('AI output copied.')}catch(e){$('aiResultText').focus();notice('Select the result text to copy it.');}
    });
    $('exportAI').addEventListener('click',exportSelectedAI);
    $('saveBtn').addEventListener('click',exportFarm);
    $('resetBtn').addEventListener('click',()=>$('resetDialog').showModal());
    $('resetCancel').addEventListener('click',()=>$('resetDialog').close());
    $('resetConfirm').addEventListener('click',()=>{$('resetDialog').close();resetFarm();notice('A fresh farm is ready!')});
    canvas.addEventListener('click',e=>selectAt(e.clientX,e.clientY));
    window.addEventListener('resize',resize);
    document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)persist()});
    window.addEventListener('beforeunload',persist);
    requestAnimationFrame(animate);
  }
  init();
})();
