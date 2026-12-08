import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {half,size} from './map'
export function landscape(scene:T.Scene){
 let seed=540
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const batches=new Map<string,T.BufferGeometry[]>()
 function part(g:T.BufferGeometry,x:number,y:number,z:number,color:string,rz=0){
  g.rotateZ(rz).translate(x,y,z)
  const list=batches.get(color)??[];list.push(g);batches.set(color,list)
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>part(new T.BoxGeometry(w,h,d),x,y,z,c)
 const pole=(x:number,y:number,z:number,r:number,h:number,c:string)=>part(new T.CylinderGeometry(r,r*1.08,h,16),x,y,z,c)
 box(0,-.66,0,36.6,.82,36.6,'#998773');box(0,-.23,0,36.7,.13,36.7,'#c5b59c');box(0,-.12,0,36.55,.16,36.55,'#aca991')
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d')!,im=ctx.createImageData(1024,1024)
 for(let i=0;i<im.data.length;i+=4){
  const x=(i/4)%1024,y=Math.floor(i/4096),n=(rand()-.5)*24+3*Math.sin(x/35+y/46)+3*Math.cos(y/67)+4*(Math.floor(x/64)%2)
  im.data.set([141+n,159+n,100+n,255],i)
 }
 ctx.putImageData(im,0,0);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 const lawn=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshStandardMaterial({map:texture}));lawn.rotation.x=-Math.PI/2;lawn.receiveShadow=true;scene.add(lawn)
 const grid=new T.GridHelper(size,size,0x61734f,0x61734f);grid.position.y=.012;grid.material.transparent=true;grid.material.opacity=.38;scene.add(grid)
 const stone='#c7bfaa',iron='#394b40',gold='#bc975a',cream='#efe3c6',red='#a75542'
 for(let s of [-1,1]){
  box(s*16.1,.07,0,.2,.19,32.4,stone);box(0,.07,s*16.1,32.4,.19,.2,stone)
  for(let j=-16;j<=16;j+=.5){
   if(s<0||Math.abs(j)>3) pole(j,.35,s*16.2,.037,.7,iron)
   pole(s*16.2,.35,j,.037,.7,iron)
  }
  for(let h of [.25,.65]){
   box(s*16.2,h,0,.08,.075,32.4,iron)
   if(s<0) box(0,h,-16.2,32.4,.075,.08,iron)
   else for(let side of [-1,1])box(side*9.65,h,16.2,13.1,.075,.08,iron)
  }
 }
 for(let x=-2;x<2;x++)box(x+.5,.035,15.5,.985,.07,.985,stone)
 // Gatehouse, ticket windows and striped canvas canopies.
 box(0,.01,17.1,9,.13,2.7,stone)
 for(const s of [-1,1]){
  const x=s*3.2
  box(x,.87,16.95,1.65,1.67,1.38,cream);box(x,.77,17.66,1.22,.83,.06,'#50635b')
  box(x,.33,17.73,1.4,.12,.22,gold);box(x,1.76,16.95,1.93,.2,1.64,iron)
  for(let k=0;k<9;k++)box(x-.84+k*.21,1.48,17.83,.21,.14,.56,k%2?cream:red)
  pole(s*2.05,1.35,16.7,.16,2.7,iron);pole(s*2.05,2.77,16.7,.21,.18,gold)
 }
 const sign=document.createElement('canvas');sign.width=1024;sign.height=200;const c=sign.getContext('2d')!
 c.fillStyle='#254735';c.fillRect(0,0,1024,200);c.strokeStyle='#ddc18a';c.lineWidth=7;c.strokeRect(10,10,1004,180);c.fillStyle='#f3e7c4';c.textAlign='center';c.font='bold 104px Georgia';c.fillText('TINY PARK',512,135)
 const st=new T.CanvasTexture(sign);st.colorSpace=T.SRGBColorSpace
 box(0,2.51,16.7,4.35,.89,.22,iron)
 const plaque=new T.Mesh(new T.PlaneGeometry(4.35,.89),new T.MeshStandardMaterial({map:st}));plaque.position.set(0,2.51,16.82);scene.add(plaque)
 for(const s of [-1,1])for(let j=-15;j<=15;j+=5){
  for(const [x,z] of [[s*17.15,j],[j,s*17.15]]){
   if(z>16&&Math.abs(x)<5)continue
   pole(x,.67,z,.13,1.5,'#726448')
   for(let k=0;k<14;k++){
    const a=k*2.4,r=.64*Math.sqrt(rand())
    const g=new T.SphereGeometry(.46+rand()*.27,12,9);g.scale(1,1.25,1)
    part(g,x+Math.cos(a)*r,1.55+rand()*.94,z+Math.sin(a)*r,['#61734c','#778151','#798857','#526b48'][k%4])
   }
  }
 }
 const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=128
 const leafCtx=leafCanvas.getContext('2d')!
 leafCtx.fillStyle='#ddddcf';leafCtx.fillRect(0,0,128,128)
 for(let i=0;i<4200;i++){
  const shade=Math.floor(164+rand()*90)
  leafCtx.fillStyle=`rgb(${shade},${shade},${shade-10})`
  leafCtx.fillRect(rand()*128,rand()*128,1+rand()*3,1+rand()*2)
 }
 const leaves=new T.CanvasTexture(leafCanvas);leaves.colorSpace=T.SRGBColorSpace
 const foliage=new Set(['#61734c','#778151','#798857','#526b48'])
 for(const [color,parts] of batches){
  const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({color,roughness:.88,map:foliage.has(color)?leaves:null}));mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);parts.forEach(g=>g.dispose())
 }
 const floor=new T.Mesh(new T.PlaneGeometry(600,600),new T.MeshStandardMaterial({color:'#dfdccc'}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.08;floor.receiveShadow=true;scene.add(floor)
 return grid
}
