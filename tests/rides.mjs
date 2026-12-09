import assert from 'node:assert/strict'
import {Park,doorway} from '../app/src/construction.ts'
import {Visitors} from '../app/src/visitors.ts'
import {fares} from '../app/src/rides.ts'
import {prefab} from '../app/src/prefabs.ts'
import {animateRide} from '../app/src/ride-view.ts'
import {Vector3} from 'three'
const park=new Park(),sim=new Visitors(park)
const place=(kind,col,row)=>park.place({kind,col,row,turn:0})
for(let col=3;col<=25;col++)place('road',col,30)
const buildings=[place('carousel',2,26),place('wheel',13,27),place('ship',23,27)]
sim.enabled=true
const step=()=>sim.step(1/30)
const run=seconds=>{for(let i=0;i<Math.ceil(seconds*30);i++)step()}
let id=10000
function arrive(b,money=150){
 const p=doorway(b),g={id:id++,x:p.col,z:p.row,speed:1.5,state:'Walking',target:b,path:[],visited:new Set(),entered:0,quota:1,lane:0,angle:0,remaining:0,waitSince:0,stride:0,money,skip:null}
 sim.guests.set(g.id,g);return g
}
const starting=park.cash
run(1)
for(const b of buildings)assert.equal(park.rides.get(b.id).state,'Idle')
const groups=buildings.map(b=>Array.from({length:fares[b.kind].capacity+3},()=>arrive(b)))
step()
for(const [i,b] of buildings.entries()){
 const r=park.rides.get(b.id),spec=fares[b.kind]
 assert.deepEqual(r.seats,groups[i].slice(0,spec.capacity).map(g=>g.id))
 assert.deepEqual(r.queue,groups[i].slice(spec.capacity).map(g=>g.id))
 assert.equal(r.state,'Running');assert.equal(r.remaining,spec.duration)
 assert.equal(park.place({...b,col:0},b.id),undefined);park.remove(b.id);assert.ok(park.buildings.has(b.id))
 const model=prefab(b.kind),seat=model.getObjectByName('seat-0'),v=new Vector3()
 const initial=seat.getWorldPosition(v).clone()
 animateRide(model,b,{...r,remaining:spec.duration*.71})
 assert.ok(seat.getWorldPosition(v).distanceTo(initial)>.01)
 if(b.kind==='wheel')assert.ok(Math.abs(model.getObjectByName('rotor').rotation.z+model.getObjectByName('cabin-0').rotation.z)<1e-8)
}
const expected=12*15+16*25+12*20
assert.equal(park.cash-starting,expected)
assert.equal(groups.flat().reduce((sum,g)=>sum+150-g.money,0),expected)
const first=park.rides.get(buildings[0].id),second=park.rides.get(buildings[1].id)
first.open=false;step();assert.equal(first.queue.length,0);assert.equal(first.seats.length,12)
park.remove(park.at(doorway(buildings[1])).id);step();assert.equal(second.queue.length,0);assert.equal(second.seats.length,16)
sim.setEnabled(false);run(65)
assert.equal(park.cash-starting-25,expected) // road demolition refund
assert.equal(sim.guests.size,0)
assert.equal(park.transactions.length,40)
assert.equal(new Set(park.transactions.map(t=>[t.ride,t.batch,t.guest].join('/'))).size,40)
assert.equal(first.state,'Closed')
const ship=buildings[2],r=park.rides.get(ship.id)
sim.enabled=true
const poor=arrive(ship,0),one=arrive(ship,20);step()
assert.equal(poor.money,0);assert.equal(one.money,0);assert.equal(r.state,'Boarding')
run(4);assert.equal(r.state,'Boarding');run(1.1);assert.equal(r.state,'Running')
const queue=Array.from({length:30},()=>arrive(ship));step()
assert.equal(r.queue.length,24);assert.equal(queue[24].state,'ChoosingDestination')
queue[0].waitSince=sim.time-31;queue[1].money=0;step();assert.ok(!r.queue.includes(queue[0].id))
run(21.5);assert.ok(!r.seats.includes(queue[1].id));assert.ok(r.seats.includes(queue[2].id))
assert.equal(park.transactions.filter(t=>t.guest===queue[1].id).length,0)
assert.equal(park.transactions.reduce((s,t)=>s+t.amount,0),park.cash-starting-25)
console.log('All three rides: 40 FIFO boardings, $820 matched receipts, capacity and queue limits, shutdown, disconnect, animation pivots, second batch, timeout, insufficient funds and edit locks passed.')
for(const [id,ride] of park.rides){
 const receipts=park.transactions.filter(t=>t.ride===id)
 assert.equal(ride.served,receipts.length)
 assert.equal(ride.revenue,receipts.reduce((sum,t)=>sum+t.amount,0))
}
const members=[...park.rides.values()].flatMap(ride=>[...ride.seats,...ride.queue])
assert.equal(new Set(members).size,members.length)
const onBoard=[...r.seats]
sim.setEnabled(false);sim.setEnabled(true)
run(90)
assert.ok(onBoard.every(gid=>!sim.guests.has(gid)))
