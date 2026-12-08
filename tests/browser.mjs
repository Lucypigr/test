import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
try{
 await mkdir('screenshots',{recursive:true})
 for(const [name,width,height,touch] of [['desktop',1280,800,false],['portrait',390,844,true],['landscape',844,390,true]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:4173/test/')
 assert.equal(await page.locator('#error').isVisible(),false)
 await page.screenshot({path:'screenshots/'+name+'.png'})
 const x=width/2,y=height/2
 async function pick(){if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)}
 await pick();const coord=page.locator('#coord');assert.match(await coord.innerText(),/X \d+/)
 const initial=await coord.innerText()
 await page.click('#grid');assert.equal(await page.getAttribute('#grid','aria-pressed'),'false')
 if(touch){
 const cdp=await page.context().newCDPSession(page)
 const event=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 await event('touchStart',[[x-20,y],[x+20,y]]);await event('touchMove',[[x-40,y-10],[x+40,y+10]]);await event('touchEnd',[])
 await event('touchStart',[[x,y]]);await event('touchMove',[[x+36,y+12]]);await event('touchEnd',[])
 }else{
 await page.mouse.move(x,y);await page.mouse.down({button:'right'});await page.mouse.move(x+60,y+10);await page.mouse.up({button:'right'});await page.mouse.wheel(0,-120)
 await page.keyboard.down('KeyD');await page.waitForTimeout(300);await page.keyboard.up('KeyD')
 }
 assert.equal(await coord.innerText(),initial);await pick()
 await page.click('#reset');await pick();assert.equal(await coord.innerText(),initial)
 await page.click('#settings');await page.check('#perf');await page.waitForTimeout(1400);console.log(name,'high',await page.locator('#stats').innerText())
 await page.selectOption('#quality',{label:'低'});await page.waitForTimeout(1400);console.log(name,'low',await page.locator('#stats').innerText())
 assert.equal(await coord.innerText(),initial);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
 assert.deepEqual(errors,[]);await page.close()
 }
}finally{await browser.close()}
