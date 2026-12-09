import {animateRide,visitorPose} from './ride-view'
import {rideLabels} from './rides'
import type {Visitor} from './visitors'
import * as T from 'three'
import {catalog,Park,dimensions,doorway,gate,roadStroke,type Kind,type Placement,type Point} from './construction'
import {half} from './map'
import {prefab} from './prefabs'
export function workshop(scene:T.Scene,park:Park,shadows:()=>void){
 const models=new Map<number,T.Group>(),warnings=new Map<number,T.Sprite>()
 const toolbar=document.querySelector<HTMLElement>('#workshop')!,cash=document.querySelector('#cash')!
 const warning=document.createElement('canvas');warning.width=warning.height=64
 const ctx=warning.getContext('2d')!;ctx.fillStyle='#aa592d';ctx.beginPath();ctx.arc(32,32,27,0,2*Math.PI);ctx.fill()
 ctx.fillStyle='white';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.fillText('!',32,46)
 const badge=new T.SpriteMaterial({map:new T.CanvasTexture(warning),depthTest:false})
 let chosen:Kind|null=null,category='',target:Point|null=null,turn=0,current:number|undefined,moving:number|undefined,demolish=false,lastRoad:Point|null=null
 const ghost=new T.Group();scene.add(ghost)
 const floor=new T.BoxGeometry(1,.06,1),green=new T.MeshBasicMaterial({color:0x5dc975,transparent:true,opacity:.66}),red=green.clone(),doorMat=green.clone()
 red.color.set('#e5594a');doorMat.color.set('#fff0a2')
 const money=(n:number)=>'$'+n.toLocaleString('en-US')
 const kinds=Object.keys(catalog) as Kind[]
 function position(obj:T.Object3D,p:Placement){
  const [w,h]=dimensions(p);obj.position.set(p.col-half+w/2,.045,p.row-half+h/2);obj.rotation.y=-p.turn*Math.PI/2
 }
 function sync(){
  for(const [id,g] of models)if(!park.buildings.has(id)){scene.remove(g,warnings.get(id)!);models.delete(id);warnings.delete(id)}
  for(const b of park.buildings.values()){
   let g=models.get(b.id)
   if(!g){g=prefab(catalog[b.kind].model);scene.add(g);models.set(b.id,g)
    const s=new T.Sprite(badge);s.scale.setScalar(.59);s.renderOrder=2;scene.add(s);warnings.set(b.id,s)}
   position(g,b);const s=warnings.get(b.id)!;s.position.copy(g.position);s.position.y=new T.Box3().setFromObject(g).max.y+.35;s.visible=!park.connected(b)
  }
  cash.textContent=money(park.cash);shadows()
 }
 function clear(){chosen=null;target=null;current=moving=undefined;demolish=false;lastRoad=null;turn=0;category=''}
 function draft(){return chosen&&target?{...target,kind:chosen,turn}:null}
 function batch(p:Placement){return moving===undefined?roadStroke(lastRoad,p):[p]}
 function reason(list:Placement[]){
  for(const p of list){const issue=park.reason(p,moving);if(issue)return issue}
  return moving===undefined&&list.reduce((n,p)=>n+catalog[p.kind].cost,0)>park.cash?'資金不足':''
 }
 function button(action:string,label:string,active=false,disabled=false){
  return `<button type="button" data-action="${action}" class="${active?'active':''}" ${disabled?'disabled':''}>${label}</button>`
 }
 function render(){
  ghost.clear();const p=draft(),list=p?batch(p):[],issue=reason(list)
  if(p){
   for(const tile of list){const m=new T.Mesh(floor,issue?red:green);position(m,tile);m.rotation.y=0
    const [w,h]=dimensions(tile);m.scale.set(w,1,h);m.position.y=.14;ghost.add(m)}
   const model=prefab(catalog[p.kind].model);position(model,p);model.traverse(o=>{o.castShadow=false;if(o instanceof T.Mesh)o.material=issue?red:green});model.position.y=.22;ghost.add(model)
   if(p.kind!=='road'){const d=doorway(p),m=new T.Mesh(floor,doorMat);m.scale.set(.55,1,.55);m.position.set(d.col-half+.5,.16,d.row-half+.5);ghost.add(m)}
  }
  let content=''
  const b=current===undefined?undefined:park.buildings.get(current)
  if(chosen){
   const def=catalog[chosen],dims=dimensions({kind:chosen,turn,col:0,row:0})
   content=`<div><strong>${moving?'移動 · ':''}${def.name}</strong>　${money(moving?0:def.cost*(list.length||1))}　·　${dims.join(' × ')}<small>${issue||(!p?(lastRoad?'點選同列或同行終點可連續鋪路':'點選地格以預覽位置'):(chosen==='road'?`預計鋪設 ${list.length} 格`:'淡黃色地格為出入口'))}</small></div>`+
    button('rotate','旋轉 90°',false,chosen==='road')+button('confirm',moving?'確認移動':'確認建造',true,!p||!!issue)+button('cancel','取消')
  }else if(b){
   content=`<div><strong>${catalog[b.kind].name}</strong><small>${demolish?'拆除將退還 '+money(b.paid/2):park.connected(b)?'已連接入口道路':'尚未連接入口道路'}</small></div>`+
    (demolish?button('refund','確認拆除',true)+button('back','返回'):button('move','移動')+button('remove','拆除')+button('cancel','關閉'))
   if(park.rides.has(b.id))content+='<div id="rideDetails"></div>'+button('operate',park.rides.get(b.id)!.open?'停止營運':'開放營運')
  }else{
   content='<div class="categories"><strong>建造工具</strong>'+[...new Set(kinds.map(k=>catalog[k].category))].map(c=>button('cat-'+c,c,c===category)).join('')+'</div>'
   if(category)content+='<div class="choices">'+kinds.filter(k=>catalog[k].category===category).map(k=>button('kind-'+k,`${catalog[k].name} <small>${money(catalog[k].cost)} · ${catalog[k].w}×${catalog[k].h}</small>`)).join('')+'</div>'
   if(target&&gate(target))content+='<small>固定園區入口</small>'
  }
  toolbar.innerHTML=content
 }
 toolbar.onclick=e=>{
  const action=(e.target as HTMLElement).closest('button')?.dataset.action
  if(!action)return
  if(action.startsWith('cat-')){const cat=action.slice(4);category=cat===category?'':cat}
  if(action.startsWith('kind-')){clear();chosen=action.slice(5) as Kind}
  if(action==='rotate')turn=(turn+1)%4
  if(action==='cancel')clear()
  if(action==='operate'&&current!==undefined){const ride=park.rides.get(current)!;ride.open=!ride.open}
  if(action==='move'&&current!==undefined&&!park.rides.get(current)?.busy){const b=park.buildings.get(current)!;chosen=b.kind;moving=b.id;turn=b.turn;target={col:b.col,row:b.row}}
  if(action==='remove'&&!park.rides.get(current!)?.busy)demolish=true
  if(action==='back')demolish=false
  if(action==='refund'&&demolish&&current!==undefined){park.remove(current);clear();sync()}
  const p=draft()
  if(action==='confirm'&&p){const list=batch(p);if(!reason(list)){
   for(const tile of list)park.place(tile,moving)
   if(moving!==undefined)clear()
   else {lastRoad=p.kind==='road'?p:null;target=null}
   sync()
  }}
  render()
 }
 sync();render()
 function choose(c:Point,outside=false){if(outside&&!chosen)return;target=c;demolish=false;if(!chosen){current=park.at(c)?.id;category=''}render()}
 function update(){
  for(const [id,ride] of park.rides){const model=models.get(id);if(model)animateRide(model,park.buildings.get(id)!,ride)}
  const balance=money(park.cash);if(cash.textContent!==balance)cash.textContent=balance
  const details=document.querySelector('#rideDetails'),ride=park.rides.get(current!)
  if(!details||!ride)return
  const line=`${rideLabels[ride.state]} · 票價 ${money(ride.spec.price)} · 排隊 ${ride.queue.length}/${ride.spec.lineLimit} · 搭乘 ${ride.seats.length}/${ride.spec.capacity} · 剩餘 ${Math.ceil(ride.remaining)} 秒 · 接待 ${ride.served} 人 · 收入 ${money(ride.revenue)}${ride.busy?'｜有遊客使用，暫停移動與拆除':''}`
  if(details.textContent!==line)details.textContent=line
  for(const action of ['move','remove','refund']){
   const btn=toolbar.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);if(btn)btn.disabled=ride.busy
  }
 }
 return {choose,canInspect:()=>!chosen,update,pose:(g:Visitor,v:T.Vector3,q?:T.Quaternion)=>visitorPose(park,models,g,v,q)}
}
