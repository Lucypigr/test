import * as T from 'three'
import {half} from './map'
import {visitorSettings,type Visitor,type Visitors} from './visitors'
const shirts=['#675d82','#9f5748','#527880','#aa8650','#577155','#918179']
const skins=['#be9170','#d4ab88','#a77554','#95674e']
export function people(scene:T.Scene,sim:Visitors,pose:(g:Visitor,v:T.Vector3,q?:T.Quaternion)=>void){
 // Rounded limbs, hair and clothing share one instanced draw call.
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({roughness:.9}),visitorSettings.limit*10)
 mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh)
 const part=new T.Object3D(),body=new T.Object3D(),matrix=new T.Matrix4(),color=new T.Color()
 function update(){
  let index=0
  function oval(x:number,y:number,z:number,w:number,h:number,d:number,tint:string,tilt=0){
   part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.x=tilt;part.updateMatrix()
   mesh.setMatrixAt(index,matrix.multiplyMatrices(body.matrix,part.matrix));mesh.setColorAt(index++,color.set(tint))
  }
  for(const g of sim.guests.values()){
   const walking=g.state==='Walking'||g.state==='Leaving',swing=walking?Math.sin(g.stride*10)*.47:0
   body.position.set(g.x-half+.5,.12,g.z-half+.5);body.rotation.set(0,g.angle,0);pose(g,body.position,body.quaternion)
   body.scale.setScalar(.94+(g.id%4)*.035);body.updateMatrix()
   const shirt=shirts[g.id%shirts.length],skin=skins[g.id%skins.length],pants=g.id%2?'#484e55':'#60594e'
   const seated=g.state==='Riding'||g.state==='Boarding'||g.state==='ExitingRide'
   const bob=walking?Math.abs(swing)*.019:.005*Math.sin(sim.time*2+g.id)
   oval(0,.53+bob,0,.145,.225,.095,shirt)
   oval(0,.823+bob,0,.097,.13,.095,skin)
   oval(0,.905+bob,-.018,.10,.062,.093,'#594a40')
   for(const side of [-1,1]){
    const angle=swing*side
    oval(side*.075,seated?.30:.224,seated?.12:angle*.12,.061,.19,.065,pants,seated?1.18:angle)
    oval(side*.075,seated?.17:.046,seated?.27:.027+angle*.27,.064,.045,.10,'#4c4239')
    oval(side*.147,.54,-angle*.09,.045,.146,.047,shirt,-angle)
   }
  }
  mesh.count=index;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
 }
 const head=new T.Vector3()
 function pick(e:PointerEvent,camera:T.Camera,canvas:HTMLCanvasElement){
  const b=canvas.getBoundingClientRect();let closest=e.pointerType==='touch'?17:10,id:number|undefined
  for(const g of sim.guests.values()){
   head.set(g.x-half+.5,.12,g.z-half+.5);pose(g,head);head.y+=.58;head.project(camera)
   const d=Math.hypot((head.x+1)*b.width/2+b.left-e.clientX,(1-head.y)*b.height/2+b.top-e.clientY)
   if(d<closest){closest=d;id=g.id}
  }
  return id
 }
 return {update,pick}
}
