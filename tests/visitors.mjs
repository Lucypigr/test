import assert from 'node:assert/strict'
import {Park,key,doorway} from '../app/src/construction.ts'
import {findPath,entrance,walkable} from '../app/src/navigation.ts'
import {Visitors,visitorSettings} from '../app/src/visitors.ts'
const place=(park,kind,col,row,turn=0)=>{const b=park.place({kind,col,row,turn});assert.ok(b);return b}
const point=(col,row)=>({col,row})
function fixture(){
 const park=new Park()
 for(let row=30;row>=15;row--)place(park,'road',15,row)
 const ride=place(park,'wheel',13,12)
 return {park,ride}
}
const {park,ride}=fixture()
const path=(a,b)=>findPath(park,a,b)
assert.equal(path(entrance,doorway(ride)).length,17)
place(park,'road',16,20);place(park,'road',17,20)
assert.equal(path(entrance,point(17,20)).length,14)
for(const row of [19,18])for(const col of [16,17])place(park,'road',col,row)
const shortest=path(point(15,18),point(17,20))
assert.equal(shortest.length,5)
for(let i=1;i<shortest.length;i++)assert.equal(Math.abs(shortest[i].col-shortest[i-1].col)+Math.abs(shortest[i].row-shortest[i-1].row),1)
place(park,'road',18,21);assert.equal(path(entrance,point(18,21)),null)
const options={...visitorSettings,interval:.05,limit:1,timeout:2}
function setup(){const {park,ride}=fixture(),sim=new Visitors(park,options,()=>.5);sim.setEnabled(true);return {park,ride,sim}}
function until(sim,predicate,limit=120){
 for(let n=0;n<limit*30;n++){sim.step(1/30);if(predicate())return}
 assert.fail('Timed out waiting for visitor transition')
}
const empty=new Visitors(new Park(),options);empty.setEnabled(true);until(empty,()=>empty.time>4);assert.equal(empty.guests.size,0)
{
 const {sim,park,ride}=setup(),cash=park.cash
 until(sim,()=>sim.guests.size===1)
 const g=[...sim.guests.values()][0];until(sim,()=>g.state==='Boarding')
 assert.deepEqual(point(Math.round(g.x),Math.round(g.z)),doorway(ride))
 until(sim,()=>!sim.guests.has(g.id));assert.ok(g.visited.has(ride.id));assert.equal(park.cash,cash+25)
}
for(const action of ['move','remove']){
 const {sim,park,ride}=setup()
 until(sim,()=>[...sim.guests.values()].some(g=>g.state==='Walking'&&g.z<29))
 const g=[...sim.guests.values()][0]
 if(action==='move')park.place({...ride,col:0},ride.id);else park.remove(ride.id)
 sim.step(1/30);assert.equal(g.state,'Leaving');assert.equal(g.target,null)
}
for(const repair of [true,false]){
 const {sim,park}=setup()
 until(sim,()=>[...sim.guests.values()].some(g=>g.z<25&&g.z>24.6))
 const g=[...sim.guests.values()][0],tile=point(Math.round(g.x),Math.round(g.z))
 const old=park.at(tile);park.remove(old.id)
 const pos=[g.x,g.z];sim.step(1/30);assert.equal(g.state,'Waiting')
 until(sim,()=>sim.time-g.waitSince>.5);assert.deepEqual([g.x,g.z],pos)
 if(repair){place(park,'road',tile.col,tile.row);sim.step(1/30);assert.equal(g.state,'Walking');sim.setEnabled(false);until(sim,()=>!sim.guests.size);assert.ok(g.z>30.5)}
 else{until(sim,()=>!sim.guests.size,3);assert.deepEqual([g.x,g.z],pos)}
}
for(const limit of [10,25,50]){
 const {park}=fixture(),sim=new Visitors(park,{...options,limit},()=>.5)
 sim.setEnabled(true);until(sim,()=>sim.guests.size===limit)
 for(let i=0;i<120;i++){
  sim.step(1/30);assert.equal(sim.guests.size,limit)
  for(const g of sim.guests.values())assert.ok(walkable(park,point(Math.round(g.x),Math.round(g.z))))
 }
 sim.setEnabled(false);until(sim,()=>!sim.guests.size)
}
console.log('A* routes, disconnected roads, doors, visits, capacity, target edits, repair, timeout and exit passed.')

// Remove a future segment while a guest is between cell centers; the bypass remains connected.
{
 const {sim,park}=setup()
 for(const row of [25,26,27])place(park,'road',16,row)
 until(sim,()=>[...sim.guests.values()].some(g=>g.state==='Walking'&&g.z<29))
 const g=[...sim.guests.values()][0],bridge=park.at(point(15,26))
 park.remove(bridge.id)
 let usedBypass=false
 for(let i=0;i<900&&g.state!=='Boarding';i++){
  const {x,z}=g;sim.step(1/30)
  assert.ok(Math.hypot(g.x-x,g.z-z)<=g.speed/30+1e-7)
  assert.ok(walkable(park,point(Math.round(g.x),Math.round(g.z))))
  if(Math.round(g.x)===16)usedBypass=true
 }
 assert.ok(usedBypass);assert.equal(g.state,'Boarding')
}
// An interrupted visit selects the new reachable attraction and keeps completed visits distinct.
{
 const {sim,park,ride}=setup()
 until(sim,()=>[...sim.guests.values()].some(g=>g.state==='Boarding'))
 const g=[...sim.guests.values()][0]
 const another=place(park,'carousel',16,18,1)
 park.remove(ride.id);assert.ok(park.buildings.has(ride.id))
 until(sim,()=>g.target?.id===another.id)
 assert.equal(g.target.id,another.id)
 until(sim,()=>g.visited.has(another.id))
 assert.equal(g.visited.size,2)
}
