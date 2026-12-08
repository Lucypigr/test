const B = BABYLON, canvas = document.querySelector('canvas');
const engine = new B.Engine(canvas, true);
const scene = new B.Scene(engine);
const color = hex => B.Color3.FromHexString(hex);
scene.clearColor = new B.Color4(.88,.90,.82,1);
const camera = new B.ArcRotateCamera('view',-.98,.94,23,new B.Vector3(0,.7,0),scene);
camera.attachControl(canvas,true);
camera.lowerBetaLimit=.45; camera.upperBetaLimit=1.32; camera.lowerRadiusLimit=14; camera.upperRadiusLimit=35;
camera.panningSensibility=0;
const sky=new B.HemisphericLight('sky',B.Vector3.Up(),scene);
sky.intensity=.86;
const sun=new B.DirectionalLight('sun',new B.Vector3(-.8,-1,.48),scene);
sun.position=new B.Vector3(10,14,-8); sun.intensity=1.5; sun.diffuse=color('#ffdeb0');
const shadows=new B.ShadowGenerator(2048,sun);
shadows.usePercentageCloserFiltering=true; shadows.bias=.0005;
const materials=new Map();
function finish(mesh,x,y,z,hex,parent){
 if(!materials.has(hex)){const m=new B.StandardMaterial(hex,scene);m.diffuseColor=color(hex);m.specularColor=B.Color3.Black();materials.set(hex,m);}
 mesh.material=materials.get(hex);mesh.parent=parent||null;mesh.position.set(x,y,z);mesh.receiveShadows=true;shadows.addShadowCaster(mesh);return mesh;
}
function box(x,y,z,w,h,d,c,p){return finish(B.MeshBuilder.CreateBox('block',{width:w,height:h,depth:d},scene),x,y,z,c,p);}
function round(x,y,z,r,c,p){return finish(B.MeshBuilder.CreateIcoSphere('facet',{radius:r,subdivisions:1,flat:true},scene),x,y,z,c,p);}
function cone(x,y,z,top,bottom,h,n,c){return finish(B.MeshBuilder.CreateCylinder('tier',{diameterTop:top,diameterBottom:bottom,height:h,tessellation:n},scene),x,y,z,c);}
box(0,-.85,0,200,.1,200,'#dce1ca');box(0,-.44,0,14,.72,10,'#b79b77');box(0,-.04,0,14,.18,10,'#93b671');
box(0,.07,-1,14,.05,1.9,'#edcf9b');box(1,.08,0,1.6,.05,10,'#edcf9b');
// Octagonal bandstand with a tiered copper roof.
cone(-3,.24,1.8,3.9,4.2,.4,8,'#aa7953');
for(let i=0;i<8;i++){let a=i*Math.PI/4;box(-3+1.65*Math.cos(a),1.35,1.8+1.65*Math.sin(a),.13,2.1,.13,'#fff0c6');}
cone(-3,2.93,1.8,.42,4.6,1.25,8,'#47827a');cone(-3,3.65,1.8,.03,.7,.6,8,'#bc8552');
for(const [x,z,h,c] of [[-5.8,3,3,'#688949'],[-6,0,2.4,'#93ae57'],[-5,-3.4,2.2,'#dc9658'],[4,3.5,3.1,'#7c994e'],[5.8,2,2.5,'#c3aa53'],[5,-3.5,2.5,'#88a05c'],[-.7,4,2,'#95ae61']]){
 box(x,h/2,z,.29,h,.29,'#926d4e');round(x,h,z,1.18,c);round(x+.55,h-.54,z,.84,c);round(x-.48,h-.32,z+.25,.85,c);
}
for(const x of [-3,3.4]){for(const d of [-.2,0,.2])box(x,.49,-2.4+d,1.55,.1,.15,'#af7249');box(x,.85,-2.72,1.55,.28,.1,'#bd8253');for(const dx of [-.58,.58])box(x+dx,.25,-2.48,.12,.5,.44,'#46554c');}
for(const x of [-5,3,5.8]){box(x,.99,.18,.09,1.9,.09,'#3a534a');cone(x,2,.18,.32,.21,.42,4,'#ffe1a0');cone(x,2.29,.18,0,.47,.2,4,'#385a50');}
for(let i=0;i<45;i++){let x=2.5+(i%15)*.24,z=4.15+Math.floor(i/15)*.19;round(x,.16,z,.13,['#eab993','#e8cf71','#ca7c78'][i%3]);}
const path=new THREE.CatmullRomCurve3([[-5,-1],[0,-1.35],[5,-1],[2,-.65],[-2,-.65]].map(([x,z])=>new THREE.Vector3(x,0,z)),true);
const people=['#dc735b','#488a92','#d8a64a','#927295'].map((shirt,i)=>{
 const p=new B.TransformNode('citizen',scene);
 const legs=[-.12,.12].map(dx=>box(dx,.26,0,.17,.45,.2,'#344a52',p));
 box(0,.69,0,.48,.55,.31,shirt,p);for(const dx of [-.29,.29])box(dx,.69,0,.13,.42,.17,shirt,p);
 round(0,1.15,0,.25,'#daab83',p);round(0,1.29,-.035,.235,['#694c39','#4f4137','#956340','#4d3930'][i],p);return {p,legs};
});
let t=0,playing=true,dusk=false;
play.onclick=()=>{playing=!playing;play.textContent=playing?'Ⅱ 暫停遊戲':'▶ 繼續遊戲';};
light.onclick=()=>{dusk=!dusk;sun.direction=new B.Vector3(-.8,dusk?-.37:-1,.48);sun.diffuse=color(dusk?'#ff9d6d':'#ffdeb0');sky.intensity=dusk?.52:.86;light.textContent=dusk?'☾ 切換午後':'☀ 切換暮色';document.querySelector('#state').textContent=(dusk?'暮色場':'午後場')+' · 拖曳旋轉視角';};
function resize(){engine.resize();camera.fov=2*Math.atan(6/23*Math.max(1,1.4*canvas.clientHeight/canvas.clientWidth));}
resize();window.addEventListener('resize',resize);
engine.runRenderLoop(()=>{if(playing)t+=Math.min(engine.getDeltaTime(),80)/1000;people.forEach(({p,legs},i)=>{if(i===0||conversation===i-1)return;const u=(t*.028+i/4)%1,v=path.getPointAt(u),d=path.getTangentAt(u);p.position.set(v.x,.14+.035*Math.abs(Math.sin(t*5+i)),v.z);p.rotation.y=Math.atan2(d.x,d.z);legs.forEach((l,j)=>l.rotation.x=.4*Math.sin(t*5+i+j*Math.PI));});scene.render();});

