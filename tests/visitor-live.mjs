// Start from the empty production game and construct a reachable ride through its UI.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {OrthographicCamera,Vector3} from 'three'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:960,height:700},ignoreHTTPSErrors:process.env.TEST_PROXY_CA==='1'})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:4173/test/')
 const press=a=>page.locator('[data-action="'+a+'"]').click()
 async function place(category,kind,col,row){
  await press('cat-'+category);await press('kind-'+kind)
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  const b=await page.locator('#park').boundingBox(),aspect=b.width/b.height,span=Math.max(32,57/aspect)
  const cam=new OrthographicCamera(-span*aspect/2,span*aspect/2,span/2,-span/2,.1,300)
  cam.position.set(29,34,43);cam.lookAt(0,0,0);cam.updateMatrixWorld()
  const p=new Vector3(col-15.5,0,row-15.5).project(cam)
  await page.mouse.click(b.x+(p.x+1)*b.width/2,b.y+(1-p.y)*b.height/2)
  await press('confirm');await press('cancel')
 }
 assert.equal(await page.locator('#guestMode').isChecked(),false)
 await place('道路','road',15,30);await place('遊樂設施','carousel',14,26)
 await page.click('#settings');await page.check('#guestMode')
 await page.waitForFunction(()=>Number(document.querySelector('#cash').textContent.replace(/[^0-9]/g,''))>43950)
 await page.uncheck('#guestMode');await page.waitForFunction(()=>document.querySelector('#guests').textContent==='0')
 const cash=Number((await page.locator('#cash').textContent()).replace(/[^0-9]/g,''));assert.ok(cash>43950);assert.equal((cash-43950)%15,0)
 assert.deepEqual(errors,[]);console.log('Production carousel receipts after shutdown:',cash-43950)
}finally{await browser.close()}
