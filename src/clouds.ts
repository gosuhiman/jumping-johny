import type { Beam } from './courses.ts'

const recoverySeconds=4
export const cloudDuration=1

export function resetClouds(course:Beam[]) {
  for(const beam of course) {
    if(!beam.cloud) continue
    beam.cloud.strength=1
    beam.platform.visible=true
  }
  updateClouds(course,-1,0)
}

// Only the occupied cloud drains. A hidden cloud stays intangible until fully restored.
export function updateClouds(course:Beam[],standing:number,dt:number) {
  let remaining:number|undefined
  course.forEach(({cloud,platform},i)=>{
    if(!cloud) return
    const change=i===standing ? -dt/cloudDuration : dt/recoverySeconds
    const strength=cloud.strength+change
    const left=cloud.strength=strength<1e-8 ? 0 : strength>1-1e-8 ? 1 : strength
    if(left===0 || left===1) platform.visible=left===1
    const {bar}=cloud
    bar.scale.x=left
    bar.position.x=(left-1)*1.05
    bar.material.color.set(left<.33 ? 0xff2444 : left<.66 ? 0xffbc22 : 0x21df85)
    if(i===standing) remaining=left*cloudDuration
  })
  return remaining
}