const hero=people[0].p;
hero.position.set(0,.15,-1);
const gem=round(0,1.9,0,.17,'#80df69',hero);
gem.scaling.y=1.6;
let conversation=null;
const invitations=[["我想畫下這場市集，哪裡看得最清楚？","一起去涼亭寫生","推薦水果攤"],["我種的花剛開了，好想找人分享。","一起去看花","一起數燈籠"],["燈籠亮起來了，我想拍張合照。","幫忙拍照","討論花價"]];
let energy=2, friends=0, flowers=0, task=null;
const met=new Set();
const actions=document.querySelector('#actions'), goal=document.querySelector('#goal'), message=document.querySelector('#message');
function won(){return friends>=2 && flowers>=2;}
function refresh(){
 goal.textContent='小榆的午後心願　好友 '+friends+'/2　照料花圃 '+flowers+'/2　｜　體力 '+energy+'/3';
 actions.replaceChildren();
 function button(label,fn,disabled=false){const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn;actions.append(b);}
 if(conversation!==null){
 const i=conversation, [question,yes,no]=invitations[i];
 message.textContent=question;
 for(const answer of (i%2?[yes,no]:[no,yes]))button(answer,()=>{
  conversation=null;
  if(answer===yes){met.add(i);friends++;message.textContent='你記住了對方的心願，交到一位新朋友。';}
  else message.textContent='對方還有點心事。聽聽看，再換個提議吧。';
  refresh();
 },!playing);
 return;
 }
 if(won()){message.textContent='心願達成！新朋友約小榆明天再來看花。';button('再玩一天',()=>location.reload());return;}
 function go(label,x,z,finish,blocked=false,target=null){button(label,()=>{task={x,z,finish,target};message.textContent='小榆正在前往目的地…';refresh();},!!task||!playing||blocked);}
 for(const [i,name] of ['阿青','小晴','阿紫'].entries()){
 const npc=people[i+1].p;
 go('找'+name+'聊天',0,0,()=>{energy--;conversation=i;return name+'向你招手。';},energy===0||met.has(i)||friends>=2,npc);
 }
 go('照料花圃',4,3.8,()=>{energy--;flowers++;round(4+flowers*.24,.32,4,.19,'#ff91b2');return '花開了！';},energy===0||flowers>=2);
 go('去長椅休息',3.4,-2.1,()=>{energy=3;return '休息好了，體力已回滿。';},energy===3);
}
play.addEventListener('click',refresh);
scene.onBeforeRenderObservable.add(()=>{
 if(!playing||!task)return;
 const x=task.target?task.target.position.x:task.x,z=task.target?task.target.position.z:task.z;
 const dx=x-hero.position.x,dz=z-hero.position.z,dist=Math.hypot(dx,dz);
 if(dist<.68){message.textContent=task.finish();task=null;hero.position.y=.15;people[0].legs.forEach(l=>l.rotation.x=0);refresh();return;}
 const step=Math.min(dist,engine.getDeltaTime()/1000*4);
 hero.rotation.y=Math.atan2(dx,dz);hero.position.x+=dx/dist*step;hero.position.z+=dz/dist*step;
 hero.position.y=.15+.04*Math.abs(Math.sin(t*7));
 people[0].legs.forEach((leg,i)=>leg.rotation.x=.45*Math.sin(t*7+i*Math.PI));
});
refresh();

