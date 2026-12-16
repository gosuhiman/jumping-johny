import { makeSlide } from './slide.js'
import { makeWorldMap } from './worldMap.js'
import { makeTransitions } from './transitions.ts'
import { makeEffects } from './effects.ts'
import { houseWall, makeHouseFade } from './house.ts'
import * as T from 'three'
import { makeTreetops } from './treetops.js'
import { makeTeam } from './team.js'
import { hero, dress, pulseEyes, waveFlags, plantMeadow, makeClearing, addBoards, wood, leafCover, prop, liquid, spiritMaterial } from './models.js'
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import { makeAnimator } from './animation.ts'
import { resolvePlatforms, stride, fall, jumpSpeed } from './platforms.ts'
import { courses as courseSpecs, stages, shortcut, beamX } from './levels.ts'
import { scene, camera, renderer, followWithSun, shape, box, oval, sphere } from './render.ts'

const meadow = new T.Group()
const volcano = new T.Group()
scene.add(meadow,volcano)
// Łąka i pagórki
plantMeadow(meadow,box(meadow,0x99db4c,0,-8.5,-12,160,1,160))
for(let i=0;i<24;i++) {
  const x = (i%2 ? 1 : -1)*(6+Math.random()*34)
  const z = 10-Math.random()*60
  oval(meadow,0x56c796,x,-9,-38-i%4*5,9,10+i%9,8)
  if(i<14) prop(meadow,'Cumulus',x,3+i%5,z).scale.set(4,1.4,2)
}

const lava = box(volcano,0xff4810,0,-6.5,-25,160,1,160)
liquid(lava,24,'magma')
const embers = []
for(let i=0;i<225;i++) {
  const x = Math.random()*44-22
  const z = 8-Math.random()*110
  if (i<65) {
    const spark = oval(volcano,0xffdd52,x*.5,-5,z,.06,.12,.06)
    spark.material.emissive.set(0xff9900)
    embers.push(spark)
  }
  if(Math.abs(x)>5 && !(x>0 && x<18 && z>-33)) {
    const h = 2+Math.random()*11
    const rock=prop(volcano,'Basalt',x,-6,z)
    rock.scale.set(1.16,h,1.16)
    rock.rotation.z = .15*Math.sin(i)
  }
}

const stones = [[3.5,1,1.35],[6.7,1.6,1.35],[9.1,4,1.4],[10,7.3,1.3],
  [9,10.5,1.3],[8.6,13.8,1.45],[11,16.3,1.4],[13.2,18.9,1.4],
  [13,22.5,2.1],[10,24.7,1.35],[6.7,25.6,1.35],[3.5,26,1.4]]
