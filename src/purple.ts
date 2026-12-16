import * as T from 'three'
import { oval, shape } from './render.ts'
import { liquid } from './models.ts'
import type { makeCourses } from './courses.ts'
import type { makeEffects } from './effects.ts'

type Player={x:number,s:number,y:number,speed:number,lives:number,grounded:boolean,checkpoint:number}
let audio:AudioContext|undefined
export function enableAudio() {
  if(!window.AudioContext) return
  try { audio ??= new AudioContext() } catch { return }
  if(audio.state==='suspended') void audio.resume().catch(()=>{ /* The browser may require another gesture. */ })
}
window.addEventListener('pointerdown',enableAudio)
function splash() {
  if(audio?.state!=='running') return
  const noise = audio.createBuffer(1,Math.floor(audio.sampleRate*.45),audio.sampleRate)
  const samples = noise.getChannelData(0)
  for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*(1-i/samples.length)**3
  const source = audio.createBufferSource()
  source.buffer = noise
  const filter = audio.createBiquadFilter()
  filter.type='bandpass'
  filter.frequency.setValueAtTime(380,audio.currentTime)
  filter.frequency.exponentialRampToValueAtTime(4300,audio.currentTime+.24)
  const gain = audio.createGain()
  gain.gain.value=.45
  source.connect(filter).connect(gain).connect(audio.destination)
  source.start()
}