scene.executeWhenReady(()=>document.querySelector('#loading').hidden=true);

// The market opens beneath a canopy of lanterns.
for(let i=0;i<3;i++){
 const x=-5+i*3.7,z=3.35;
 box(x,.58,z,1.95,1,1,'#9b5a49');
 box(x,1.12,z,2.15,.12,1.18,'#f5c69c');
 for(const dx of [-.88,.88])box(x+dx,1.47,z,.09,1.9,.09,'#784d40');
 for(let stripe=0;stripe<7;stripe++){
  const awning=box(x+(stripe-3)*.32,2.35,z,.32,.12,1.75,stripe%2?'#ffe8c4':['#e27060','#53a49a','#dcaa55'][i]);
  awning.rotation.x=-.15;
 }
 for(let j=0;j<7;j++)round(x-.7+j*.22,1.27,z,.14,['#da7058','#ffbd60','#89ad56'][i]);
}
const bulbs= new B.StandardMaterial('lantern glow',scene);
bulbs.emissiveColor=color('#ffbb74');
for(const z of [.55,2.8]){
 const points=[];
 for(let i=0;i<=12;i++){
  const x=-6+i,y=3.35+.65*(x/6)**2;
  points.push(new B.Vector3(x,y,z));
  const lamp=round(x,y-.17,z,.16,'#ffbd74');
  lamp.scaling.y=1.35;lamp.material=bulbs;
 }
 B.MeshBuilder.CreateLines('wire',{points},scene).color=color('#78584f');
 for(const x of [-6,6])box(x,2,z,.08,4,.08,'#72564f');
}
light.click();
