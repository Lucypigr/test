import {size} from './map.ts'
import {Park,gate,key,neighbors,type Point} from './construction.ts'

export const entrance:Point={col:15,row:size-1}
export function walkable(park:Park,p:Point){return p.col>=0&&p.col<size&&p.row>=0&&p.row<size&&(gate(p)||park.roads.has(key(p)))}
const distance=(a:Point,b:Point)=>Math.abs(a.col-b.col)+Math.abs(a.row-b.row)

// Manhattan distance is admissible for the park's four-way, unit-cost roads.
export function findPath(park:Park,start:Point,end:Point):Point[]|null{
 if(!walkable(park,start)||!walkable(park,end))return null
 const open=[start],scores=new Map([[key(start),0]]),parent=new Map<number,Point>()
 while(open.length){
  let best=0
  const estimate=(p:Point)=>scores.get(key(p))!+distance(p,end)
  for(let i=1;i<open.length;i++)if(estimate(open[i])<estimate(open[best]))best=i
  const [p]=open.splice(best,1)
  if(key(p)===key(end)){
   const path=[p]
   while(parent.has(key(path[0])))path.unshift(parent.get(key(path[0]))!)
   return path
  }
  for(const n of neighbors(p)){
   const next=scores.get(key(p))!+1
   if(!walkable(park,n)||next>=(scores.get(key(n))??Infinity))continue
   scores.set(key(n),next);parent.set(key(n),p)
   if(!open.some(q=>key(q)===key(n)))open.push(n)
  }
 }
 return null
}
