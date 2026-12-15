import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const scene = new T.Scene()
scene.background = new T.Color(0x89dcff)
scene.fog = new T.Fog(0xadeaff, 18, 68)
const camera = new T.PerspectiveCamera(54, 1, 0.05, 120)
const renderer = new T.WebGLRenderer({ antialias: true })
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
sun.position.set(6, 10, 4)
scene.add(sun)

function shape(parent, geometry, color, x, y, z) {
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }))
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

// Łąka i pagórki
box(scene,0x88d547,0,-8.5,-12,160,1,160)
for (let i=0; i<85; i++) {
  const x = (i%2 ? 1 : -1)*(6+Math.random()*34)
  const z = 10-Math.random()*60
  const h = 2+Math.random()*5
  box(scene,0x935232,x,-7,z,0.6,3,0.6)
  oval(scene,i%2 ? 0x20ae71 : 0x5bc842,x,-6+h/3,z,h*.39,h*.68,h*.39)
  oval(scene,0x65ba45,x,-8,z,2.4,.08,2)
  if(i<24) oval(scene,0x56c796,x,-9,-38-i%4*5,9,10+i%9,8)
  if(i<14) oval(scene,0xffffff,x,3+i%5,z,4,1,2)
}
for(let i=0;i<130;i++) {
  oval(scene,i%3 ? 0xa2e553 : 0xffec72,Math.random()*26-13,-8,6-Math.random()*38,.24,.14,.24)
}

// Odległość wzdłuż trasy rośnie w kierunku -Z.
const course = [
  [-2,2,4,0,0], [3.4,9,2,0,0], [10.4,16,1.9,0,0],
  [17.4,23,1.8,0,0], [24.4,29,5,0,0]
]
function center([a,b,,from,to],s) {
  return T.MathUtils.lerp(from,to,(1-Math.cos(Math.PI*(s-a)/(b-a)))/2)
}
course.forEach((beam,i) => {
  const [a,b,w] = beam
  const count = 12
  const length = (b-a)/count
  for(let n=0;n<count;n++) {
    const s = a+(n+.5)*length
    const x = center(beam,s)
    box(scene,n%2 ? 0xe99348 : 0xffb95c,x,-.22,-s,w,.44,length+.001,.035)
    for(const side of [-1,1]) {
      box(scene,0xffdb86,x+side*(w/2-.09),.005,-s,.12,.012,length)
    }
  }
  for(const s of [a+.4,b-.4]) {
    box(scene,0x985032,center(beam,s),-4.25,-s,.6,7.8,.6)
    box(scene,0x864432,center(beam,s),-.55,-s,w,.24,.48)
  }
  box(scene,0x12bdbc,beam[4],.01,-b+.25,w,.03,.35)
})
box(scene,0xfff3dd,0,1.55,-27,.12,3.1,.12)
box(scene,0xff3559,.78,2.55,-27,1.5,.9,.09)
oval(scene,0xffcc11,0,3.15,-27,.16,.16,.16)

const hero = new T.Group()
scene.add(hero)
const skin = 0xffac73
const hair = 0x562b24
box(hero,0xff512d,0,.68,0,.63,.66,.42,.14)
box(hero,skin,0,1.29,0,.81,.76,.72,.24)
box(hero,hair,0,1.57,.03,.88,.4,.79,.18)
box(hero,hair,0,1.35,.27,.8,.42,.24,.1)
box(hero,0x1261cf,0,.75,.3,.56,.64,.32,.12)
box(hero,0x21bfff,0,.65,.47,.44,.28,.11,.05)
box(hero,0xffdb36,0,.91,.47,.19,.12,.04,.02)
const legs = []
for(const side of [-1,1]) {
  oval(hero,hair,side*.18,1.33,-.36,.047,.072,.036)
  oval(hero,skin,side*.4,1.26,0,.085,.12,.1)
  box(hero,0xff512d,side*.52,.85,0,.52,.21,.23,.09).rotation.z = -side*.24
  oval(hero,skin,side*.81,.78,0,.13,.13,.13)
  const leg = new T.Group()
  hero.add(leg)
  leg.position.set(side*.165,.43,0)
  legs.push(leg)
  box(leg,0x25376e,0,-.16,0,.25,.35,.27,.06)
  box(leg,0xfff8dc,0,-.34,-.06,.28,.2,.44,.07)
}
const shadow = oval(scene,0x874329,0,.036,0,.45,.012,.33)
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
function reset(i) {
  s = i ? course[i][0]+1 : 0
  x = center(course[i],s)
  y = speed = 0
  grounded = true
  checkpoint = i
  won = false
  keys.clear()
}
window.addEventListener('keydown', e => {
  if(e.repeat) return
  keys.add(e.code)
  if(e.code==='KeyR') {
    reset(0)
    untilShot = shotInterval
    target.visible = false
  }
  if(e.code==='Space' && grounded && !won) {
    speed=8
    grounded=false
  }
})
window.addEventListener('keyup', e => keys.delete(e.code))
window.addEventListener('blur', () => keys.clear())
const pressed = (a,b) => Number(keys.has(a)||keys.has(b))
function update(dt, elapsed = dt) {
  if(won) return
  const dx = pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA')
  const ds = pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS')
  const stride = 4.8*dt/Math.max(1,Math.hypot(dx,ds))
  x+=dx*stride
  s+=ds*stride
  speed-=22*dt
  const lastY=y
  y+=speed*dt
  const i=course.findIndex(beam => s>=beam[0] && s<=beam[1] && Math.abs(x-center(beam,s))<=beam[2]/2)
  shadow.visible=i>=0
  shadow.position.set(x,.04,-s)
  grounded=i>=0 && lastY>=0 && y<=0
  if(grounded) {
    y=speed=0
    checkpoint=i
    won=i===4
  }
  if(updateLaser(elapsed) || y < -5) {
    reset(Math.max(0,checkpoint-1))
    return update(0)
  }
  hero.position.set(x,y,-s)
  hero.rotation.y = Math.atan2(-dx,ds || (dx ? 0 : 1))
  hero.rotation.z = grounded ? -(x-center(course[i],s))*.25 : 0
  legs[0].rotation.x=grounded ? Math.sin((s+x)*3)*.52 : .65
  legs[1].rotation.x=-legs[0].rotation.x
  camera.position.set(x*.85,4.6+Math.max(0,y)*.35,5.3-s)
  camera.lookAt(x*.75,.25,-s-2.2)
  info.textContent=won ? 'Brawo! Meta! 🏆' : y<-.1 ? 'Druga szansa!' : checkpoint ? 'Belka '+checkpoint+' / 3' : 'Do flagi!'
  if (!won && untilShot <= 3) {
    info.textContent = untilShot > 0 ? 'Uciekaj! Laser za ' + Math.ceil(untilShot) + ' s' : hit ? 'Druga szansa!' : 'Udało się uniknąć lasera!'
  }
}
let previous=performance.now()
renderer.setAnimationLoop(time => {
  const elapsed = Math.max(0,Math.min(.25,(time-previous)/1000))
  update(Math.min(.04,elapsed),elapsed)
  previous=time
  renderer.render(scene,camera)
})
