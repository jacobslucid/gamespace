import * as T from './three.js'
const teal=0x16635f, rib=0x104642,deep=0x0c3536, cream=0xffedca, fire=0xff6325,coal=0x292e3b,slate=0x3c4250,ink=0x181d29
const {sin,cos,PI}=Math
// Profile rows run from hem to shoulder. Each panel has its own gathering,
// slanted folds and shaded creases, baked once into the joint's draw call.
function cloth(part,col,rows,phase=0,gain=1,mirror=1){
 const n=32,xyz=[],ids=[],shades=[]
 rows.forEach(([y,w,d,x=0,z=0,shade=1],j)=>{
  const edge=Math.min(1,j,rows.length-1-j)
  for(let a=0;a<n;a++){
   const u=a*2*PI/n,v=phase+j*.54
   const pinch=sin(6*u+v)+.55*cos(9*u-v*.6)+.42*sin(4*u-v)
   const size=1+gain*edge*.024*pinch
   const drop=edge*gain*(.006*sin(3*u+v)+.005*cos(u+phase+j*.85))
   xyz.push(mirror*(x+w*sin(u)*size),y+drop,z+d*cos(u)*size)
   shades.push(shade*(1+edge*gain*.045*pinch))
   const l=j*n+a,r=j*n+(a+1)%n
   if(j)ids.push(l-n,r-n,l,l,r-n,r)
  }
 })
 if(mirror<0)ids.reverse()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ids);g.computeVertexNormals()
 g.setAttribute('shade',new T.Float32BufferAttribute(shades,1))
 part.addShape(g,col,0,0,0)
}
function cord(o,c,r,...points){
 o.addShape(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),14,r,7,false),c,0,0,0)
}
export function hoodie(o){
 cloth(o,teal,[[-.064,0,0],[-.063,.215,.168,0,0,.56],[-.019,.222,.17],[.008,.252,.19,0,.005,.7],[.04,.272,.199],[.072,.256,.192,0,0,.76],[.099,.263,.2],[.17,.255,.193],[.26,.251,.187],[.36,.255,.179],[.43,.262,.17],[.487,.23,.151],[.532,.14,.117],[.535,0,0]],.8,.81)
 o.tube(rib,0,-.038,0,.22,.213,.049)
 // Dropped hood with a scooped lining and raised folded edge.
 o.ov(rib,0,.469,.125,.224,.125,.133)
 o.ov(deep,0,.535,.109,.185,.071,.112)
 cord(o,teal,.052,[-.084,.488,-.124],[-.179,.519,-.032],[-.18,.524,.113],[-.125,.463,.199],[0,.415,.222],[.125,.463,.199],[.18,.524,.113],[.179,.519,-.032],[.084,.488,-.124])
 cord(o,rib,.012,[-.167,.426,.163],[0,.353,.229],[.167,.426,.163])
 o.tube(deep,0,.536,0,.135,.15,.081)
 o.tube(fire,0,.57,0,.139,.138,.021)
 // Pouch, bound pocket edges and contrasting drawcords.
 o.box(0x145553,0,.132,-.177,.316,.143,.068,.032)
 for(const i of [-1,1]){
  cord(o,rib,.009,[i*.156,.083,-.19],[i*.134,.134,-.21],[i*.093,.199,-.205])
  const end=.285+.022*i
  cord(o,cream,.0055,[i*.068,.492,-.158],[i*.049,.415,-.186],[i*.057,.349,-.195],[i*.052,end,-.202])
  o.tube(fire,i*.052,end,-.202,.008,.008,.035)
 }
 // Motion Lab's three slashes, following the back panel.
 for(let i=-1;i<=1;i++){
  let g=new T.BoxGeometry(.042,.123,.008)
  g.rotateZ(-.4);g.rotateY(i*.24)
  o.addShape(g,i===1?fire:cream,.066*i,.233,.196-.009*i*i)
 }
 o.box(fire,-.134,.367,-.158,.061,.03,.017,.005)
 o.box(fire,.154,.026,.166,.038,.047,.012,.004)
}
export function sleeve(a,f,i){
 cloth(a,teal,[[-.375,0,0],[-.351,.084,.091],[-.302,.116,.115],[-.269,.105,.11,0,0,.75],[-.23,.113,.115],[-.154,.116,.121],[-.078,.124,.128],[.012,.119,.124],[.064,.09,.094],[.092,.05,.06],[.101,0,0]],.7*i,.86,i)
 cord(a,cream,.012,[i*.007,.087,.024],[i*.092,.058,.022],[i*.123,-.027,.017],[i*.119,-.134,0],[i*.104,-.216,-.03])
 cord(a,fire,.006,[i*.014,.082,.051],[i*.089,.052,.047],[i*.115,-.026,.044],[i*.118,-.134,.027],[i*.106,-.216,-.005])
 cloth(f,teal,[[-.245,0,0],[-.238,.069,.07],[-.215,.104,.105],[-.184,.099,.097,0,0,.67],[-.159,.11,.106],[-.123,.098,.102,0,0,.71],[-.09,.107,.113],[-.029,.108,.11],[.034,.103,.104],[.079,.067,.071],[.093,0,0]],1+i*.4,.95,i)
 f.tube(rib,0,-.242,0,.079,.065,.062)
 f.tube(fire,0,-.269,0,.066,.065,.009)
}
export function sweats(t,s,b,i){
 cloth(t,coal,[[-.51,0,0],[-.486,.079,.094],[-.447,.117,.13,.009],[-.402,.123,.135,.012],[-.354,.119,.14,.012,0,.76],[-.322,.131,.146,.014],[-.258,.133,.153,.015],[-.178,.139,.157,.016],[-.102,.136,.158,.013],[-.035,.13,.144,.01],[.045,.118,.119],[.074,0,0]],.5*i,.84,i)
 cord(t,slate,.008,[.136*i,-.041,.043],[.155*i,-.173,.02],[.143*i,-.29,0],[.133*i,-.391,-.01])
 t.box(slate,i*.14,-.211,.013,.038,.146,.17,.018)
 t.box(ink,i*.148,-.154,.013,.035,.047,.177,.011)
 t.box(fire,i*.169,-.16,-.023,.007,.022,.048,.003)
 cloth(s,coal,[[-.412,0,0],[-.398,.086,.092],[-.371,.126,.13,.008,0,.8],[-.337,.122,.132,.008],[-.303,.107,.116,.01,0,.64],[-.277,.122,.129,.01],[-.246,.111,.12,.012,0,.77],[-.209,.122,.132,.012],[-.106,.119,.135,.01],[-.033,.117,.126,.009],[.036,.114,.126,.008],[.077,.071,.086],[.084,0,0]],2+i*.7,1,i)
 s.tube(ink,0,-.393,0,.089,.083,.046)
 b.box(cream,0,-.01,-.05,.169,.119,.291,.042)
 b.box(ink,0,-.082,-.05,.171,.023,.3,.011)
 b.box(0xf4f0de,0,-.056,-.05,.173,.039,.299,.015)
 b.box(teal,0,.001,.068,.168,.079,.055,.017)
 b.box(fire,0,.033,.088,.053,.063,.015,.007)
 for(let j=0;j<3;j++)b.box(ink,0,.045-j*.008,-.071-j*.026,.092,.011,.014,.005)
}
