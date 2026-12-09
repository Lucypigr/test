import {Park,catalog,doorway,key,type Building,type Point} from './construction.ts'
import {entrance,findPath,walkable} from './navigation.ts'
export const visitorSettings={interval:2,limit:50,minSpeed:1.2,maxSpeed:1.8,minStay:2,maxStay:4,minVisits:2,maxVisits:4,timeout:30}
export const labels={Entering:'入園中',ChoosingDestination:'選擇目的地',Walking:'前往設施',Queuing:'排隊中',Boarding:'登乘中',Riding:'搭乘中',ExitingRide:'下乘中',Leaving:'離園中',Waiting:'等待道路修復'}
type State=keyof typeof labels
export interface Visitor {
 departing:boolean;money:number;skip:number|null;id:number;x:number;z:number;speed:number;state:State;target:Building|null;path:Point[];visited:Set<number>;entered:number
 quota:number;lane:number;angle:number;remaining:number;waitSince:number;stride:number
}
const tile=(g:Visitor)=>({col:Math.round(g.x),row:Math.round(g.z)})
export class Visitors{
 guests=new Map<number,Visitor>()
 enabled=false
 time=0
 private nextId=1
 private countdown=0
 private revision=-1
 private rides:Building[]=[]
 private paths=new Map<string,Point[]|null>()
 private park:Park
 private settings:typeof visitorSettings
 private random:()=>number
 constructor(park:Park,settings=visitorSettings,random=Math.random){this.park=park;this.settings=settings;this.random=random}
 private range(lo:number,hi:number){return lo+this.random()*(hi-lo)}
 private spawn(){
  const s=this.settings,lane=this.range(-.2,.2),id=this.nextId++
  this.guests.set(id,{departing:false,money:Math.floor(this.range(100,201)),skip:null,id,x:entrance.col+lane,z:entrance.row+lane,speed:this.range(s.minSpeed,s.maxSpeed),state:'Entering',target:null,path:[],visited:new Set(),entered:this.time,quota:Math.floor(this.range(s.minVisits,s.maxVisits+1)),lane,angle:Math.PI,remaining:0,waitSince:0,stride:0})
 }
 setEnabled(enabled:boolean){
  this.enabled=enabled;this.countdown=0
  if(!enabled)for(const g of this.guests.values()){
   g.departing=true
   if(this.seated(g))continue
   this.unqueue(g);this.route(g,null)
  }
 }
 private route(g:Visitor,target:Building|null){
  const start=tile(g),end=target?doorway(target):entrance,cacheKey=key(start)+'/'+key(end)
  if(!this.paths.has(cacheKey))this.paths.set(cacheKey,findPath(this.park,start,end))
  const path=this.paths.get(cacheKey)
  g.target=target;g.path=path?.slice()??[]
  if(path)g.state=target?'Walking':'Leaving'
  else {if(g.state!=='Waiting')g.waitSince=this.time;g.state='Waiting'}
 }
 private choose(g:Visitor){
  const options=this.enabled&&!g.departing&&g.visited.size<g.quota?this.rides.filter(b=>this.eligible(g,b)&&b.id!==g.skip&&!g.visited.has(b.id)):[]
  g.skip=null
  this.route(g,options[Math.floor(this.random()*options.length)]??null)
 }
 private refresh(){
  this.paths.clear();this.revision=this.park.revision
  this.rides=[...this.park.buildings.values()].filter(b=>catalog[b.kind].category==='遊樂設施'&&this.park.connected(b))
  for(const g of this.guests.values()){
   if(this.seated(g))continue
   if(g.state==='Queuing'){if(g.target&&this.park.connected(g.target))continue;this.reject(g)}
   if(!walkable(this.park,tile(g))){this.route(g,null);continue}
   if(g.state==='Waiting'||(g.target&&!this.rides.includes(g.target))){this.choose(g);continue}
   if(g.path.some(p=>!walkable(this.park,p)))this.route(g,g.target)
  }
 }
 step(dt:number){
  this.time+=dt
  if(this.revision!==this.park.revision)this.refresh()
  for(const g of this.guests.values()){
   switch(g.state){
    case 'Entering':g.state='ChoosingDestination';break
    case 'ChoosingDestination':this.choose(g);break
    case 'Riding':case 'Boarding':case 'ExitingRide':case 'Queuing':break
    case 'Waiting':if(this.time-g.waitSince>=this.settings.timeout)this.guests.delete(g.id);break
    default:this.walk(g,dt)
   }
  }
  this.operate(dt)
  if(this.enabled){
   this.countdown+=dt
   if(this.countdown>=this.settings.interval){
    this.countdown=0
    if(this.park.roads.size&&this.rides.some(b=>this.park.rides.get(b.id)?.available)&&this.guests.size<this.settings.limit)this.spawn()
   }
  }
 }
 private seated(g:Visitor){return g.state==='Boarding'||g.state==='Riding'||g.state==='ExitingRide'}
 private eligible(g:Visitor,b:Building){
  const ride=this.park.rides.get(b.id)
  return !!ride?.available&&this.park.connected(b)&&g.money>=ride.spec.price
 }
 private unqueue(g:Visitor){
  if(g.state!=='Queuing'||!g.target)return
  const line=this.park.rides.get(g.target.id)?.queue,index=line?.indexOf(g.id)??-1
  if(line&&index>=0)line.splice(index,1)
 }
 private reject(g:Visitor){
  this.unqueue(g);g.skip=g.target?.id??null;g.target=null;g.state='ChoosingDestination'
 }
 private operate(dt:number){
  for(const [id,ride] of this.park.rides){
   const connected=this.park.connected(this.park.buildings.get(id)!)
   const accepting=connected&&ride.open&&this.enabled
   for(let i=ride.queue.length-1;i>=0;i--){
    const g=this.guests.get(ride.queue[i])!
    if(!accepting||this.time-g.waitSince>=30)this.reject(g)
   }
   if(ride.state==='Running'||ride.state==='Unloading'){
    ride.remaining=Math.max(0,ride.remaining-dt)
    if(ride.remaining>0)continue
    if(ride.state==='Running'){
     ride.state='Unloading';ride.remaining=1
     for(const gid of ride.seats)this.guests.get(gid)!.state='ExitingRide'
    }else{
     for(const gid of ride.seats){
      const g=this.guests.get(gid)!
      g.visited.add(id);g.target=null;g.state='ChoosingDestination'
      this.choose(g)
     }
     ride.seats.length=0;ride.state=ride.open&&connected?'Idle':'Closed'
    }
    continue
   }
   while(accepting&&ride.queue.length&&ride.seats.length<ride.spec.capacity){
    const g=this.guests.get(ride.queue.shift()!)!
    if(g.money<ride.spec.price){this.reject(g);continue}
    if(!ride.seats.length){ride.batch++;ride.state='Boarding';ride.remaining=5}
    // The FIFO removal, seat assignment and receipt are one synchronous transaction.
    ride.seats.push(g.id);g.state='Boarding';g.money-=ride.spec.price
    this.park.cash+=ride.spec.price;ride.revenue+=ride.spec.price;ride.served++
    this.park.transactions.push({time:this.time,guest:g.id,ride:id,batch:ride.batch,amount:ride.spec.price})
   }
   if(!ride.seats.length){ride.state=ride.open&&connected?'Idle':'Closed';ride.remaining=0;continue}
   ride.remaining=Math.max(0,ride.remaining-dt)
   if(!accepting||ride.remaining===0||ride.seats.length===ride.spec.capacity){
    ride.state='Running';ride.remaining=ride.spec.duration
    for(const gid of ride.seats)this.guests.get(gid)!.state='Riding'
   }
  }
 }
 private walk(g:Visitor,dt:number){
  let budget=g.speed*dt
  while(g.path.length&&budget>0){
   const p=g.path[0],dx=p.col+g.lane-g.x,dz=p.row+g.lane-g.z,d=Math.hypot(dx,dz)
   if(d<1e-7){g.path.shift();continue}
   const length=Math.min(budget,d)
   g.angle=Math.atan2(dx,dz);g.x+=dx*length/d;g.z+=dz*length/d;g.stride+=length;budget-=length
   if(length===d)g.path.shift()
  }
  if(!g.path.length){
   if(g.state==='Leaving')this.guests.delete(g.id)
   else if(g.target&&this.eligible(g,g.target)){
    this.park.rides.get(g.target.id)!.queue.push(g.id);g.state='Queuing';g.waitSince=this.time
   }else this.reject(g)
  }
 }
}
