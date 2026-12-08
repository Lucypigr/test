import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {OrthographicCamera,Vector3} from 'three'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:4173/test/')
 const b=await page.locator('#park').boundingBox(),aspect=b.width/b.height,span=Math.max(32,57/aspect)
 const camera=new OrthographicCamera(-span*aspect/2,span*aspect/2,span/2,-span/2,.1,300)
 camera.position.set(29,34,43);camera.lookAt(0,0,0);camera.updateMatrixWorld()
 async function clickWorld(x,z){
  const p=new Vector3(x,0,z).project(camera)
  await page.mouse.click(b.x+(p.x+1)*b.width/2,b.y+(1-p.y)*b.height/2)
 }
 for(const [col,row] of [[0,0],[31,31],[8,23]]){
  await clickWorld(col-15.5,row-15.5)
  assert.equal(await page.locator('#coord').textContent(),`X ${col}　 Y ${row}`)
 }
 await clickWorld(-17,4)
 assert.equal(await page.locator('#coord').textContent(),'X 8　 Y 23')
 console.log('Three known coordinates and outside-land rejection passed.')
}finally{await browser.close()}
