import type { Pose } from './animation.ts'
import { levels, stages, type StageId, type LevelId } from './levels.ts'

export type Area=LevelId | `${StageId}-back`
const areas=new Set([
  ...Object.keys(levels),
  ...Object.entries(stages).filter(([,spec])=>spec.variant==='honey').map(([id])=>id+'-back')
])
export const controls=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter']
export const maxPeers=7
type Packet={id:string} & (
  {kind:'leave'} |
  {kind:'key',stage:Area,key:string,to:string,down:boolean} |
  {kind:'help',stage:Area} |
  {kind:'pose',stage:Area,index:number,position:number[],angle:number,pose:Pose}
)
function record(v:unknown):v is Record<string,unknown> {
  return !!v && typeof v==='object' && !Array.isArray(v)
}
function bounded(v:unknown,min:number,max:number):v is number {
  return typeof v==='number' && Number.isFinite(v) && v>=min && v<=max
}
function validId(id:unknown) {
  return typeof id==='string' && id.length===32 && /^[0-9a-f]+$/.test(id)
}
const ranges:Record<Exclude<keyof Pose,'supported'>,[number,number]>={
  time:[0,1e8], phase:[0,1], run:[0,1], turn:[-1,1], lean:[-2,2], air:[0,1],
  lead:[-1,1], fall:[0,1], up:[0,1], land:[0,1], velocity:[-100,100],
  rope:[0,1], climb:[0,1], slide:[0,1], boat:[0,1], win:[0,1]
}
const fields=Object.entries(ranges)
function validPose(v:unknown) {
  return record(v) && typeof v.supported==='boolean' && (v.lead===1 || v.lead===-1)
    && fields.every(([key,[min,max]])=>bounded(v[key],min,max))
}

// BroadcastChannel is shared by the origin. Treat even local messages as untrusted.
export function validPacket(p:unknown,self:string,count:number):p is Packet {
  if(!record(p) || p.id===self || !validId(p.id)) return false
  if(p.kind==='leave') return true
  if(typeof p.stage!=='string' || (!areas.has(p.stage))) return false
  const position=p.position
  switch(p.kind) {
    case 'help': return true
    case 'key': return p.to===self && typeof p.key==='string' && controls.includes(p.key) && typeof p.down==='boolean'
    case 'pose': return bounded(p.index,0,count-1) && Number.isInteger(p.index)
      && Array.isArray(position) && position.length===3
      && [0,1,2].every(i=>bounded(position[i],-1024,1024))
      && bounded(p.angle,-1e8,1e8) && validPose(p.pose)
    default: return false
  }
}
