import * as T from 'three'
import {landscape} from './diorama'
import {controls} from './controls'
import {cell,half} from './map'
import {workshop} from './workshop'
import {Park,catalog} from './construction'
import {Visitors,labels} from './visitors'
import {people} from './people'
import './style.css'
const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
export function start(park=new Park(),sim=new Visitors(park)){
 const canvas=el<HTMLCanvasElement>('park'),scene=new T.Scene(),camera=new T.OrthographicCamera(-32,32,22,-22,.1,300)
 let renderer:T.WebGLRenderer
 try{renderer=new T.WebGLRenderer({canvas,antialias:true})}catch{el('error').hidden=false;return}
 scene.background=new T.Color('#dfdccc');scene.add(new T.HemisphereLight(0xfff9e9,0xa19b78,1.85))
 const sun=new T.DirectionalLight(0xfff4de,2.3);sun.position.set(-22,40,19);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:105});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025;scene.add(sun)
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 const grid=landscape(scene)
 function marker(color:string,y:number){
  const m=new T.Mesh(new T.PlaneGeometry(.96,.96),new T.MeshBasicMaterial({color,transparent:true,opacity:.65,depthWrite:false}));m.visible=false;m.rotation.x=-Math.PI/2;scene.add(m)
  return (c:ReturnType<typeof cell>)=>{m.visible=!!c;if(c)m.position.set(c.col-half+.5,y,c.row-half+.5)}
 }
 const selected=marker('#f9cd67',.035)
 const {choose,canInspect,update,pose}=workshop(scene,park,()=>{renderer.shadowMap.needsUpdate=true})
 const crowd=people(scene,sim,pose)
 let inspecting=false,guestId:number|undefined
 const inspectButton=el('inspect'),info=el('guestInfo'),mode=el<HTMLInputElement>('guestMode')
 mode.checked=sim.enabled;mode.onchange=()=>sim.setEnabled(mode.checked)
 inspectButton.onclick=()=>{inspecting=!inspecting;guestId=undefined;inspectButton.setAttribute('aria-pressed',String(inspecting))}
 const input=controls(camera,canvas,marker('#d2efb2',.025),c=>{selected(c);choose(c);el('coord').textContent=`X ${c.col}　 Y ${c.row}`},c=>choose(c,true),e=>{
  if(!inspecting||!canInspect())return false
  guestId=crowd.pick(e,camera,canvas);return guestId!==undefined
 })
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h,span=Math.max(32,57/aspect)
  Object.assign(camera,{top:span/2,bottom:-span/2,left:-span*aspect/2,right:span*aspect/2});camera.updateProjectionMatrix();renderer.setSize(w,h,false)
  el('help').textContent=matchMedia('(pointer: coarse)').matches?'單指平移　·　雙指縮放與旋轉':'WASD 平移　 ·　 右鍵旋轉　 ·　 滾輪縮放　 ·　 左鍵選取'
 }
 function quality(){const high=el<HTMLSelectElement>('quality').value==='高';renderer.setPixelRatio(Math.min(devicePixelRatio,high?1.7:1));renderer.shadowMap.enabled=high;renderer.shadowMap.needsUpdate=true;resize()}
 el('quality').onchange=quality;quality();new ResizeObserver(resize).observe(canvas)
 el('grid').onclick=()=>{grid.visible=!grid.visible;el('grid').setAttribute('aria-pressed',String(grid.visible))}
 el('reset').onclick=input.reset;el('settings').onclick=()=>{el('panel').hidden=!el('panel').hidden}
 el('perf').onchange=()=>{el('stats').hidden=!el<HTMLInputElement>('perf').checked}
 let accumulator=0
 let last=performance.now(),elapsed=0,count=0
 function frame(now:number){const dt=(now-last)/1000;last=now;input.update(Math.min(dt,.05));accumulator+=Math.min(dt,2)
 while(accumulator>=1/30){sim.step(1/30);accumulator-=1/30}
 update();crowd.update()
 const total=String(sim.guests.size)
 if(el('guests').textContent!==total)el('guests').textContent=total
 const guest=guestId===undefined?undefined:sim.guests.get(guestId)
 info.hidden=!inspecting||!canInspect()
 const description=guest?`遊客 #${guest.id} · ${labels[guest.state]} · 目標：${guest.target?catalog[guest.target.kind].name:'園區入口'} · 餘額 $${guest.money} · 已搭乘 ${guest.visited.size} 處`:'點選遊客查看行程'
 if(info.textContent!==description)info.textContent=description
 renderer.render(scene,camera);elapsed+=dt;count++
 if(elapsed>=.6){const r=renderer.info.render;el('stats').textContent=`${Math.round(count/elapsed)} FPS · ${r.calls} Draw Calls · ${r.triangles} Triangles`;elapsed=count=0}
 }
 function visibility(){accumulator=0;last=performance.now();renderer.setAnimationLoop(document.hidden?null:frame)}
 document.addEventListener('visibilitychange',visibility);visibility()
}
