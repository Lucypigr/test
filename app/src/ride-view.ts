import * as T from 'three'
import {Park,catalog,type Building} from './construction.ts'
import type {Visitor} from './visitors'
import type {Ride} from './rides'
export function animateRide(group:T.Group,b:Building,ride:Ride){
 const rotor=group.getObjectByName('rotor')
 if(!rotor)return
 const t=ride.state==='Running'?1-ride.remaining/ride.spec.duration:0
 const smooth=t*t*(3-2*t)
 if(b.kind==='carousel')rotor.rotation.y=smooth*Math.PI*4
 if(b.kind==='ship')rotor.rotation.z=Math.sin(t*Math.PI*8)*Math.sin(Math.PI*t)**2*.73
 if(b.kind==='wheel'){
  rotor.rotation.z=smooth*Math.PI*2
  for(const child of rotor.children)if(child.name.startsWith('cabin-'))child.rotation.z=-rotor.rotation.z
 }
}
export function visitorPose(park:Park,models:Map<number,T.Group>,g:Visitor,position:T.Vector3,orientation?:T.Quaternion){
 if(!g.target)return
 const b=g.target,ride=park.rides.get(b.id),group=models.get(b.id)
 if(!ride||!group)return
 const index=ride.seats.indexOf(g.id)
 if(index>=0){
  const seat=group.getObjectByName('seat-'+index)
  seat?.getWorldPosition(position);if(orientation)seat?.getWorldQuaternion(orientation)
  return
 }
 if(g.state!=='Queuing')return
 const q=ride.queue.indexOf(g.id),{w,h}=catalog[b.kind],cols=Math.floor((w-.25)/.33)
 if(q<0)return
 const row=Math.floor(q/cols),col=q%cols
 position.set(((row%2?cols-1-col:col)-(cols-1)/2)*.33,.08,h/2-.15-row*.29)
 group.localToWorld(position)
}