export function makePurpleHazards({purple,beasts,fumes,addSuckers,routes}:ReturnType<typeof makeCourses>,
  effects:Pick<ReturnType<typeof makeEffects>,'pop'>) {
  const course=routes.purple
  const strikeZone = new T.Group()
  purple.add(strikeZone)
  const violetRing = new T.Mesh(new T.RingGeometry(1.05,1.3,48),new T.MeshBasicMaterial({color:0xe546ff}))
  violetRing.rotation.x = -Math.PI/2
  strikeZone.add(violetRing)
  const arms = [-1,1].map(side => {
    const pivot = new T.Group()
    strikeZone.add(pivot)
    pivot.position.set(side*5,.25,0)
    const points=Array.from({length:16},(_,n)=>({
      p:new T.Vector3(-side*n*.32,.24*Math.sin(n*.4),0),r:.55-n*.021
    }))
    const tube=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(({p})=>p)),30,1,18)
    const {position,normal}=tube.attributes
    for(let i=0;i<position.count;i++) {
      const radius=.55-.315*Math.floor(i/19)/30
      const v=new T.Vector3().fromBufferAttribute(position,i)
      v.addScaledVector(new T.Vector3().fromBufferAttribute(normal,i),radius-1)
      position.setXYZ(i,v.x,v.y,v.z)
    }
    shape(pivot,tube,0xac29e8,0,0,0)
    for(const {p,r} of [points[0],points[15]]) oval(pivot,0xac29e8,p.x,p.y,p.z,r,r,r)
    addSuckers(pivot,points)
    return pivot
  })
  const waterGeo = new T.PlaneGeometry(90,160,90,160)
  waterGeo.rotateX(-Math.PI/2)
  const water = shape(purple,waterGeo,0x832dda,0,-6,-38)
  const waterMap=liquid(water,14)
  water.material.flatShading = true
  water.material.roughness = .28
  const pebble = shape(purple,new T.DodecahedronGeometry(.32),0x554760,0,0,0)
  const ripple = shape(purple,new T.RingGeometry(.9,1,48),0xf5caff,0,-5.75,0)
  ripple.rotation.x = -Math.PI/2
  ripple.material.transparent = true
  ripple.castShadow = false
  const drops = Array.from({length:12},()=>oval(purple,0xdfa6ff,0,0,0,.09,.16,.09))
  function updateWater(t:number,previous:number,s:number) {
    waterMap.offset.y=t*.03
    const pos = waterGeo.attributes.position
    for(let i=0;i<pos.count;i++) {
      pos.setY(i,.14*Math.sin(pos.getX(i)*.9+t*2)+.09*Math.cos(pos.getZ(i)*1.6+t*3))
    }
    pos.needsUpdate = true
    const age = t%4
    if(previous===0 || age<previous%4) {
      pebble.position.set(Math.floor(t/4)%2 ? -3.4 : 3.4,8,-s-5)
    }
    pebble.visible = age<1.2
    pebble.position.y = 8-14*(age/1.2)**2
    pebble.rotation.x = t*5
    if(previous%4<1.2 && age>=1.2) splash()
    const u = age-1.2
    ripple.visible = u>=0 && u<1
    ripple.position.set(pebble.position.x,-5.75,pebble.position.z)
    ripple.scale.setScalar(.25+u*2)
    ripple.material.opacity = 1-u
    drops.forEach((drop,i)=>{
      drop.visible = u>=0 && u<.7
      drop.position.set(pebble.position.x+Math.sin(i*2.4)*u*2,-6+u*(6+i%3-11*u),
        pebble.position.z+Math.cos(i*2.4)*u*2)
    })
  }
  let purpleTime = 0
  let caught = false
  function tick(dt:number,lastY:number,player:Player) {
    const {x,s,checkpoint}=player
    const before = purpleTime
    purpleTime += dt
    updateWater(purpleTime,before,s)
    fumes.forEach((mist,i) => {
      const t = (purpleTime*.2+i*.21)%1
      mist.position.y = -6+10*t
      mist.rotation.y = purpleTime+i
      mist.material.opacity = .44*Math.sin(Math.PI*t)
    })
    const pad = course[checkpoint].platform
    if(player.grounded && (x-pad.position.x)*(course[checkpoint].spikeSide??0)>=1) {
      player.lives = 0
      return
    }
    for(const {body:beast,home,side,pad} of beasts) {
      if(!beast.visible) continue
      const p = beast.position
      const localX = x-pad.position.x
      const chase = Math.abs(s+home.z)<2.2 && player.y>=0
      const phase = purpleTime*2+home.z
      const tx = T.MathUtils.clamp(chase ? localX : Math.sin(phase),
        side===-1 ? -.5 : -1.15,side===1 ? .5 : 1.15)
      const tz = home.z+(chase ? T.MathUtils.clamp(-s-home.z,-1,1) : .6*Math.cos(phase))
      const step = Math.min(1,dt*(chase ? 2.4 : 1.55)/Math.max(.001,Math.hypot(tx-p.x,tz-p.z)))
      p.x += (tx-p.x)*step
      p.z += (tz-p.z)*step
      p.y = .46+.07*Math.abs(Math.sin(phase*4))
      beast.rotation.y = chase ? Math.atan2(localX-p.x,-s-p.z) : .4*Math.cos(phase)
      if(Math.hypot(localX-p.x,s+p.z)>.7) continue
      const stomp=lastY>.9 && player.y<=.9 && player.speed<0
      if(!stomp && !player.grounded) continue
      const drift=p.x<localX ? -1.35 : 1.35
      effects.pop(beast,0xf29dff,stomp ? 0 : drift)
      if(stomp) {
        player.speed = 5
        player.y = .9
        player.grounded = false
      } else {
        player.lives = Math.max(0,player.lives-.5)
      }
    }
    if(Math.floor(before/10)!==Math.floor(purpleTime/10)) {
      strikeZone.position.set(x,.055,-s)
      strikeZone.visible = true
    }
    if(!strikeZone.visible) return
    const age = purpleTime%10
    const angle = 1.4*T.MathUtils.clamp((3-age)/.32,0,1)
    arms[0].rotation.z = angle
    arms[1].rotation.z = -angle
    if(age>=3 && before%10<3) {
      caught = Math.hypot(x-strikeZone.position.x,s+strikeZone.position.z)<=1.3
    }
    if(age>=3.55) strikeZone.visible = false
  }
  function reset() {
    caught=strikeZone.visible=false
    purpleTime=0
    for(const {body,home} of beasts) {
      body.visible=true
      body.position.copy(home)
    }
  }
  return {
    tick, reset,
    hide(){ strikeZone.visible=false },
    get caught(){ return caught },
    get countdown(){ return strikeZone.visible ? Math.max(0,Math.ceil(3-purpleTime%10)) : 0 },
    release(dt:number) {
      purpleTime+=dt
      return purpleTime%10>=3.7
    }
  }
}
