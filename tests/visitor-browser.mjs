// A temporary production build seeds the same Park, simulation, renderer and UI.
import {build,preview} from 'vite'
import {chromium} from 'playwright-core'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {OrthographicCamera,Vector3} from 'three'
const dir=await mkdtemp(tmpdir()+'/visitor-bench-')
const entry=await readFile('tests/visitor-fixture.txt','utf8')
await build({plugins:[{name:'visitor-fixture',enforce:'pre',transform(_,id){if(id.endsWith('/src/entry.ts'))return entry}}],build:{outDir:dir}})
const server=await preview({base:'/test/',build:{outDir:dir},preview:{host:'127.0.0.1',port:4217,strictPort:true}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 for(const [width,height,touch,n] of [[1280,800,false,10],[1280,800,false,25],[1280,800,false,50],[390,844,true,10]]){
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
  assert.equal(Number(await page.locator('#guests').textContent()),n)
  console.log(width,height,n,'guests',fps,'mean FPS',await page.locator('#stats').textContent())
  if(n===25||touch){
   if(touch)await page.tap('#inspect');else await page.click('#inspect')
   const {x,z}=await page.evaluate(()=>[...window.fixtureGuests.guests.values()][0])
   const b=await page.locator('#park').boundingBox(),aspect=b.width/b.height,span=Math.max(32,57/aspect)
   const camera=new OrthographicCamera(-span*aspect/2,span*aspect/2,span/2,-span/2,.1,300)
   camera.position.set(29,34,43);camera.lookAt(0,0,0);camera.updateMatrixWorld()
   const v=new Vector3(x-15.5,.7,z-15.5).project(camera),sx=b.x+(1+v.x)*b.width/2,sy=b.y+(1-v.y)*b.height/2
   if(touch)await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy)
   await page.waitForFunction(()=>document.querySelector('#guestInfo').textContent.includes('遊客 #'))
   if(!touch){await page.mouse.move(sx,sy);await page.mouse.wheel(0,-340);await page.waitForTimeout(800)}
   await page.screenshot({path:'screenshots/m03-'+(touch?'portrait':'desktop')+'.png'})
   await page.click('#settings');await page.uncheck('#guestMode')
   assert.equal(await page.evaluate(()=>window.fixtureGuests.enabled),false)
  }
  assert.deepEqual(errors,[]);await page.close()
 }
}finally{await browser.close();await server.close();await rm(dir,{recursive:true})}
