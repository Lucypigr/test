import {Ride,fares,type RideKind,type Receipt} from './rides.ts'
import {size} from './map.ts'

export type Point={col:number,row:number}
type Definition={name:string,category:string,cost:number,w:number,h:number,model:string,door:Point}
function item(name:string,category:string,cost:number,w:number,h:number,model:string):Definition{
 return {name,category,cost,w,h,model,door:{col:Math.floor((w-1)/2),row:h}}
}
export const catalog={
 road:item('石板道路','道路',50,1,1,'paving'),
 carousel:item('旋轉木馬','遊樂設施',6000,4,4,'carousel'),
 wheel:item('摩天輪','遊樂設施',12000,5,3,'wheel'),
 ship:item('海盜船','遊樂設施',9000,5,3,'ship'),
 burger:item('漢堡店','餐飲',2500,2,2,'burger'),
 drink:item('飲料店','餐飲',1500,2,2,'drink'),
 wc:item('公共廁所','服務設施',1000,2,2,'wc'),
 bench:item('休息長椅','景觀裝飾',100,2,1,'bench'),
 tree:item('景觀樹','景觀裝飾',150,1,1,'tree')
}
export type Kind=keyof typeof catalog
export type Placement=Point & {kind:Kind,turn:number}
export type Building=Placement & {id:number,paid:number}
export function dimensions(p:Placement){
 const {w,h}=catalog[p.kind];return p.turn%2?[h,w]:[w,h]
}
export function doorway(p:Placement):Point{
 let {w,h,door:{col,row}}=catalog[p.kind]
 for(let i=0;i<p.turn;i++){[col,row]=[h-1-row,col];[w,h]=[h,w]}
 return {col:p.col+col,row:p.row+row}
}
export const key=(c:Point)=>c.row*size+c.col
const inside=(p:Point)=>p.col>=0&&p.row>=0&&p.col<size&&p.row<size
export const gate=(p:Point)=>p.row===size-1&&p.col>=14&&p.col<=17
export const neighbors=(p:Point)=>[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({col:p.col+x,row:p.row+y})).filter(inside)
function cells(p:Placement){
 const [w,h]=dimensions(p),out:Point[]=[]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)out.push({col:p.col+x,row:p.row+y})
 return out
}
export class Park{
 revision=0
 rides=new Map<number,Ride>()
 transactions:Receipt[]=[]
 cash=50000
 buildings=new Map<number,Building>()
 occupancy=new Map<number,number>()
 roads=new Set<number>()
 private nextId=1
 at(p:Point){return inside(p)?this.buildings.get(this.occupancy.get(key(p))??-1):undefined}
 reason(p:Placement,moving?:number){
  if(moving!==undefined&&this.rides.get(moving)?.busy)return '請先停止營運，等待遊客離開'
  for(const tile of cells(p)){
   if(!inside(tile))return '超出土地邊界'
   if(gate(tile))return '固定入口須保持暢通'
   const owner=this.at(tile);if(owner&&owner.id!==moving)return '地格已被占用'
  }
  if(!moving&&catalog[p.kind].cost>this.cash)return '資金不足'
  return ''
 }
 place(p:Placement,moving?:number){
  const old=moving===undefined?undefined:this.buildings.get(moving)
  if((moving!==undefined&&old?.kind!==p.kind)||this.reason(p,moving))return
  const b={...p,id:old?.id??this.nextId++,paid:old?.paid??catalog[p.kind].cost}
  if(old)for(const c of cells(old))this.occupancy.delete(key(c))
  else this.cash-=b.paid
  if(!old&&b.kind in fares)this.rides.set(b.id,new Ride(b.kind as RideKind))
  this.buildings.set(b.id,b);for(const c of cells(b))this.occupancy.set(key(c),b.id)
  this.refresh();return b
 }
 remove(id:number){
  const b=this.buildings.get(id);if(!b||this.rides.get(id)?.busy)return
  this.rides.delete(id);this.buildings.delete(id);for(const c of cells(b))this.occupancy.delete(key(c))
  this.cash+=Math.floor(b.paid/2);this.refresh()
 }
 connected(b:Building){
  const p=b.kind==='road'?b:doorway(b)
  return inside(p)&&(gate(p)||this.roads.has(key(p)))
 }
 private refresh(){
  this.revision++
  this.roads.clear()
  const queue:Point[]=Array.from({length:4},(_,i)=>({col:14+i,row:size-1}))
  for(let i=0;i<queue.length;i++)for(const n of neighbors(queue[i])){
   if(!this.roads.has(key(n))&&this.at(n)?.kind==='road'){this.roads.add(key(n));queue.push(n)}
  }
 }
}

// Extend the previous paving stroke on a shared row or column.
export function roadStroke(from:Point|null,to:Placement):Placement[]{
 if(!from||to.kind!=='road'||(from.col!==to.col&&from.row!==to.row))return [to]
 const dx=to.col-from.col,dy=to.row-from.row,length=Math.max(Math.abs(dx),Math.abs(dy))
 return length?Array.from({length},(_,i)=>({...to,col:from.col+Math.sign(dx)*(i+1),row:from.row+Math.sign(dy)*(i+1)})):[to]
}
