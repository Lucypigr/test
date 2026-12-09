export const fares={
 carousel:{capacity:12,duration:15,lineLimit:24,price:15},
 wheel:{capacity:16,duration:25,lineLimit:32,price:25},
 ship:{capacity:12,duration:20,lineLimit:24,price:20}
}
export type RideKind=keyof typeof fares
export const rideLabels={Closed:'停止營運',Idle:'等待遊客',Boarding:'登乘中',Running:'運轉中',Unloading:'下乘中'}
export interface Receipt{time:number;ride:number;guest:number;batch:number;amount:number}
export class Ride{
 spec:typeof fares[RideKind]
 open=true
 state:keyof typeof rideLabels='Idle'
 queue:number[]=[]
 seats:number[]=[]
 remaining=0
 served=0
 revenue=0
 batch=0
 constructor(kind:RideKind){this.spec=fares[kind]}
 get busy(){return this.queue.length>0||this.seats.length>0}
 get available(){return this.open&&this.queue.length<this.spec.lineLimit}
}
