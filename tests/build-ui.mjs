import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {OrthographicCamera,Vector3} from 'three'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
for(const [name,width,height,touch] of [['desktop',1280,800,false],['portrait',390,844,true],['landscape',844,390,true]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:4173/test/')
 const press=async a=>{const b=page.locator('[data-action="'+a+'"]');if(touch)await b.tap();else await b.click()}
 async function tile(col,row){
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const b=await page.locator('#park').boundingBox(),aspect=b.width/b.height,span=Math.max(32,57/aspect)
  const camera=new OrthographicCamera(-span*aspect/2,span*aspect/2,span/2,-span/2,.1,300)
  camera.position.set(29,34,43);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  const v=new Vector3(col-15.5,0,row-15.5).project(camera),x=b.x+(1+v.x)*b.width/2,y=b.y+(1-v.y)*b.height/2
  if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y)
 }
 async function balance(value){assert.equal(await page.locator('#cash').textContent(),'$'+value.toLocaleString('en-US'))}
 await press('cat-遊樂設施');await press('kind-wheel');await tile(8,8);await press('rotate');await balance(50000)
 await press('confirm');await balance(38000);await tile(8,8);assert.ok(await page.locator('[data-action=confirm]').isDisabled());await press('cancel')
 await tile(8,8);await press('move');await tile(9,10);await press('confirm');await balance(38000)
 await press('cat-道路');await press('kind-road');await tile(15,30);await press('confirm');await tile(15,22);await press('confirm');await balance(37550);await press('cancel')
 await press('cat-遊樂設施');await press('kind-carousel');await tile(18,15);await press('confirm');await balance(31550);await press('cancel')
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))))
 await page.screenshot({path:'screenshots/m02-'+name+'.png'})
 await tile(9,10);await press('remove');await balance(31550);await press('refund');await balance(37550)
 assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log(name,'construction, rotation, move, line paving, refund passed');await page.close()
}
}finally{await browser.close()}