for(const [sx,d,h] of [[4.5,5,6],[4.6,8,7],[4.5,11,5],[4.4,14,7],
  [4.6,17,5],[5,20,7],[7.8,20,6],[15.9,13,6],[16.4,16,5],[16.5,20,7]]) {
  const pillar=prop(volcano,'Basalt',sx,-6,-d)
  pillar.scale.set(1.7,h+6,1.7)
  pillar.rotation.y=d
}
for(const [sx,d,r] of stones) {
  prop(volcano,'Basalt',sx,-6,-d).scale.set(r*.96,5.77,r*.96)
  prop(volcano,'SteppingStone',sx,0,-d).scale.set(r,1,r)
}
const loot = new T.Group()
const alcove = new T.Group()
volcano.add(alcove)
alcove.add(loot)
alcove.visible=false
loot.position.set(stones[8][0],0,-stones[8][1])
const coinShape = new T.CylinderGeometry(.28,.28,.11,20)
for(let stack=0;stack<7;stack++) {
  const a=stack*Math.PI/3
  const r=stack===6 ? 0 : .65
  for(let n=0;n<(stack===6 ? 8 : 3+stack%3);n++) {
    shape(loot,coinShape,n%2 ? 0xffc900 : 0xff9500,r*Math.cos(a),.06+.115*n,r*Math.sin(a))
  }
}
const bigCoin = shape(loot,coinShape,0xffdb16,0,1.52,0)
bigCoin.scale.setScalar(1.75)
bigCoin.rotation.x=Math.PI/2
bigCoin.material.emissive.set(0xbb6000)
const tree = new T.Group()
meadow.add(tree)
tree.position.set(-3.55,0,-13.2)
shape(tree,new T.CylinderGeometry(1.8,2,7.66,14),0x884325,0,-4.17,-1)
box(tree,0xd78b43,0,-.17,-.95,3.8,.34,5.3,.04)
const foliage = new T.Group()
tree.add(foliage)
const houseWalls=[]
function wall(...args) {
  const part=box(tree,...args)
  houseWalls.push(houseWall(part))
  return part
}
for(const side of [-1,1]) {
  oval(foliage,0x269449,side*1.35,.76,-1,1.05,1.42,1.85)
  oval(foliage,0x64c848,side*.95,.36,.83,1.14,1.05,.96)
  wall(0x884522,side*1.54,1.25,-2, .28,2.5,3.1)
  wall(0xc97931,side*1.14,1.2,-.44,.85,2.4,.18)
}
const hollow = new T.Group()
tree.add(hollow)
hollow.visible=false
shape(tree,new T.CylinderGeometry(2.15,2.4,7.66,16),0x743c21,0,-4.17,-4.65)
box(tree,0xb96933,0,-.17,-5.1,3.8,.34,3,.04)
for(const side of [-1,1]) wall(0x874325,side*1.72,1.24,-5,.34,2.5,3.4)
wall(0x82421f,0,1.23,-6.55,3.5,2.5,.25)
const door = box(tree,0x82421f,0,1.23,-3.56,3.3,2.5,.25)
const doorSurface=houseWall(door).surface
wall(0xffcf5a,0,2.25,-.36,3.2,.3,.22)
const roof = shape(foliage,new T.ConeGeometry(3,1.6,4),0xe84e36,0,3.22,-1.9)
roof.rotation.y=Math.PI/4
oval(foliage,0x37ad48,0,2.35,-3.8,2.15,1.65,1.35)
const fadeHouse=makeHouseFade(foliage,roof,houseWalls)
tree.traverse(part=>{
  if(!part.isMesh || part===roof) return
  if(part.parent===foliage) leafCover(part)
  else wood(part)
})
const treeLoot = loot.clone()
hollow.add(treeLoot)
treeLoot.position.set(0,0,-5.5)
treeLoot.scale.setScalar(.78)
const guards = []
function guardTreasure(pile) {
  for(const side of [-1,1]) {
    const body=prop(pile,'Imp',side*.68,.53,.85)
    body.traverse(part=>{
      if(!['Plum','Horn'].includes(part.material?.name)) return
      part.material=part.material.clone()
      part.material.color.set(part.material.name==='Plum'?0x3c2061:0xffbd30)
    })
    guards.push({pile,body,side})
  }
}
guardTreasure(loot)
guardTreasure(treeLoot)
let protection = 0
const guardPosition = new T.Vector3()
function guardHit(dt,lastY) {
  protection=Math.max(0,protection-dt)
  for(const {body,pile,side} of guards) {
    if(!body.visible || !pile.visible || !pile.parent.visible) continue
    body.position.x=side*(.57+.14*Math.sin(motionTime*3))
    body.getWorldPosition(guardPosition)
    if(Math.hypot(x-guardPosition.x,s+guardPosition.z)>.76) continue
    const top=guardPosition.y*2
    if(lastY>top && y<=top && speed<0) {
      effects.pop(body,0xffad43)
      speed=5
      y=top
      grounded=false
      return
    }
    if(grounded && protection===0) {
      lives=Math.max(0,lives-2)
      protection=1.5
      return
    }
  }
}
function collectTreasure(pile) {
  if(!pile.visible) return
  for(const guard of guards) {
    if(guard.pile!==pile || !guard.body.visible) continue
    const distance=pile===treeLoot ? .55 : 1.35
    effects.pop(guard.body,0xffad43,guard.side*distance)
  }
  effects.treasure(pile.getWorldPosition(new T.Vector3()))
  pile.visible=false
  points+=5
  showPoints()
  treasure.animate([
    {transform:'scale(1)'},{transform:'scale(1.2)',background:'#8f4900'},
    {transform:'scale(1)'}
  ],{duration:480,easing:'ease-out'})
}
const treasure = document.querySelector('#treasure')
let points = 0
let boosted = false
function showPoints() {
  treasure.textContent = 'Skarby · '+points+(points>=5 && !boosted && !treetops.world.visible ? '   I → 10 ♥' : '')
}
function center(beam) {
  return beam.platform.position.x
}
function makeCourse(track,count) {
  const finish = 6+7*count
  const course = [[-2,2,4]]
  for(let n=0;n<count;n++) {
    course.push([3.4+7*n,9+7*n,Math.max(1.5,2-.1*n)])
  }
  course.push([finish-2.6,finish+2,5])
  const surfaces=course.map(([a,b,w]) => {
    const platform = new T.Group()
    track.add(platform)
    addBoards(platform,a,b,w,0,12,track===volcano?'lava':'meadow')
    if(track===volcano) for(const side of [-1,1]) {
      box(platform,0xffbb60,side*(w/2-.09),.005,-(a+b)/2,.077,.012,b-a)
    }
    for(const s of [a+.4,b-.4]) {
      box(platform,0x985032,0,-4.25,-s,.6,7.8,.6)
      box(platform,0x864432,0,-.55,-s,w,.24,.48)
    }
    if(track===meadow) {
      for(const part of platform.children) if(!part.isInstancedMesh) wood(part)
    }
    box(platform,0x12bdbc,0,.01,-b+.25,w,.03,.35)
    if(track===meadow) for(const side of [-1,1]) {
      box(platform,0xfff4ce,side*.13,.032,-b+.25,.34,.02,.078).rotation.y=-side*.53
    }
    return {a,b,width:w,platform}
  })
  prop(track,'Finish',0,0,-finish)
  return surfaces
}
const sky = new T.Group()
scene.add(sky)
sky.visible = false
const recoverySeconds = 4
const cloudTimer = document.querySelector('#cloudTimer')
const cloudDuration = 1
cloudTimer.max = cloudDuration
function makeSky() {
  const path = []
  for(let n=0;n<=9;n++) {
    const cloud = new T.Group()
    sky.add(cloud)
    const d = n*5
    const width = n===0 || n===9 ? 4 : 2.8
    cloud.position.x = n===0 || n===9 ? 0 : .65*Math.sin(n*1.35)
    path.push({a:d-1.6,b:d+1.6,width,platform:cloud})
    prop(cloud,'Cloud',0,0,-d).scale.set(width/2,1,1.6)
    if(n>0 && n<9) {
      box(cloud,0x192a62,0,.018,-d+1.04,2.24,.036,.34)
      cloud.userData.bar = box(cloud,0x21df85,0,.045,-d+1.04,2.1,.025,.23)
    }
  }
  for(let n=0;n<65;n++) {
    const z = 10-Math.random()*90
    const x = (n%2 ? 1 : -1)*((z < -42 ? 15 : 6)+Math.random()*22)
    const h = Math.random()*14-11
    prop(sky,'Cumulus',x,h,z).scale.set(4,1.9,2)
  }
  return path
}
const purple = new T.Group()
purple.visible = false
scene.add(purple)
const beasts = []
const fumes = []
const rimGeometry = new T.TorusGeometry(.74,.26,7,16)
const rimMaterial = new T.MeshStandardMaterial({color:0xc38aff})
const cupMaterial = new T.MeshStandardMaterial({color:0x53138f})
function addSuckers(parent,points) {
  const rims = new T.InstancedMesh(rimGeometry,rimMaterial,points.length*2)
  const cups = new T.InstancedMesh(sphere,cupMaterial,points.length*2)
  parent.add(rims,cups)
  const pose = new T.Object3D()
  points.forEach(({p,r},i)=>{
    const tangent = points[Math.min(i+1,points.length-1)].p.clone()
      .sub(points[Math.max(0,i-1)].p).normalize()
    const across = new T.Vector3().crossVectors(tangent,new T.Vector3(0,0,1)).normalize()
    const front = new T.Vector3().crossVectors(across,tangent)
    for(let row=0;row<2;row++) {
      const normal = front.clone().addScaledVector(across,row ? .56 : -.56).normalize()
      pose.position.copy(p).addScaledVector(normal,r)
      pose.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
      const size = r*.42
      pose.scale.set(size,size,size*.6)
      pose.updateMatrix()
      cups.setMatrixAt(i*2+row,pose.matrix)
      pose.position.addScaledVector(normal,size*.53)
      pose.scale.setScalar(size)
      pose.updateMatrix()
      rims.setMatrixAt(i*2+row,pose.matrix)
    }
  })
}
function makePurple() {
  const path = []
  for(let i=0;i<=15;i++) {
    const pad = new T.Group()
    purple.add(pad)
    const d = 5*i
    path.push({a:d-1.7,b:d+1.7,width:3.4,platform:pad})
    prop(pad,'NightPad',0,0,-d)
    if(i===0 || i===15) continue
    const spikeSide = i%3===0 ? (i%2 ? 1 : -1) : 0
    pad.userData.spikeSide = spikeSide
    if(spikeSide) {
      box(pad,0xff3f46,spikeSide*1.35,.025,-d,.7,.05,3.4)
      for(let j=-2;j<=2;j++) {
        shape(pad,new T.ConeGeometry(.32,.85,8),0xffead3,spikeSide*1.35,.45,-d+j*.66)
      }
    }
    if(i%2===0) continue
    const beast=prop(pad,'Imp')
    if(i%4===3) beast.scale.setScalar(.78)
    beast.userData.home = new T.Vector3(i%4===1 ? -.74 : .74,.46,-d)
    beast.position.copy(beast.userData.home)
    beasts.push(beast)
  }
  prop(purple,'Finish',0,0,-75)
  for(let i=0;i<42;i++) {
    const side = i%2 ? 1 : -1
    const curl = new T.CatmullRomCurve3(Array.from({length:15},(_,j)=>
      new T.Vector3(Math.sin(j*.55),j*.43,Math.cos(j*.5)*.4)))
    const mist = shape(purple,new T.TubeGeometry(curl,32,.085,6),0xf9aeff,
      side*(3+Math.random()*5),-5,4-i*2.15)
    mist.material.transparent = true
    mist.castShadow = false
    mist.material.depthWrite = false
    fumes.push(mist)
    if(i%3===0) {
      const spine = new T.CatmullRomCurve3(curl.points.map(p=>new T.Vector3(p.x,p.y*1.6,p.z)))
      const arm = shape(purple,new T.TubeGeometry(spine,48,.42,16),0x9823cb,side*7,-6,4-i*2.15)
      addSuckers(arm,Array.from({length:22},(_,j)=>({p:spine.getPointAt((j+.5)/22),r:.42})))
    }
  }
  return path
}
const tracks={meadow, lava:volcano, sky, purple}
const routes={
  meadow:makeCourse(meadow,3), lava:makeCourse(volcano,6),
  sky:makeSky(), purple:makePurple()
}
const floors={}
for(const [id,path] of Object.entries(routes)) {
  floors[id]=path.map((surface,i)=>({...surface,i,h:0,thickness:courseSpecs[id].thickness}))
}
const houseStart=-tree.position.z
floors.meadow.push(
  {x:tree.position.x,a:houseStart-1.7,b:houseStart+6.6,h:0,width:3.8,thickness:8,tree:true},
  ...houseWalls.map(wall=>wall.surface),
  {x:tree.position.x,a:houseStart+.45,b:houseStart+3.55,h:2.5,width:2.8,thickness:.08}
)
const closedMeadow=[...floors.meadow,doorSurface]
for(const [x,d,r] of stones) {
  floors.lava.push({x,a:d-r,b:d+r,h:0,width:2*r,round:true,thickness:6,stone:true})
}
let motionTime = 0
function moveBeams(dt) {
  motionTime += dt
  for(let i=1;i<course.length-1;i++) {
    const position = course[i].platform.position
    const next=beamX(courseSpecs[level].motion,motionTime,i)
    if(grounded && checkpoint===i) x += next-position.x
    position.x = next
  }
}
let level = 'meadow'
let course = routes[level]
volcano.visible = false

