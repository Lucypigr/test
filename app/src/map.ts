export const size=32, half=size/2
export const terrain=new Uint8Array(size*size)
export function cell(x:number,z:number){
 const col=Math.floor(x+half),row=Math.floor(z+half)
 return col>=0&&row>=0&&col<size&&row<size?{col,row}:null
}
