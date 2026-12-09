// A temporary production build seeds the same Park, simulation, renderer and UI.
import {build,preview} from 'vite'
import {chromium} from 'playwright-core'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {OrthographicCamera,Vector3} from 'three'
const dir=await mkdtemp(tmpdir()+'/visitor-bench-')
const entry=await readFile('tests/visitor-fixture.txt','utf8')
await build({plugins:[{name:'visitor-fixture',enforce:'pre',transform(source,id){
 if(id.endsWith('/src/entry.ts'))return entry
 // Observe final character positions for pointer input in the test camera.
 if(id.endsWith('/src/people.ts'))return source.replace('body.updateMatrix()','body.updateMatrix();g.screenTestPosition=body.position.toArray()')
}}],build:{outDir:dir}})
const server=await preview({base:'/test/',build:{outDir:dir},preview:{host:'127.0.0.1',port:4217,strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 for(const [width,height,touch,n] of [[1280,800,false,10],[1280,800,false,25],[1280,800,false,50],[390,844,true,25],[844,390,true,25]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto('http://127.0.0.1:4217/test/?n='+n)
  await page.locator('#guests').waitFor();await page.waitForFunction(n=>Number(document.querySelector('#guests').textContent)===n,n)
  await page.click('#settings');await page.check('#perf');await page.click('#settings')
  const fps=await page.evaluate(()=>new Promise(resolve=>{
   let frames=0,start
   function sample(now){if(start===undefined)start=now;else frames++;if(now-start<6000)requestAnimationFrame(sample);else resolve((frames*1000/(now-start)).toFixed(1))}
   requestAnimationFrame(sample)
  }))
  const actual=Number(await page.locator('#guests').textContent());assert.ok(actual>=n-1&&actual<=n)
  console.log(width,height,actual,'guests',await page.evaluate(()=>[...window.fixturePark.rides.values()].map(r=>r.state).join('/')),fps,'mean FPS',await page.locator('#stats').textContent())
  if(n===25||touch){
   const b=await page.locator('#park').boundingBox(),aspect=b.width/b.height,span=Math.max(32,57/aspect)
   const camera=new OrthographicCamera(-span*aspect/2,span*aspect/2,span/2,-span/2,.1,300)
   camera.position.set(29,34,43);camera.lookAt(0,0,0);camera.updateMatrixWorld()
   const inspect=page.locator('#inspect')
   if(touch)await inspect.tap();else await inspect.click()
   let inspected=false
   for(let attempt=0;attempt<8&&!inspected;attempt++){
    const guest=await page.evaluate(()=>{const all=[...window.fixtureGuests.guests.values()];return (all.find(g=>g.state==='Queuing')??all.find(g=>g.state==='Boarding')??all[0])?.screenTestPosition})
    if(guest){
     const projected=new Vector3(guest[0],guest[1]+.58,guest[2]).project(camera)
     const x=b.x+(1+projected.x)*b.width/2,y=b.y+(1-projected.y)*b.height/2
     if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
    }
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    inspected=(await page.locator('#guestInfo').textContent()).includes('餘額')
   }
   assert.ok(inspected,'visitor wallet and ride state visible')
   if(touch)await inspect.tap();else await inspect.click()
   const v=new Vector3(15-15.5,0,5-15.5).project(camera),sx=b.x+(1+v.x)*b.width/2,sy=b.y+(1-v.y)*b.height/2
   if(touch)await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy)
   await page.waitForFunction(()=>document.querySelector('#rideDetails')?.textContent.includes('收入'))
   await page.waitForFunction(()=>document.querySelector('#rideDetails')?.textContent.includes('有遊客使用'))
   assert.ok(await page.locator('[data-action=move]').isDisabled())
   assert.ok(await page.locator('[data-action=remove]').isDisabled())
   const toggle=page.locator('[data-action=operate]')
   if(touch)await toggle.tap();else await toggle.click()
   assert.match(await toggle.textContent(),/開放營運/)
   if(touch)await toggle.tap();else await toggle.click()
   await page.screenshot({path:'screenshots/m04-'+(touch?(width>height?'landscape':'portrait'):'desktop')+'.png'})
   const paused=await page.evaluate(async()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    const clock=window.fixtureGuests.time,money=window.fixturePark.cash
    await new Promise(resolve=>setTimeout(resolve,1200))
    const stable=clock===window.fixtureGuests.time&&money===window.fixturePark.cash
    const resumed=performance.now();delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))
    await new Promise(resolve=>requestAnimationFrame(resolve))
    return stable&&window.fixtureGuests.time-clock<=(performance.now()-resumed)/1000+1/30
   })
   assert.ok(paused)
   await page.click('#settings');await page.uncheck('#guestMode')
   assert.equal(await page.evaluate(()=>window.fixtureGuests.enabled),false)
  }
  assert.deepEqual(errors,[]);await page.close()
 }
}finally{await browser.close();await server.close();await rm(dir,{recursive:true})}