scene.add(hero)
const effects=makeEffects(scene,camera,hero)
const actor=makeAnimator(hero)
const preview=new T.Group()
const clearing=makeClearing()
clearing.add(preview)
scene.add(clearing)
for(let i=0;i<4;i++) {
  const copy=cloneRig(hero)
  dress(copy,i)
  copy.position.x=(i-1.5)*1.95
  prop(clearing,'Stump',copy.position.x,0,0).scale.set(.53,.18,.53)
  copy.rotation.y=Math.PI
  preview.add(copy)
}
const menuActors=preview.children.map((copy,i)=>makeAnimator(copy,i*1.17))
const keys = new Set()
const pressed = (a,b) => Number(keys.has(a)||keys.has(b)||team.held(a))
const info = document.querySelector('#info')
let x=0, s=0, y=0, speed=0, checkpoint=0, grounded=true, won=false
const target = new T.Group()
scene.add(target)
const radius = .9
function effect(geometry, color, opacity) {
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({
    color, opacity, transparent:true, depthWrite:false
  }))
  target.add(mesh)
  return mesh
}
const ring = effect(new T.RingGeometry(.76,radius,64),0xff0022,1)
const disc = effect(new T.CircleGeometry(radius,64),0xff0022,.3)
ring.rotation.x = disc.rotation.x = -Math.PI/2
const column = effect(new T.CylinderGeometry(radius,radius,24,32),0xff0033,.55)
const core = effect(new T.CylinderGeometry(.25,.25,24,24),0xfff4e0,1)
column.position.y = core.position.y = 12
target.visible = false
const shotInterval = 20
let untilShot = shotInterval
let hit = false
function updateLaser(dt) {
  if (won) {
    target.visible = false
    return
  }
  const before = untilShot
  untilShot -= dt
  if (before > 3 && untilShot <= 3) {
    target.position.set(x,.065,-s)
    target.visible = true
    hit = false
  }
  if (before > 0 && untilShot <= 0) {
    hit = Math.hypot(x-target.position.x,s+target.position.z) <= radius
  }
  column.visible = core.visible = untilShot <= 0 && untilShot > -.45
  disc.material.opacity = .35 + .15*Math.sin(untilShot*10)
  if (untilShot <= -.45) target.visible = false
  if (untilShot <= -1) untilShot += shotInterval
  return before > 0 && untilShot <= 0 && hit
}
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
liquid(water,14)
water.material.flatShading = true
water.material.roughness = .28
const pebble = shape(purple,new T.DodecahedronGeometry(.32),0x554760,0,0,0)
const ripple = shape(purple,new T.RingGeometry(.9,1,48),0xf5caff,0,-5.75,0)
ripple.rotation.x = -Math.PI/2
ripple.material.transparent = true
ripple.castShadow = false
const drops = Array.from({length:12},()=>oval(purple,0xdfa6ff,0,0,0,.09,.16,.09))
let audio
function enableAudio() {
  if(!window.AudioContext) return
  audio ??= new AudioContext()
  if(audio.state==='suspended') audio.resume()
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
function updateWater(t,previous) {
  water.material.map.offset.y=t*.03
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
function updatePurple(dt,lastY) {
  const before = purpleTime
  purpleTime += dt
  updateWater(purpleTime,before)
  fumes.forEach((mist,i) => {
    const t = (purpleTime*.2+i*.21)%1
    mist.position.y = -6+10*t
    mist.rotation.y = purpleTime+i
    mist.material.opacity = .44*Math.sin(Math.PI*t)
  })
  const pad = course[checkpoint].platform
  if(grounded && (x-pad.position.x)*pad.userData.spikeSide>=1) {
    lives = 0
    info.textContent = 'Kolce!'
    return
  }
  for(const beast of beasts) {
    if(!beast.visible) continue
    const p = beast.position
    const home = beast.userData.home
    const side = beast.parent.userData.spikeSide
    const localX = x-beast.parent.position.x
    const chase = Math.abs(s+home.z)<2.2 && y>=0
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
    const stomp=lastY>.9 && y<=.9 && speed<0
    if(!stomp && !grounded) continue
    const drift=p.x<localX ? -1.35 : 1.35
    effects.pop(beast,0xf29dff,stomp ? 0 : drift)
    if(stomp) {
      speed = 5
      y = .9
      grounded = false
    } else {
      lives = Math.max(0,lives-.5)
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
const hearts = document.querySelector('#hearts')
const warning = document.querySelector('#warning')
let lives = 3
let restartDelay = 0
let heartDisplay = ''
function showLives() {
  const total = boosted ? 10 : level==='sky' ? 4 : 3
  if(heartDisplay===lives+'/'+total) return
  heartDisplay = lives+'/'+total
  hearts.className = boosted ? 'boost' : ''
  hearts.innerHTML = '♥'.repeat(Math.floor(lives))+
    (lives%1 ? '<span class="half">♥</span>' : '')+
    '<span style="color:black">'+'♥'.repeat(total-Math.ceil(lives))+'</span>'
}
let ghostTime = 0
const ghostMaterials = [0x91ecff,0xd3a4ff,0xff9ecb].map(spiritMaterial)
const ghosts = Array.from({length:routes.sky.length-1},(_,n) => {
  const body=prop(scene,'Wisp')
  body.traverse(part=>{
    if(part.material?.name!=='Spirit') return
    part.material=ghostMaterials[n%ghostMaterials.length]
  })
  return {body,near:0,wings:['WingL','WingR'].map(name=>body.getObjectByName(name))}
})
function resetGhosts() {
  ghostTime = 0
  lives = level==='sky' ? 4 : 3
  ghosts.forEach((g,n) => {
    g.body.visible = level==='sky' || (level!=='purple' && n<3)
    if(!g.body.visible) return
    g.home = course[level==='sky' ? (n || 4) : level==='lava' ? 2+n*2 : 1+n]
    g.body.position.set(center(g.home),.62,-(g.home.a+g.home.b)/2)
    if(level==='sky' && n===0) g.body.position.x += 1.5
    g.near = 0
  })
}
function updateGhosts(dt,lastY) {
  ghostTime += dt
  let longest = 0
  for(const g of ghosts) {
    if(!g.body.visible) continue
    const p = g.body.position
    const phase = ghostTime*1.6+g.home.a+(level==='sky' && g===ghosts[0] ? Math.PI : 0)
    const chase = Math.hypot(p.x-x,p.z+s)<5 && y>=0 && !won
    const tx = chase ? x : center(g.home)+Math.sin(phase)*.85
    const tz = chase ? -s-.58 : -(g.home.a+g.home.b)/2+Math.cos(phase)*1.8
    const step = Math.min(1,dt*(chase ? 3 : 1.65)/Math.max(.001,Math.hypot(tx-p.x,tz-p.z)))
    p.x += (tx-p.x)*step
    p.z += (tz-p.z)*step
    p.y = .62+.07*Math.sin(phase*2)
    g.wings[0].rotation.z=.35*Math.sin(phase*5)
    g.wings[1].rotation.z=-g.wings[0].rotation.z
    const distance = Math.hypot(p.x-x,p.z+s)
    if(distance<.88 && lastY>1 && y<=1 && speed<0) {
      effects.pop(g.body,0x68faff)
      speed = 5
      y = 1
      grounded = false
      continue
    }
    g.near = chase && distance<1.35 ? g.near+dt : 0
    longest = Math.max(longest,g.near)
  }
  if(longest>=3-1e-8) {
    lives--
    for(const g of ghosts) g.near = 0
    longest = 0
  }
  showLives()
  warning.textContent = longest ? 'Wskocz na duszka! '+Math.ceil(3-longest)+' s' : ''
  return lives===0
}
resetGhosts()
function reset(i) {
  actor.reset(yaw)
  cloudTimer.hidden = true
  if(level==='sky') for(const beam of course) {
    beam.platform.visible = true
    beam.platform.userData.strength = 1
  }
  for(const g of ghosts) g.near = 0
  s = i ? course[i].a+1 : 0
  x = center(course[i])
  y = level==='lava' && i===0 ? 6 : 0
  speed = 0
  grounded = y===0
  checkpoint = i
  won = false
  keys.clear()
}
let costume=0
const team=makeTeam(scene,preview,()=>{
  if(!basketMode) window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
})
const treetops = makeTreetops({scene,box,oval,shape,hero,actor,camera,info,warning,team,
  effects,award:collectTreasure,changeScreen})
function startTreetops(atHoney=false,stage='forest') {
  resetStage(stage)
  for(const g of ghosts) g.body.visible=false
  hearts.hidden=true
  treetops.start(atHoney,stage)
  showPoints()
}
const transition=makeTransitions()
const curtain=document.querySelector('#curtain')
let worldMap
function changeScreen(change,journey) {
  keys.clear()
  transition.start(()=>{
    change()
    if(!basketMode) simulate(0,0)
  },journey)
}
function advance(next) {
  changeScreen(()=>startLevel(next),()=>{
    worldMap??=makeWorldMap()
    worldMap.begin(level,next,costume)
  })
}
function resetStage(id) {
  effects.clear()
  celebration=null
  level=id
  for(const [name,track] of Object.entries(tracks)) track.visible=name===id
  treetops.world.visible=false
  slide.cancel()
  won=caught=target.visible=strikeZone.visible=hit=false
  keys.clear()
  cloudTimer.hidden=true
  warning.textContent=''
  restartDelay=yaw=motionTime=purpleTime=protection=0
  untilShot=shotInterval
}
function startLevel(id) {
  if(Object.hasOwn(stages,id)) return startTreetops(false,id)
  resetStage(id)
  course=routes[id]
  const spec=courseSpecs[id]
  boosted = false
  if(id==='lava') loot.visible=true
  if(id==='meadow') treeLoot.visible=true
  for(const guard of guards) guard.body.visible=true
  showPoints()
  hearts.hidden=false
  for(const beast of beasts) {
    beast.visible = true
    beast.position.copy(beast.userData.home)
  }
  scene.background.set(spec.background)
  scene.fog.color.set(spec.fog)
  resetGhosts()
  reset(0)
}
let yaw = 0
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('mousemove',e=>{
  if((e.buttons & 2) && !transition.active && !clearing.visible && !celebration && !slide.active && !won) yaw -= e.movementX*.006
})
const localPreview = import.meta.env.DEV && ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const slide=makeSlide({sky,shape,hero,actor,camera,info,pressed})
const pick = document.querySelector('#pick')
let selection=null
let celebration=null
function finish(next) {
  effects.confetti()
  celebration={age:0,next,base:hero.position.y}
  keys.clear()
  target.visible=strikeZone.visible=false
  cloudTimer.hidden=true
  warning.textContent=''
  info.textContent='Brawo! Meta! 🏆'
}
function celebrate(dt) {
  celebration.age+=dt
  const t=celebration.age/1.05
  const jump=T.MathUtils.clamp((t-.12)/.65,0,1)
  hero.position.y=celebration.base+2.9*jump*(1-jump)
  const facing=Math.atan2(hero.position.x-camera.position.x,hero.position.z-camera.position.z)
  actor.move('win',0,0,0,.12*Math.sin(t*2*Math.PI),facing)
  if(t<1) return
  const next=celebration.next
  celebration=null
  if(next) advance(next)
  else won=true
}
function newGame() {
  if(selection) resetPreview()
  team.leave()
  points=0
  loot.visible=true
  startLevel('meadow')
  pick.hidden=false
  clearing.visible=true
  meadow.visible=false
  for(const g of ghosts) g.body.visible=false
  hero.visible=false
  hero.position.set(-.98,0,0)
  hero.rotation.set(0,Math.PI,0)
}
function chooseHero(index) {
  if(selection || transition.active) return
  costume=index
  pick.hidden=true
  keys.clear()
  enableAudio()
  const model=preview.children[index]
  selection={model,age:0}
  effects.sparkle(model.position.clone(),[0xff8a30,0xff86bf,0xff4933,0x39cfff][index],.92)
}
function resetPreview() {
  selection.model.position.y=0
  menuActors[costume].reset(Math.PI)
  selection=null
}
function enterGame() {
  resetPreview()
  effects.clear()
  clearing.visible=false
  meadow.visible=true
  resetGhosts()
  hero.visible=true
  dress(hero,costume)
  actor.reset()
}
document.querySelectorAll('#pick button').forEach((button,index)=>button.onclick=()=>chooseHero(index))
const basketScreen=document.querySelector('#loading')
let basketMode=false
let ready=false
newGame()
document.querySelector('#skyShortcut').hidden = !localPreview
window.addEventListener('keydown', e => {
  if(e.repeat || transition.active) return
  if(ready && (e.code==='KeyL' || basketMode)) {
    if(e.code==='KeyL' || e.code==='KeyI' || e.code==='Escape') {
      keys.clear()
      transition.start(()=>{
        basketMode=e.code==='KeyL' && !basketMode
        basketScreen.hidden=!basketMode
        basketScreen.querySelector('p').textContent='★ 0'
      })
    }
    return
  }
  if(e.code==='KeyB') return changeScreen(newGame)
  if(selection) {
    if(!['KeyW','KeyA','KeyS','KeyD','Space','KeyT','KeyR','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) return
    return changeScreen(()=>{
      enterGame()
      const id=shortcut(e.code,localPreview)
      if(id) startLevel(id)
    })
  }
  if(!pick.hidden) {
    const index=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code)
    if(index>=0) chooseHero(index)
    if(e.code==='KeyJ') chooseHero(1)
    if(e.code==='KeyT') {
      chooseHero(0)
      changeScreen(()=>{
        enterGame()
        startLevel('sea')
      })
    }
    return
  }
  enableAudio()
  if(e.code==='KeyG') return team.toggle()
  if(e.code==='KeyH') return team.help()
  if(team.relay(e.code,true)) return
  keys.add(e.code)
  const destination=shortcut(e.code,localPreview)
  if(destination) return changeScreen(()=>startLevel(destination))
  if(celebration) return
  if(e.code==='KeyO' && treetops.world.visible) treetops.boat()
  if(localPreview && e.code==='KeyU') return changeScreen(()=>startTreetops(true))
  if(e.code==='KeyI' && points>=5 && !boosted && !won && !treetops.world.visible &&
     !restartDelay && !caught && !slide.active) {
    points-=5
    boosted=true
    lives=10
    showLives()
    showPoints()
  }
  if(slide.active) return
  if(e.code==='Space' && treetops.world.visible) treetops.jump()
  else if(e.code==='Space' && grounded && !won) {
    speed=jumpSpeed
    grounded=false
  }
})
window.addEventListener('keyup', e => {
  team.relay(e.code,false)
  keys.delete(e.code)
})
window.addEventListener('blur', () => keys.clear())
function update(dt, elapsed = dt) {
  if(transition.active) {
    transition.tick(elapsed)
    curtain.style.opacity=transition.opacity
    document.body.classList.toggle('travel',transition.onMap)
    if(transition.onMap) worldMap.update(transition.mapTime,dt,camera.aspect)
    return
  }
  if(selection) {
    selection.age+=dt
    const t=Math.min(1,selection.age/.55)
    const swing=Math.sin(t*Math.PI*2)
    const turn=2*Math.PI*T.MathUtils.smoothstep(t,0,.94)
    const heading=[.32*swing,turn,-.56*swing,-turn][costume]
    selection.model.position.y=[.43,.34,.23,.55][costume]*4*t*(1-t)
    menuActors[costume].move('win',0,0,0,.14*swing,Math.PI+heading)
    if(t===1) changeScreen(enterGame)
  }
  simulate(dt,elapsed)
  if(clearing.visible) {
    for(const mannequin of menuActors) mannequin.tick(dt)
  } else {
    waveFlags(dt,!!celebration)
    if(won) actor.move('win')
    else if(caught || restartDelay>0) actor.move('ground')
    actor.tick(dt)
  }
  effects.tick(dt)
}
function simulate(dt,elapsed) {
  if(clearing.visible) {
    camera.position.set(0,2.1,Math.max(4.6,8.5/camera.aspect))
    camera.lookAt(0,.94,0)
    return
  }
  if(celebration) return celebrate(dt)
  if(won) return
  if(caught) {
    purpleTime += elapsed
    if(purpleTime%10>=3.7) changeScreen(()=>startLevel('sky'))
    return
  }
  if(slide.active) {
    if(slide.update(dt)) finish(courseSpecs[level].next)
    return
  }
  if(restartDelay>0) {
    restartDelay -= elapsed
    if(restartDelay>0) return
    return changeScreen(()=>startLevel(level))
  }
  const right = pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA')
  const forward = pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS')
  const dx = right*Math.cos(yaw)-forward*Math.sin(yaw)
  const ds = forward*Math.cos(yaw)+right*Math.sin(yaw)
  if(treetops.world.visible) {
    const result=treetops.update(dt,dx,ds,yaw)
    if(result==='forest') changeScreen(()=>startLevel(result))
    else if(result) finish(result===true?null:result)
    return
  }
  if(courseSpecs[level].motion!=='still') moveBeams(dt)
  const distance=stride(dt,dx,ds)
  x+=dx*distance
  s+=ds*distance
  const lastY=y
  ;({y,vy:speed}=fall(y,speed,dt))
  const surfaces=level==='meadow' && door.visible ? closedMeadow : floors[level]
  const contact=resolvePlatforms(surfaces,x,s,lastY,y,speed)
  ;({x,d:s,y,vy:speed}=contact)
  const i=contact.floor?.i??-1
  const stone=contact.floor?.stone
  alcove.visible=level==='lava' && x>7 && s>11
  const treeX=Math.abs(x-tree.position.x)
  const depth=s+tree.position.z
  const inTree=contact.floor?.tree || (level==='meadow' && treeX<=1.9 && depth>=-1.7 && depth<=6.6)
  hollow.visible=inTree && depth>1.7
  door.visible=!hollow.visible
  grounded=!!contact.floor
  if(level==='meadow' || level==='lava') guardHit(elapsed,lastY)
  if(grounded) {
    y=speed=0
    checkpoint=inTree ? 2 : stone ? 0 : i
    if(lives>0 && inTree && treeX<.95 && depth>4.95) collectTreasure(treeLoot)
    if(lives>0 && stone && loot.visible && Math.hypot(x-loot.position.x,s+loot.position.z)<.65) {
      collectTreasure(loot)
    }
    if(i===course.length-1) {
      if(courseSpecs[level].exit==='slide') {
        grounded = target.visible = false
        cloudTimer.hidden = true
        warning.textContent = ''
        info.textContent = 'Zjeżdżamy!'
        return slide.begin(x,s)
      }
      hero.position.set(x,y,-s)
      return finish(courseSpecs[level].next)
    }
  }
  const onCloud = level==='sky' && grounded && i>0 && !won
  cloudTimer.hidden = !onCloud
  if(level==='sky') course.forEach((beam,n)=>{
    const data = beam.platform.userData
    const bar = data.bar
    if(!bar) return
    const change = onCloud && n===i ? -elapsed/cloudDuration : elapsed/recoverySeconds
    const left = data.strength = T.MathUtils.clamp(data.strength+change,0,1)
    if(left===1) beam.platform.visible = true
    bar.scale.x = left
    bar.position.x = (left-1)*1.05
    bar.material.color.set(left<.33 ? 0xff2444 : left<.66 ? 0xffbc22 : 0x21df85)
  })
  if(onCloud) {
    cloudTimer.value = course[i].platform.userData.strength*cloudDuration
    if(cloudTimer.value<=1e-8) {
      course[i].platform.visible = false
      grounded = false
    }
  }
  if(level==='purple' && !won) updatePurple(elapsed,lastY)
  if(caught) {
    info.textContent = 'Macki! Wracasz do Nieba!'
    return
  }
  const struck = updateLaser(elapsed)
  if(struck || y < -5) {
    return changeScreen(()=>reset(level==='sky' ? Math.max(0,checkpoint-1) : struck ? 0 : Math.max(0,checkpoint-2)))
  }
  if(lives===0 || updateGhosts(elapsed,lastY)) {
    showLives()
    warning.textContent = 'Spróbuj jeszcze raz!'
    restartDelay = 1
    return
  }
  hero.position.set(x,y,-s)
  const balance=grounded && i>=0 ? -(x-center(course[i]))*.14 : 0
  actor.move(grounded?'ground':'air',dx,ds,speed,balance)
  camera.position.set(x+5.3*Math.sin(yaw),4.6+Math.max(0,y)*.35,5.3*Math.cos(yaw)-s)
  camera.lookAt(x-2.2*Math.sin(yaw),.25+Math.max(0,y-1.6)*.8,-s-2.2*Math.cos(yaw))
  if(level==='meadow') fadeHouse(dt,camera,hero,treeX,depth)
  if(level==='purple' && strikeZone.visible && purpleTime%10<3) {
    warning.textContent = 'Macki za '+Math.ceil(3-purpleTime%10)+' s!'
  }
  if(inTree && !warning.textContent) warning.textContent=treeLoot.visible?'Wejdź do pnia!':'Skarb zebrany!'
  if(protection>0) warning.textContent='Strażnik! −2 ♥'
  const title=courseSpecs[level].title
  info.textContent=won ? 'Brawo! Meta! 🏆' : y<-.1 ? 'Druga szansa!' : title+' '+checkpoint+' / '+(course.length-2)
  if (!won && untilShot <= 3) {
    info.textContent = untilShot > 0 ? 'Uciekaj! Laser za ' + Math.ceil(untilShot) + ' s' : hit ? (level==='sky' ? 'Chmurkę wstecz!' : 'Od początku poziomu!') : 'Udało się uniknąć lasera!'
  }
}
let previous=performance.now()
function frame(time) {
  if(basketMode && !transition.active) {
    previous=time
    return
  }
  const elapsed = Math.max(0,Math.min(.25,(time-previous)/1000))
  update(Math.min(.04,elapsed),elapsed)
  team.update(hero,costume,treetops.world.visible?'tree'+treetops.side:level,actor.state)
  if (volcano.visible) {
    bigCoin.rotation.z=time*.003
    lava.material.map.offset.x=time*.00003
    lava.position.y = -6.5 + .08*Math.sin(time*.003)
    embers.forEach((spark,i) => {
      spark.position.y = -6 + (time*.002+i*1.73)%9
    })
  }
  previous=time
  pulseEyes(time/1000)
  followWithSun(hero.position)
  if(transition.onMap) renderer.render(worldMap.scene,worldMap.camera)
  else renderer.render(scene,camera)
  if(!ready) {
    ready=true
    curtain.animate([{opacity:1},{opacity:0}],{duration:210})
    basketScreen.dispatchEvent(new Event('ready'))
  }
}
// Draw the menu as soon as the models are available, even in a throttled tab.
frame(previous)
renderer.setAnimationLoop(time => {
  try {
    frame(time)
  } catch(error) {
    renderer.setAnimationLoop(null)
    if(ready) basketScreen.dispatchEvent(new Event('stopped'))
    throw error
  }
})
