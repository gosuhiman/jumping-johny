import type { PlayerView } from './context.ts'
import * as T from 'three'
import { prop } from './models.ts'

export function makeSlide({sky,shape,hero,actor,camera,info,pressed}:PlayerView & {sky:T.Group,pressed:(a:string,b:string)=>number}) {
  const slideDuration = 5
  const forkStart = .4
  const forkEnd = .75
  let choice = -1
  function slidePoint(t:number,branch:number) {
    let offset
    if(t<forkStart) {
      const a = Math.PI*t/forkStart
      offset = 5*Math.sin(2*a)*Math.sin(a)
    } else if(t<forkEnd) {
      const a = Math.PI*(t-forkStart)/(forkEnd-forkStart)
      offset = branch*7*Math.sin(a)**2
    } else {
      const a = Math.PI*(t-forkEnd)/(1-forkEnd)
      offset = -3*Math.sin(2*a)*Math.sin(a)
    }
    const ramp = Math.max(0,(t-.94)/.06)
    return new T.Vector3(offset,-57*t+2.5*ramp*ramp,-46.6-80*t)
  }
  function buildSlide(start:number,end:number,branch=0) {
    const vertices = [], indices = [], colors = []
    const rails:T.Vector3[][] = [[],[]]
    const steps = Math.round((end-start)*320)
    for(let i=0;i<=steps;i++) {
      const t = start+(end-start)*i/steps
      const p = slidePoint(t,branch)
      const gap = Math.abs(p.x)
      for(let j=0;j<=16;j++) {
        const inner = branch*(j-8)<0
        const u = (j-8)/8*(inner ? Math.min(1,gap/1.65) : 1)
        const v = p.clone()
        v.x += 1.65*u
        v.y += .88*u**4
        if((j===0 || j===16) && (!inner || gap>=1.65)) rails[j/16].push(v)
        vertices.push(v.x,v.y,v.z)
        const chevron = (i+Math.abs(j-8)*.6)%24<3
        const stripe = i%24>=12 && i%24<=13
        const color = new T.Color(chevron || stripe ? 0x071c62 : Math.abs(u)>.7 ? 0x1264e9 : 0x17bcff)
        colors.push(color.r,color.g,color.b)
        const k = i*17+j
        if(i && j) indices.push(k-18,k-17,k,k-18,k,k-1)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const slide = new T.Mesh(geo,new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,roughness:.27,metalness:.16
    }))
    slide.receiveShadow = slide.castShadow = true
    sky.add(slide)
    for(const rail of rails) {
      shape(sky,new T.TubeGeometry(new T.CatmullRomCurve3(rail),steps,.12,8),0x102e8b,0,0,0)
    }
  }
  buildSlide(0,forkStart)
  buildSlide(forkStart,forkEnd,-1)
  buildSlide(forkStart,forkEnd,1)
  buildSlide(forkEnd,1)
  for(let i=0;i<32;i++) {
    const p=slidePoint(i/32,0)
    prop(sky,'Cumulus',(i%2?1:-1)*(13+i%6),p.y-7-i%4,p.z).scale.set(4,2,3)
  }
  const rampEnd = slidePoint(1,0)
  const landingY = -64
  const finishZ = rampEnd.z-12
  prop(sky,'Cloud',0,landingY,finishZ).scale.set(4,1.6,4)
  prop(sky,'Finish',0,landingY,finishZ-2)
  let rideTime:number|null = null
  let entrance:T.Vector3
  function ride(dt:number) {
    if(rideTime===null) return false
    rideTime += dt
    const approach = .4
    const progress = T.MathUtils.clamp((rideTime-approach)/(slideDuration-approach),0,1)
    const t = progress*(.65+.35*progress)
    if(t<forkStart) {
      if(pressed('ArrowLeft','KeyA')) choice = -1
      if(pressed('ArrowRight','KeyD')) choice = 1
      info.textContent = choice<0 ? '← Lewa trasa · Zmień →' : 'Zmień ← · Prawa trasa →'
    } else info.textContent = t<forkEnd ? (choice<0 ? 'W lewo!' : 'W prawo!') : 'Do flagi!'
    const p = slidePoint(t,choice)
    const dir = slidePoint(Math.min(1,t+.005),choice).sub(slidePoint(Math.max(0,t-.005),choice)).normalize()
    const air = Math.min(1,Math.max(0,rideTime-slideDuration))
    // Reach the lip on top of the cloud before following the downhill curve.
    if(rideTime<approach) p.lerp(entrance,1-rideTime/approach)
    const seat = .19*T.MathUtils.smoothstep(rideTime,0,approach)
    p.z -= 12*air
    p.y += seat+(landingY-rampEnd.y-seat)*air+14*air*(1-air)
    hero.position.copy(p)
    const pose=air===0?'slide':air<1?'air':'win'
    actor.move(pose,0,0,4.5-22*air,-.28*dir.x,Math.atan2(-dir.x,-dir.z))
    // See past the uphill rim and the rider's head on steep sections.
    const side=T.MathUtils.smoothstep(rideTime,0,1.15)*(1-T.MathUtils.smoothstep(air,0,1))
    const angle=2.28*side
    const distance=5.3-1.55*side
    camera.position.set(p.x+distance*Math.sin(angle),p.y+4.6-side,p.z+distance*Math.cos(angle))
    camera.lookAt(p.x,p.y+.25+.42*side,p.z-2.2+2.2*side)
    if(air===1) {
      info.textContent='Za chwilę kraina macek!'
      return true
    }
  }
  return {
    get active(){ return rideTime!==null },
    begin(x:number,s:number) {
      entrance=new T.Vector3(x,0,-s)
      choice=-1
      rideTime=0
      ride(0)
    },
    cancel(){ rideTime=null },
    update:ride
  }
}
