import * as T from 'three'
import { makeTreetops } from './treetops.js'
import { makeTeam } from './team.js'
import { hero, dress, pulseEyes, plantMeadow, makeClearing, addBoards, wood, leafCover, prop, liquid, spiritMaterial } from './models.js'
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import { makeAnimator } from './animation.js'
import { resolvePlatforms } from './platforms.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const scene = new T.Scene()
scene.background = new T.Color(0x89dcff)
scene.fog = new T.Fog(0xadeaff, 18, 68)
const camera = new T.PerspectiveCamera(54, 1, 0.05, 120)
const renderer = new T.WebGLRenderer({ antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
document.body.append(renderer.domElement)
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.setSize(innerWidth, innerHeight)
}
resize()
window.addEventListener('resize', resize)
scene.add(new T.HemisphereLight(0xfffaff, 0xffdfbc, 1.85))
const sun = new T.DirectionalLight(0xfff3cc, 2.1)
const sunDirection = new T.Vector3(6, 10, 4).normalize()
const shadowRight = new T.Vector3().crossVectors(sun.up, sunDirection).normalize()
const shadowUp = new T.Vector3().crossVectors(sunDirection, shadowRight)
const shadowExtent = 16
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.camera = new T.OrthographicCamera(
  -shadowExtent, shadowExtent, shadowExtent, -shadowExtent, 1, 84
)
sun.shadow.normalBias = .018
sun.shadow.bias = -.00012
sun.shadow.radius = 2
scene.add(sun, sun.target)

function followWithSun(position) {
  // Keep the shadow grid aligned to the world as the player moves.
  const step = 2 * shadowExtent / sun.shadow.mapSize.x
  const target = sun.target.position.copy(position)
  for(const axis of [shadowRight, shadowUp]) {
    const distance = target.dot(axis)
    target.addScaledVector(axis, Math.round(distance / step) * step - distance)
  }
  sun.position.copy(target).addScaledVector(sunDirection, 36)
}

function shape(parent, geometry, color, x, y, z) {
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
function box(parent, color, x, y, z, w, h, d, radius = 0) {
  const geo = radius ? new RoundedBoxGeometry(w,h,d,2,radius) : new T.BoxGeometry(w,h,d)
  return shape(parent, geo, color, x,y,z)
}
const sphere = new T.SphereGeometry(1, 14, 10)
function oval(parent, color, x,y,z,w,h,d) {
  const mesh = shape(parent, sphere, color, x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}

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
for(const side of [-1,1]) {
  oval(foliage,0x269449,side*1.35,.76,-1,1.05,1.42,1.85)
  oval(foliage,0x64c848,side*.95,.36,.83,1.14,1.05,.96)
  box(tree,0x884522,side*1.54,1.25,-2, .28,2.5,3.1)
  box(tree,0xc97931,side*1.14,1.2,-.44,.85,2.4,.18)
}
const hollow = new T.Group()
tree.add(hollow)
hollow.visible=false
shape(tree,new T.CylinderGeometry(2.15,2.4,7.66,16),0x743c21,0,-4.17,-4.65)
box(tree,0xb96933,0,-.17,-5.1,3.8,.34,3,.04)
for(const side of [-1,1]) box(tree,0x874325,side*1.72,1.24,-5,.34,2.5,3.4)
box(tree,0x82421f,0,1.23,-6.55,3.5,2.5,.25)
const door = box(tree,0x82421f,0,1.23,-3.56,3.3,2.5,.25)
box(tree,0xffcf5a,0,2.25,-.36,3.2,.3,.22)
const roof = shape(foliage,new T.ConeGeometry(3,1.6,4),0xe84e36,0,3.22,-1.9)
roof.rotation.y=Math.PI/4
oval(foliage,0x37ad48,0,2.35,-3.8,2.15,1.65,1.35)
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
      body.visible=false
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
  if(pile.visible) {
    pile.visible=false
    points+=5
    showPoints()
  }
}
const treasure = document.querySelector('#treasure')
let points = 0
let boosted = false
function showPoints() {
  treasure.textContent = 'Skarby · '+points+(points>=5 && !boosted && !treetops.world.visible ? '   I → 10 ♥' : '')
}
function center(beam) {
  return beam[3].position.x
}
function makeCourse(track,count) {
  const finish = 6+7*count
  const course = [[-2,2,4]]
  for(let n=0;n<count;n++) {
    course.push([3.4+7*n,9+7*n,Math.max(1.5,2-.1*n)])
  }
  course.push([finish-2.6,finish+2,5])
  course.forEach(beam => {
    const platform = new T.Group()
    track.add(platform)
    beam.push(platform)
    const [a,b,w] = beam
    addBoards(platform,a,b,w,0,12,track===volcano)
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
  })
  prop(track,'Finish',0,0,-finish)
  return course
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
    path.push([d-1.6,d+1.6,width,cloud])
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
const slideDuration = 5
const forkStart = .4
const forkEnd = .75
let choice = -1
function slidePoint(t,branch) {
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
function buildSlide(start,end,branch=0) {
  const vertices = [], indices = [], colors = []
  const rails = [[],[]]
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
let rideTime = null
let entrance
function ride(dt) {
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
    if(rideTime>=slideDuration+1.65) startLevel(3)
  }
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
    path.push([d-1.7,d+1.7,3.4,pad])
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
const courses = [
  makeCourse(meadow,3),
  makeCourse(volcano,6),
  makeSky(),
  makePurple()
]
const floors=courses.map((path,index)=>path.map(([a,b,width,platform],i)=>({
  a,b,width,platform,i,h:0,thickness:[.44,.44,1,.66][index]
})))
floors[0].push({x:tree.position.x,a:11.5,b:19.65,h:0,width:3.8,thickness:8,tree:true})
for(const [x,d,r] of stones) {
  floors[1].push({x,a:d-r,b:d+r,h:0,width:2*r,round:true,thickness:6,stone:true})
}
let motionTime = 0
function moveBeams(dt) {
  motionTime += dt
  for(let i=1;i<course.length-1;i++) {
    const position = course[i][3].position
    const next = level>=2
      ? .78*Math.sin(motionTime*1.4+i*1.35)
      : (.55+.045*i)*Math.sin(motionTime*1.25+i*.85)
    if(grounded && checkpoint===i) x += next-position.x
    position.x = next
  }
}
let level = 0
let course = courses[level]
volcano.visible = false

scene.add(hero)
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
  const pad = course[checkpoint][3]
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
    if(lastY>.9 && y<=.9 && speed<0) {
      beast.visible = false
      speed = 5
      y = .9
      grounded = false
    } else if(grounded) {
      beast.visible = false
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
  const total = boosted ? 10 : level===2 ? 4 : 3
  if(heartDisplay===lives+'/'+total) return
  heartDisplay = lives+'/'+total
  hearts.className = boosted ? 'boost' : ''
  hearts.innerHTML = '♥'.repeat(Math.floor(lives))+
    (lives%1 ? '<span class="half">♥</span>' : '')+
    '<span style="color:black">'+'♥'.repeat(total-Math.ceil(lives))+'</span>'
}
let ghostTime = 0
const ghostMaterials = [0x91ecff,0xd3a4ff,0xff9ecb].map(spiritMaterial)
const ghosts = Array.from({length:courses[2].length-1},(_,n) => {
  const body=prop(scene,'Wisp')
  body.traverse(part=>{
    if(part.material?.name!=='Spirit') return
    part.material=ghostMaterials[n%ghostMaterials.length]
  })
  return {body,near:0,wings:['WingL','WingR'].map(name=>body.getObjectByName(name))}
})
function resetGhosts() {
  ghostTime = 0
  lives = level===2 ? 4 : 3
  ghosts.forEach((g,n) => {
    g.body.visible = level===2 || (level!==3 && n<3)
    if(!g.body.visible) return
    g.home = course[level===2 ? (n || 4) : level ? 2+n*2 : 1+n]
    g.body.position.set(center(g.home),.62,-(g.home[0]+g.home[1])/2)
    if(level===2 && n===0) g.body.position.x += 1.5
    g.near = 0
  })
}
function updateGhosts(dt,lastY) {
  ghostTime += dt
  let longest = 0
  for(const g of ghosts) {
    if(!g.body.visible) continue
    const p = g.body.position
    const phase = ghostTime*1.6+g.home[0]+(level===2 && g===ghosts[0] ? Math.PI : 0)
    const chase = Math.hypot(p.x-x,p.z+s)<5 && y>=0 && !won
    const tx = chase ? x : center(g.home)+Math.sin(phase)*.85
    const tz = chase ? -s-.58 : -(g.home[0]+g.home[1])/2+Math.cos(phase)*1.8
    const step = Math.min(1,dt*(chase ? 3 : 1.65)/Math.max(.001,Math.hypot(tx-p.x,tz-p.z)))
    p.x += (tx-p.x)*step
    p.z += (tz-p.z)*step
    p.y = .62+.07*Math.sin(phase*2)
    g.wings[0].rotation.z=.35*Math.sin(phase*5)
    g.wings[1].rotation.z=-g.wings[0].rotation.z
    const distance = Math.hypot(p.x-x,p.z+s)
    if(distance<.88 && lastY>1 && y<=1 && speed<0) {
      g.body.visible = false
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
  if(level===2) for(const beam of course) {
    beam[3].visible = true
    beam[3].userData.strength = 1
  }
  for(const g of ghosts) g.near = 0
  s = i ? course[i][0]+1 : 0
  x = center(course[i])
  y = level===1 && i===0 ? 6 : 0
  speed = 0
  grounded = y===0
  checkpoint = i
  won = false
  keys.clear()
}
let costume=0
const team=makeTeam(scene,preview,keys,()=>{
  if(!basketMode) window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))
})
const treetops = makeTreetops({scene,box,oval,shape,hero,actor,camera,info,warning,team,
  award(){ points+=5; showPoints() }})
function startTreetops(atHoney=false,stage='forest') {
  startLevel(3)
  purple.visible=false
  hearts.hidden=true
  warning.textContent=''
  treetops.start(atHoney,stage)
  showPoints()
}
const nextStage = document.querySelector('#nextStage')
function chooseStage(yes) {
  if(nextStage.hidden) return
  nextStage.hidden = true
  keys.clear()
  if(yes) startTreetops()
  else info.textContent = 'Brawo! Koniec gry 🏆'
}
document.querySelector('#yes').onclick = () => chooseStage(true)
document.querySelector('#no').onclick = () => chooseStage(false)
function startLevel(index) {
  treetops.world.visible = false
  boosted = false
  if(index===1) loot.visible=true
  if(index===0) treeLoot.visible=true
  protection=0
  for(const guard of guards) guard.body.visible=true
  showPoints()
  hearts.hidden = false
  nextStage.hidden = true
  yaw = 0
  rideTime = null
  restartDelay = 0
  level = index
  motionTime = 0
  course = courses[level]
  meadow.visible = level === 0
  volcano.visible = level === 1
  sky.visible = level === 2
  purple.visible = level === 3
  purpleTime = 0
  caught = strikeZone.visible = false
  for(const beast of beasts) {
    beast.visible = true
    beast.position.copy(beast.userData.home)
  }
  scene.background.set([0x89dcff,0x69223b,0x579cf6,0x4c157e][level])
  scene.fog.color.set([0xadeaff,0xee5340,0xffdaee,0xbb66e9][level])
  untilShot = shotInterval
  target.visible = hit = false
  resetGhosts()
  reset(0)
}
let yaw = 0
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('mousemove',e=>{
  if((e.buttons & 2) && rideTime===null && !won) yaw -= e.movementX*.006
})
const localPreview = import.meta.env.DEV && ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const pick = document.querySelector('#pick')
function newGame() {
  team.leave()
  points=0
  loot.visible=true
  startLevel(0)
  pick.hidden=false
  clearing.visible=true
  meadow.visible=false
  hero.visible=false
  hero.position.set(-.98,0,0)
  hero.rotation.set(0,Math.PI,0)
}
function chooseHero(index) {
  costume=index
  pick.hidden=true
  clearing.visible=false
  meadow.visible=true
  hero.visible=true
  dress(hero,index)
  actor.reset()
  keys.clear()
  enableAudio()
  update(0)
}
document.querySelectorAll('#pick button').forEach((button,index)=>button.onclick=()=>chooseHero(index))
const basketScreen=document.querySelector('#loading')
let basketMode=false
let ready=false
newGame()
document.querySelector('#skyShortcut').hidden = !localPreview
window.addEventListener('keydown', e => {
  if(e.repeat) return
  if(ready && (e.code==='KeyL' || basketMode)) {
    if(e.code==='KeyL' || e.code==='KeyI' || e.code==='Escape') {
      basketMode=e.code==='KeyL' && !basketMode
      basketScreen.hidden=!basketMode
      basketScreen.querySelector('p').textContent='★ 0'
      keys.clear()
    }
    return
  }
  if(e.code==='KeyB') return newGame()
  if(!pick.hidden) {
    const index=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code)
    if(index>=0) chooseHero(index)
    if(e.code==='KeyJ') chooseHero(1)
    if(e.code==='KeyT') {
      chooseHero(0)
      startTreetops(false,'sea')
    }
    return
  }
  enableAudio()
  if(e.code==='KeyG') return team.toggle()
  if(e.code==='KeyH') return team.help()
  if(team.relay(e.code,true)) return
  if(!nextStage.hidden && (e.code==='KeyA'||e.code==='KeyN')) {
    chooseStage(e.code==='KeyA')
    return
  }
  keys.add(e.code)
  if(e.code==='KeyT') startTreetops(false,'sea')
  if(localPreview && e.code==='KeyK') startTreetops(false,'acid')
  if(e.code==='KeyO' && treetops.world.visible && !won) treetops.boat()
  if(localPreview && e.code==='KeyF') startTreetops()
  if(localPreview && e.code==='KeyU') startTreetops(true)
  if(localPreview && e.code==='KeyC') startLevel(1)
  if(e.code==='KeyI' && points>=5 && !boosted && !won && !treetops.world.visible &&
     !restartDelay && !caught && rideTime===null) {
    points-=5
    boosted=true
    lives=10
    showLives()
    showPoints()
  }
  if(e.code==='KeyR') startLevel(0)
  if(localPreview && e.code==='KeyP') startLevel(2)
  if(localPreview && e.code==='KeyY') startLevel(3)
  if(e.code==='Space' && treetops.world.visible) treetops.jump()
  else if(e.code==='Space' && grounded && !won) {
    speed=8
    grounded=false
  }
})
window.addEventListener('keyup', e => {
  team.relay(e.code,false)
  keys.delete(e.code)
})
window.addEventListener('blur', () => keys.clear())
const pressed = (a,b) => Number(keys.has(a)||keys.has(b))
function update(dt, elapsed = dt) {
  simulate(dt,elapsed)
  if(clearing.visible) {
    for(const mannequin of menuActors) mannequin.tick(dt)
  } else {
    if(won) actor.move('win')
    else if(caught || restartDelay>0) actor.move('ground')
    actor.tick(dt)
  }
}
function simulate(dt,elapsed) {
  if(!pick.hidden) {
    camera.position.set(0,2.1,Math.max(4.6,8.5/camera.aspect))
    camera.lookAt(0,.94,0)
    return
  }
  if(won) return
  if(caught) {
    purpleTime += elapsed
    if(purpleTime%10>=3.7) startLevel(2)
    return
  }
  if(rideTime!==null) return ride(dt)
  if(restartDelay>0) {
    restartDelay -= elapsed
    if(restartDelay>0) return
    startLevel(level)
    return simulate(0,0)
  }
  if(level!==0 && !treetops.world.visible) moveBeams(dt)
  const right = pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA')
  const forward = pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS')
  const dx = right*Math.cos(yaw)-forward*Math.sin(yaw)
  const ds = forward*Math.cos(yaw)+right*Math.sin(yaw)
  if(treetops.world.visible) {
    const result=treetops.update(dt,dx,ds,yaw)
    if(typeof result==='string') startTreetops(false,result)
    else won=!!result
    return
  }
  const stride = 4.8*dt/Math.max(1,Math.hypot(dx,ds))
  x+=dx*stride
  s+=ds*stride
  speed-=22*dt
  const lastY=y
  y+=speed*dt
  const contact=resolvePlatforms(floors[level],x,s,lastY,y,speed)
  ;({x,d:s,y,vy:speed}=contact)
  const i=contact.floor?.i??-1
  const stone=contact.floor?.stone
  alcove.visible=level===1 && x>7 && s>11
  const treeX=Math.abs(x-tree.position.x)
  const depth=s+tree.position.z
  const inTree=contact.floor?.tree || (level===0 && treeX<=1.9 && depth>=-1.7 && depth<=6.45)
  foliage.visible=level!==0 || treeX>2.65 || depth< -2 || depth>7
  hollow.visible=inTree && depth>1.7
  door.visible=!hollow.visible
  grounded=!!contact.floor
  if(level<=1) guardHit(elapsed,lastY)
  if(grounded) {
    y=speed=0
    checkpoint=inTree ? 2 : stone ? 0 : i
    if(lives>0 && inTree && treeX<.95 && depth>4.95) collectTreasure(treeLoot)
    if(lives>0 && stone && loot.visible && Math.hypot(x-loot.position.x,s+loot.position.z)<.65) {
      collectTreasure(loot)
    }
    if(i===course.length-1) {
      if(level===3) {
        won=true
        keys.clear()
        nextStage.hidden = false
        target.visible = strikeZone.visible = false
      } else if(level<2) {
        startLevel(level+1)
        return simulate(0,0)
      } else {
        choice = -1
        entrance = new T.Vector3(x,0,-s)
        rideTime = 0
        grounded = target.visible = false
        cloudTimer.hidden = true
        warning.textContent = ''
        info.textContent = 'Zjeżdżamy!'
        return ride(0)
      }
    }
  }
  const onCloud = level===2 && grounded && i>0 && !won
  cloudTimer.hidden = !onCloud
  if(level===2) course.forEach((beam,n)=>{
    const data = beam[3].userData
    const bar = data.bar
    if(!bar) return
    const change = onCloud && n===i ? -elapsed/cloudDuration : elapsed/recoverySeconds
    const left = data.strength = T.MathUtils.clamp(data.strength+change,0,1)
    if(left===1) beam[3].visible = true
    bar.scale.x = left
    bar.position.x = (left-1)*1.05
    bar.material.color.set(left<.33 ? 0xff2444 : left<.66 ? 0xffbc22 : 0x21df85)
  })
  if(onCloud) {
    cloudTimer.value = course[i][3].userData.strength*cloudDuration
    if(cloudTimer.value<=1e-8) {
      course[i][3].visible = false
      grounded = false
    }
  }
  if(level===3 && !won) updatePurple(elapsed,lastY)
  if(caught) {
    info.textContent = 'Macki! Wracasz do Nieba!'
    return
  }
  const struck = updateLaser(elapsed)
  if(struck || y < -5) {
    reset(level===2 ? Math.max(0,checkpoint-1) : struck ? 0 : Math.max(0,checkpoint-2))
    return simulate(0,0)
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
  if(level===3 && strikeZone.visible && purpleTime%10<3) {
    warning.textContent = 'Macki za '+Math.ceil(3-purpleTime%10)+' s!'
  }
  if(inTree && !warning.textContent) warning.textContent=treeLoot.visible?'Wejdź do pnia!':'Skarb zebrany!'
  if(protection>0) warning.textContent='Strażnik! −2 ♥'
  const title = ['1 · Łąka · Belki','2 · Lawa · Belki','3 · Niebo · Chmurki','4 · Kraina macek'][level]
  info.textContent=won ? 'Brawo! Meta! 🏆' : y<-.1 ? 'Druga szansa!' : title+' '+checkpoint+' / '+(course.length-2)
  if (!won && untilShot <= 3) {
    info.textContent = untilShot > 0 ? 'Uciekaj! Laser za ' + Math.ceil(untilShot) + ' s' : hit ? (level===2 ? 'Chmurkę wstecz!' : 'Od początku poziomu!') : 'Udało się uniknąć lasera!'
  }
}
let previous=performance.now()
function frame(time) {
  if(basketMode) {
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
  renderer.render(scene,camera)
  if(!ready) {
    ready=true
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
