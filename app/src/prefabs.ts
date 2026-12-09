import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const templates=new Map<string,T.Group>()
export function prefab(model:string){
 const cached=templates.get(model);if(cached)return cached.clone()
 const group=new T.Group(),parts=new Map<string,T.BufferGeometry[]>()
 const cream='#e6d9b4',red='#a95843',blue='#4b7471',wood='#936c49',gold='#bf9655',iron='#43574f'
 function part(g:T.BufferGeometry,x:number,y:number,z:number,c:string){
  g.translate(x,y,z);if(!parts.has(c))parts.set(c,[]);parts.get(c)!.push(g)
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>part(new T.BoxGeometry(w,h,d),x,y,z,c)
 const cyl=(x:number,y:number,z:number,top:number,base:number,h:number,c:string)=>part(new T.CylinderGeometry(top,base,h,32),x,y,z,c)
 const oval=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>part(new T.SphereGeometry(1,16,12).scale(w,h,d),x,y,z,c)
 function beam(a:number[],b:number[],radius:number,c:string){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start)
  const g=new T.CylinderGeometry(radius,radius,dir.length(),10)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
  const mid=start.lerp(end,.5);part(g,mid.x,mid.y,mid.z,c)
 }
 const housing=new T.Group();group.add(housing)
 let parent=housing,origin=new T.Vector3()
 function flush(parent:T.Group,origin:T.Vector3){
 for(const [color,geos] of parts){
  const mesh=new T.Mesh(mergeGeometries(geos).translate(-origin.x,-origin.y,-origin.z),new T.MeshStandardMaterial({color,roughness:.82}))
  mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);geos.forEach(g=>g.dispose())
 }
  parts.clear()
 }
 function rotor(height:number){
  flush(parent,origin);parent=new T.Group();parent.name='rotor';housing.add(parent)
  origin=new T.Vector3(0,height,0);parent.position.copy(origin)
 }
 function seat(node:T.Object3D,i:number,x:number,y:number,z:number){
  const anchor=new T.Object3D();anchor.name='seat-'+i;anchor.position.set(x,y,z);node.add(anchor);return anchor
 }
 if(['ship','carousel','wheel'].includes(model)){housing.scale.z=.72;housing.position.z=-.24}
 if(model==='paving'){
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)box(i*.5-.25,.036,j*.5-.25,.49,.068,.49,['#b6b2a3','#c4bdae','#bcb7a8'][i+j])
 }else if(model==='wheel'){
  box(0,.08,0,4.7,.16,2.8,'#aaa293')
  for(const z of [-.9,.9])for(const x of [-1.5,1.5])beam([x,.1,z],[0,2.55,z*.44],.082,blue)
  rotor(2.55)
  for(const z of [-.32,.32])part(new T.TorusGeometry(2,.065,10,64),0,2.55,z,cream)
  for(let i=0;i<8;i++){const a=i*Math.PI/4,x=2*Math.cos(a),y=2.55+2*Math.sin(a)
   beam([0,2.55,.32],[x,y,.32],.035,gold);beam([x,y,-.32],[x,y,.32],.045,iron)
   const cabin=new T.Group();cabin.name='cabin-'+i;cabin.position.set(x,y-2.55,0);parent.add(cabin)
   const tub=new T.Mesh(new T.BoxGeometry(.7,.28,.62),new T.MeshStandardMaterial({color:i%2?blue:red}))
   tub.position.y=-.24;cabin.add(tub)
   seat(cabin,2*i,-.16,-.25,0);seat(cabin,2*i+1,.16,-.25,0)
  }
 }else if(model==='carousel'){
  housing.scale.set(.79,.93,.79);housing.position.z=-.33
  rotor(0)
  cyl(0,.15,0,1.8,1.87,.3,wood);cyl(0,1,0,.21,.25,1.8,cream)
  for(let i=0;i<12;i++){const a=i*Math.PI/6,x=1.35*Math.cos(a),z=1.35*Math.sin(a)
   seat(parent,i,x,.73,z).rotation.y=-a;cyl(x,1,z,.035,.035,1.6,gold);oval(x,.86,z,.27,.14,.12,i%2?cream:wood);oval(x+.19,1,z,.1,.17,.09,cream)
   const roof=new T.CylinderGeometry(.09,1.88,.67,6,1,false,a,Math.PI/6)
   part(roof,0,2.01,0,i%2?red:cream)
  }oval(0,2.43,0,.09,.13,.09,gold)
 }else if(model==='ship'){
  for(const z of [-1,1])for(const x of [-1.55,1.55])beam([x,.1,z],[0,2.8,z*.7],.095,wood)
  rotor(2.8)
  for(let i=0;i<12;i++)seat(parent,i,(i%6-2.5)*.53,1-2.8,i<6?-.22:.22)
  for(const x of [-1.65,1.65])beam([x,.82,0],[0,2.8,0],.06,iron)
  oval(0,.67,0,2.12,.46,.64,wood);box(0,.92,0,3.65,.1,.94,cream)
  for(let i=-2;i<=2;i++)box(i*.63,1.1,0,.12,.35,.88,red)
  for(const x of [-1.93,1.93])oval(x,1.02,0,.22,.39,.42,wood)
 }else if(model==='bench'){
  for(const x of [-.58,.58])box(x,.22,0,.1,.4,.54,iron)
  for(let i=0;i<3;i++)box(0,.43,i*.16-.16,1.8,.1,.14,wood)
  for(const x of [-.58,.58])box(x,.64,-.24,.08,.56,.08,iron)
  for(const y of [.65,.84])box(0,y,-.25,1.8,.13,.09,wood)
 }else if(model==='tree'){
  cyl(0,.7,0,.07,.13,1.4,wood)
  for(let i=0;i<9;i++){const a=i*2.4;oval(.19*Math.cos(a),1.25+i*.069,.19*Math.sin(a),.28,.45,.29,i%2?'#68834c':'#748856')}
 }else{
  const trim=model==='burger'?red:model==='drink'?blue:iron
  box(0,.62,0,1.74,1.24,1.6,cream);box(0,1.32,0,1.92,.2,1.82,trim)
  if(model==='wc'){
   for(const x of [-.43,.43]){box(x,.55,.81,.56,1.05,.05,iron);box(x,.85,.85,.13,.13,.025,cream)}
  }else{
   box(0,.8,.82,1.22,.63,.05,iron);box(0,.47,.88,1.4,.1,.22,wood)
   for(let i=0;i<8;i++)box(-.77+i*.22,1.15,.87,.22,.1,.24,i%2?cream:trim)
   if(model==='burger'){oval(0,1.62,0,.47,.18,.43,gold);cyl(0,1.48,0,.43,.42,.11,wood)}
   else{cyl(0,1.68,0,.29,.2,.55,red);cyl(0,1.97,0,.31,.31,.05,cream);beam([0,1.97,0],[.12,2.25,0],.025,wood)}
  }
 }
 flush(parent,origin)
 templates.set(model,group);return group.clone()
}
