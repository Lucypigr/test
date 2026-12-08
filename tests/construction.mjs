import assert from 'node:assert/strict'
import {Park,catalog,dimensions,doorway,roadStroke} from '../app/src/construction.ts'
const p=(kind,col,row,turn=0)=>({kind,col,row,turn})
for(const [kind,def] of Object.entries(catalog)){
 const park=new Park()
 for(let turn=0;turn<4;turn++){
  const tile=p(kind,3,5,turn),b=park.place(tile)
  assert.ok(b);assert.equal(park.cash,50000-def.cost)
  const [w,h]=dimensions(tile);assert.deepEqual([w,h],turn%2?[def.h,def.w]:[def.w,def.h])
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)assert.equal(park.at({col:3+x,row:5+y}).id,b.id)
  assert.equal(park.place(tile),undefined)
  assert.equal(park.place(p(kind,32,32),b.id),undefined);assert.equal(park.at(tile).id,b.id)
  assert.ok(park.place(p(kind,8,9,turn),b.id));assert.equal(park.at(tile),undefined)
  assert.equal(park.cash,50000-def.cost);park.remove(b.id);park.remove(b.id)
  assert.equal(park.cash,50000-def.cost/2);assert.equal(park.occupancy.size,0)
  park.cash=50000
 }
}
const park=new Park()
assert.equal(park.place(p('tree',15,31)),undefined)
assert.equal(park.place(p('wheel',30,30,1)),undefined)
const b=park.place(p('burger',15,27)),a=park.place(p('road',15,30))
const diagonal=park.place(p('road',14,29))
assert.equal(park.connected(b),false);assert.equal(park.connected(diagonal),false)
const bridge=park.place(p('road',15,29))
assert.ok(park.connected(b));assert.ok(park.connected(diagonal))
park.remove(a.id);assert.equal(park.connected(b),false)
park.place(p('road',15,30));park.place(p('road',13,27),bridge.id);assert.equal(park.connected(b),false)
assert.deepEqual([0,1,2,3].map(t=>doorway(p('wheel',5,5,t))),[{col:7,row:8},{col:4,row:7},{col:7,row:4},{col:8,row:7}])
park.cash=49;assert.equal(park.place(p('road',0,0)),undefined);assert.equal(park.cash,49)
assert.deepEqual(roadStroke({col:5,row:7},p('road',2,7)).map(c=>c.col),[4,3,2])
console.log('9 types × 4 rotations, finance, validation, movement, refunds, entrance and road connectivity passed.')

// Every catalog model can be instantiated independently of the simulation.
const {prefab}=await import('../app/src/prefabs.ts')
const {Box3}=await import('three')
for(const def of Object.values(catalog)){
 const model=prefab(def.model)
 assert.ok(!new Box3().setFromObject(model).isEmpty())
 assert.notEqual(prefab(def.model),model)
}

const relocating=new Park()
const wheel=relocating.place(p('wheel',10,10))
const tree=relocating.place(p('tree',10,14))
relocating.cash=0
assert.equal(relocating.place(p('wheel',10,10,1),wheel.id),undefined)
assert.deepEqual(relocating.at({col:14,row:12}),wheel)
relocating.remove(tree.id)
assert.ok(relocating.place(p('wheel',10,10,1),wheel.id))
assert.equal(relocating.at({col:14,row:12}),undefined)
assert.equal(relocating.cash,75)
