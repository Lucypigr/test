import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {cell,half} from './map'
export function controls(camera:T.OrthographicCamera,canvas:HTMLCanvasElement,hover:(c:ReturnType<typeof cell>)=>void,select:(c:NonNullable<ReturnType<typeof cell>>)=>void,outside:(point:{col:number,row:number})=>void,inspect:(e:PointerEvent)=>boolean){
 const orbit=new OrbitControls(camera,canvas)
 orbit.mouseButtons={LEFT:null as unknown as T.MOUSE,MIDDLE:T.MOUSE.PAN,RIGHT:T.MOUSE.ROTATE}
 orbit.touches={ONE:T.TOUCH.PAN,TWO:T.TOUCH.DOLLY_ROTATE};orbit.screenSpacePanning=false
 orbit.minPolarAngle=.34;orbit.maxPolarAngle=1.08;orbit.minZoom=.7;orbit.maxZoom=5
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3()
 function pick(e:PointerEvent){
  camera.updateMatrixWorld()
  const b=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera)
  return ray.ray.intersectPlane(plane,hit)?cell(hit.x,hit.z):null
 }
 const active=new Set<number>(),keys=new Set<string>();let tap:{x:number,y:number}|null=null
 canvas.addEventListener('pointerdown',e=>{active.add(e.pointerId);tap=active.size===1&&e.button===0?{x:e.clientX,y:e.clientY}:null})
 canvas.addEventListener('pointermove',e=>{
  if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)tap=null
  hover(e.pointerType==='mouse'&&!e.buttons?pick(e):null)
 })
 canvas.addEventListener('pointerleave',()=>hover(null))
 canvas.addEventListener('pointerup',e=>{if(tap&&active.has(e.pointerId)&&!inspect(e)){const c=pick(e);if(c)select(c);else outside({col:Math.floor(hit.x+half),row:Math.floor(hit.z+half)})}tap=null;active.delete(e.pointerId)})
 function clear(){tap=null;active.clear();keys.clear();hover(null)}
 canvas.addEventListener('pointercancel',clear);window.addEventListener('blur',clear);window.addEventListener('orientationchange',clear)
 document.addEventListener('visibilitychange',clear)
 window.addEventListener('keydown',e=>{if(!e.ctrlKey&&!e.metaKey&&!(e.target instanceof HTMLSelectElement))keys.add(e.code)})
 window.addEventListener('keyup',e=>keys.delete(e.code))
 function reset(){keys.clear();orbit.target.set(0,0,0);camera.position.set(29,34,43);camera.zoom=1;camera.updateProjectionMatrix();orbit.update();hover(null)}
 reset()
 return {reset,update(dt:number){
  const right=new T.Vector3().setFromMatrixColumn(camera.matrix,0),forward=new T.Vector3(right.z,0,-right.x)
  const speed=dt*15/camera.zoom
  const delta=right.multiplyScalar(speed*(+keys.has('KeyD')-+keys.has('KeyA'))).addScaledVector(forward,speed*(+keys.has('KeyW')-+keys.has('KeyS')))
  camera.position.add(delta);orbit.target.add(delta)
  const target=orbit.target.clone().clamp(new T.Vector3(-16,0,-16),new T.Vector3(16,0,16))
  camera.position.add(target.clone().sub(orbit.target));orbit.target.copy(target);orbit.update()
 }}
}
