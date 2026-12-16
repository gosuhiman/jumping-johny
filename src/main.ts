import { makePurpleHazards, enableAudio } from './purple.ts'
import { resetClouds, updateClouds, cloudDuration } from './clouds.ts'
import { advanceFrame } from './clock.ts'
import { makeSlide } from './slide.ts'
import { makeLaser } from './laser.ts'
import { makeWorldMap } from './worldMap.ts'
import { makeTransitions } from './transitions.ts'
import { makeEffects } from './effects.ts'
import { makeCourses, type Beam } from './courses.ts'
import * as T from 'three'
import { makeTreetops } from './treetops.ts'
import { makeTeam } from './team.ts'
import { named } from './modelParts.ts'
import { isArtMesh, hero, dress, pulseEyes, waveFlags, makeClearing, prop, spiritMaterial } from './models.ts'
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import { makeAnimator } from './animation.ts'
import { resolvePlatforms, stride, fall, jumpSpeed } from './platforms.ts'
import { element } from './dom.ts'
import { courses as courseSpecs, isStage, levels, type CourseId, type StageId, type LevelId, shortcut, beamX } from './levels.ts'
import { scene, camera, renderer, followWithSun, shape, box, oval } from './render.ts'

const layout=makeCourses(scene)
const {meadow,sky,tree,loot,treeLoot,door,alcove,hollow,fadeHouse,closedMeadow,
  routes,floors,select,animateLava}=layout
const guards:{pile:T.Object3D,body:T.Object3D,side:number}[] = []
function guardTreasure(pile:T.Object3D) {
  for(const side of [-1,1]) {
    const body=prop(pile,'Imp',side*.68,.53,.85)
    body.traverse(part=>{
      if(!isArtMesh(part) || !['Plum','Horn'].includes(part.material?.name)) return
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
function guardHit(dt:number,lastY:number) {
  protection=Math.max(0,protection-dt)
  for(const {body,pile,side} of guards) {
    if(!body.visible || !pile.visible || !pile.parent?.visible) continue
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
function collectTreasure(pile:T.Object3D) {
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
const treasure = element('#treasure')
let points = 0
let boosted = false
function showPoints() {
  treasure.textContent = 'Skarby · '+points+(points>=5 && !boosted && !treetops.world.visible ? '   I → 10 ♥' : '')
}
function center(beam:Beam) {
  return beam.platform.position.x
}
const cloudTimer = element<HTMLProgressElement>('#cloudTimer')
cloudTimer.max = cloudDuration
let motionTime = 0
function moveBeams(dt:number) {
  motionTime += dt
  for(let i=1;i<course.length-1;i++) {
    const position = course[i].platform.position
    const next=beamX(courseSpecs[activeCourse()].motion,motionTime,i)
    if(grounded && checkpoint===i) x += next-position.x
    position.x = next
  }
}
let level:LevelId = 'meadow'
function activeCourse():CourseId {
  if(isStage(level)) throw new Error('Brak trasy dla '+level)
  return level
}
let course=routes.meadow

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
const keys = new Set<string>()
const pressed = (a:string,b:string) => Number(keys.has(a)||keys.has(b)||team.held(a))
const info = element('#info')
let x=0, s=0, y=0, speed=0, checkpoint=0, grounded=true, won=false
const radius=.9
const laser=makeLaser(radius)
const {target}=laser
scene.add(target)
const shotInterval = 20
let untilShot = shotInterval
let hit = false
function updateLaser(dt:number) {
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
  if(untilShot<=-.65) target.visible=false
  if(target.visible) laser.animate(untilShot,camera)
  if (untilShot <= -1) untilShot += shotInterval
  return before > 0 && untilShot <= 0 && hit
}
const hazards=makePurpleHazards(layout,effects)
const hearts = element('#hearts')
const warning = element('#warning')
let lives = 3
let restartDelay = 0
let heartDisplay = ''
function showLives() {
  const total = boosted ? 10 : courseSpecs[activeCourse()].lives
  if(heartDisplay===lives+'/'+total) return
  heartDisplay = lives+'/'+total
  hearts.className = boosted ? 'boost' : ''
  hearts.textContent='♥'.repeat(Math.floor(lives))
  if(lives%1) {
    const half=document.createElement('span')
    half.className='half'
    half.textContent='♥'
    hearts.append(half)
  }
  const empty=document.createElement('span')
  empty.style.color='black'
  empty.textContent='♥'.repeat(Math.max(0,total-Math.ceil(lives)))
  hearts.append(empty)
}
let ghostTime = 0
const ghostMaterials = [0x91ecff,0xd3a4ff,0xff9ecb].map(spiritMaterial)
const ghosts = Array.from({length:Math.max(...Object.values(courseSpecs).map(spec=>spec.ghostHomes.length))},(_,n) => {
  const body=prop(scene,'Wisp')
  body.traverse(part=>{
    if(!isArtMesh(part) || part.material.name!=='Spirit') return
    part.material=ghostMaterials[n%ghostMaterials.length]
  })
  return {body,home:course[0],near:0,wings:['WingL','WingR'].map(name=>named(body,name))}
})
function resetGhosts() {
  ghostTime = 0
  lives = courseSpecs[activeCourse()].lives
  ghosts.forEach((g,n) => {
    const index=courseSpecs[activeCourse()].ghostHomes[n]
    g.body.visible=index!==undefined
    if(!g.body.visible) return
    g.home=course[index]
    g.body.position.set(center(g.home),.62,-(g.home.a+g.home.b)/2)
    if(level==='sky' && n===0) g.body.position.x += 1.5
    g.near = 0
  })
}
function updateGhosts(dt:number,lastY:number) {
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
    lives=Math.max(0,lives-1)
    for(const g of ghosts) g.near = 0
    longest = 0
  }
  showLives()
  warning.textContent = longest ? 'Wskocz na duszka! '+Math.ceil(3-longest)+' s' : ''
  return lives===0
}
function reset(i:number) {
  actor.reset(yaw)
  cloudTimer.hidden = true
  resetClouds(course)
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
const team=makeTeam(scene,preview,jump)
function jump() {
  if(basketMode || clearing.visible || transition.active || celebration || slide.active || won || restartDelay || hazards.caught || hit) return
  if(treetops.world.visible) return treetops.jump()
  if(grounded) {
    speed=jumpSpeed
    grounded=false
  }
}
const treetops = makeTreetops({scene,box,oval,shape,hero,actor,camera,info,warning,team,
  effects,award:collectTreasure,changeScreen})
function startTreetops(atHoney=false,stage:StageId='forest') {
  resetStage(stage)
  for(const g of ghosts) g.body.visible=false
  hearts.hidden=true
  treetops.start(atHoney,stage)
  showPoints()
}
const transition=makeTransitions()
const curtain=element('#curtain')
let worldMap:ReturnType<typeof makeWorldMap>
function changeScreen(change:()=>void,journey?:()=>void) {
  keys.clear()
  team.suspend()
  transition.start(()=>{
    change()
    if(!basketMode) simulate(0)
  },journey)
}
function advance(next:LevelId) {
  changeScreen(()=>startLevel(next),()=>{
    worldMap??=makeWorldMap()
    worldMap.begin(level,next,costume)
  })
}
function resetStage(id:LevelId) {
  effects.clear()
  celebration=null
  level=id
  select(id)
  treetops.world.visible=false
  slide.cancel()
  won=target.visible=hit=false
  hazards.reset()
  keys.clear()
  cloudTimer.hidden=true
  warning.textContent=''
  restartDelay=yaw=motionTime=protection=0
  untilShot=shotInterval
}
function startLevel(id:LevelId) {
  if(isStage(id)) return startTreetops(false,id)
  resetStage(id)
  course=routes[id]
  const spec=courseSpecs[id]
  boosted = false
  if(id==='lava') loot.visible=true
  if(id==='meadow') treeLoot.visible=true
  for(const guard of guards) guard.body.visible=true
  showPoints()
  hearts.hidden=false
  scene.background.set(spec.background)
  scene.fog.color.set(spec.fog)
  resetGhosts()
  reset(0)
}
let yaw = 0
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('mousemove',e=>{
  if((e.buttons & 2) && !basketMode && !transition.active && !clearing.visible && !celebration && !slide.active && !won) yaw -= e.movementX*.006
})
const localPreview = import.meta.env.DEV && ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
const slide=makeSlide({sky,shape,hero,actor,camera,info,pressed})
const pick = element('#pick')
let selection:{model:T.Object3D,age:number}|null=null
let celebration:{age:number,next:LevelId|null,base:number}|null=null
function finish(next:LevelId|null) {
  effects.confetti()
  celebration={age:0,next,base:hero.position.y}
  keys.clear()
  target.visible=false
  hazards.hide()
  cloudTimer.hidden=true
  warning.textContent=''
  info.textContent='Brawo! Meta! 🏆'
}
function celebrate(dt:number) {
  if(!celebration) return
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
function chooseHero(index:number) {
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
  if(!selection) return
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
document.querySelectorAll<HTMLButtonElement>('#pick button').forEach((button,index)=>button.onclick=()=>chooseHero(index))
const basketScreen=element('#loading')
let basketMode=false
let ready=false
newGame()
element('#skyShortcut').hidden = !localPreview
window.addEventListener('keydown', e => {
  if(e.repeat || transition.active || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
  if(ready && (e.code==='KeyL' || basketMode)) {
    if(e.code==='KeyL' || e.code==='KeyI' || e.code==='Escape') {
      keys.clear()
      team.suspend()
      transition.start(()=>{
        basketMode=e.code==='KeyL' && !basketMode
        basketScreen.hidden=!basketMode
        element('#loading p').textContent='★ 0'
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
     !restartDelay && !hazards.caught && !slide.active) {
    points-=5
    boosted=true
    lives=10
    showLives()
    showPoints()
  }
  if(e.code==='Space') jump()
})
window.addEventListener('keyup', e => {
  team.relay(e.code,false)
  keys.delete(e.code)
})
window.addEventListener('blur', () => keys.clear())
function update(dt:number) {
  if(basketMode && !transition.active) return
  if(transition.active) {
    transition.tick(dt)
    curtain.style.opacity=String(transition.opacity)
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
  simulate(dt)
  if(clearing.visible) {
    for(const mannequin of menuActors) mannequin.tick(dt)
  } else {
    waveFlags(dt,!!celebration)
    if(won) actor.move('win')
    else if(hazards.caught || restartDelay>0) actor.move('ground')
    actor.tick(dt)
  }
  effects.tick(dt)
}
function simulate(dt:number) {
  if(clearing.visible) {
    camera.position.set(0,2.1,Math.max(4.6,8.5/camera.aspect))
    camera.lookAt(0,.94,0)
    return
  }
  if(celebration) return celebrate(dt)
  if(won) return
  if(hit) {
    updateLaser(dt)
    if(untilShot<=-.3) changeScreen(()=>{
      hit=target.visible=false
      reset(level==='sky' ? Math.max(0,checkpoint-1) : 0)
    })
    return
  }
  if(hazards.caught) {
    if(hazards.release(dt)) changeScreen(()=>startLevel('sky'))
    return
  }
  if(slide.active) {
    if(slide.update(dt)) finish(courseSpecs[activeCourse()].next)
    return
  }
  if(restartDelay>0) {
    restartDelay -= dt
    if(restartDelay>0) return
    return changeScreen(()=>startLevel(level))
  }
  const right = pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA')
  const forward = pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS')
  const dx = right*Math.cos(yaw)-forward*Math.sin(yaw)
  const ds = forward*Math.cos(yaw)+right*Math.sin(yaw)
  if(treetops.world.visible) {
    const result=treetops.update(dt,dx,ds,yaw)
    if(result==='retryForest') changeScreen(()=>startLevel('forest'))
    else if(result==='finished') finish(levels[level].next)
    return
  }
  if(courseSpecs[activeCourse()].motion!=='still') moveBeams(dt)
  const distance=stride(dt,dx,ds)
  x+=dx*distance
  s+=ds*distance
  const lastY=y
  ;({y,vy:speed}=fall(y,speed,dt))
  const surfaces=level==='meadow' && door.visible ? closedMeadow : floors[activeCourse()]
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
  if(level==='meadow' || level==='lava') guardHit(dt,lastY)
  if(grounded) {
    speed=0
    checkpoint=inTree ? 2 : stone ? 0 : i>=0 ? i : checkpoint
    if(lives>0 && inTree && treeX<.95 && depth>4.95) collectTreasure(treeLoot)
    if(lives>0 && stone && loot.visible && Math.hypot(x-loot.position.x,s+loot.position.z)<.65) {
      collectTreasure(loot)
    }
    if(i===course.length-1) {
      if(courseSpecs[activeCourse()].exit==='slide') {
        grounded = target.visible = false
        cloudTimer.hidden = true
        warning.textContent = ''
        info.textContent = 'Zjeżdżamy!'
        return slide.begin(x,s)
      }
      hero.position.set(x,y,-s)
      return finish(courseSpecs[activeCourse()].next)
    }
  }
  const remaining=updateClouds(course,grounded ? i : -1,dt)
  cloudTimer.hidden=remaining===undefined
  if(remaining!==undefined) cloudTimer.value=remaining
  if(remaining===0) grounded=false
  if(level==='purple') {
    const player={x,s,y,speed,lives,grounded,checkpoint}
    hazards.tick(dt,lastY,player)
    ;({y,speed,lives,grounded}=player)
  }
  if(hazards.caught) {
    info.textContent = 'Macki! Wracasz do Nieba!'
    return
  }
  const struck = updateLaser(dt)
  if(struck) {
    info.textContent='Trafienie!'
    return
  }
  if(y < -5) {
    return changeScreen(()=>reset(Math.max(0,checkpoint-courseSpecs[activeCourse()].setback)))
  }
  if(lives===0 || updateGhosts(dt,lastY)) {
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
  if(level==='purple' && hazards.countdown) {
    warning.textContent = 'Macki za '+hazards.countdown+' s!'
  }
  if(inTree && !warning.textContent) warning.textContent=treeLoot.visible?'Wejdź do pnia!':'Skarb zebrany!'
  if(protection>0) warning.textContent='Strażnik! −2 ♥'
  const title=courseSpecs[activeCourse()].title
  info.textContent=won ? 'Brawo! Meta! 🏆' : y<-.1 ? 'Druga szansa!' : title+' '+checkpoint+' / '+(course.length-2)
  if (!won && untilShot <= 3) {
    info.textContent = untilShot > 0 ? 'Uciekaj! Laser za ' + Math.ceil(untilShot) + ' s' : hit ? (level==='sky' ? 'Chmurkę wstecz!' : 'Od początku poziomu!') : 'Udało się uniknąć lasera!'
  }
}
let previous=performance.now()
document.addEventListener('visibilitychange',()=>{
  keys.clear()
  previous=performance.now()
})
function frame(time:number) {
  if(basketMode && !transition.active) {
    previous=time
    return
  }
  advanceFrame((time-previous)/1000,update)
  if(!transition.active && !basketMode) team.update(hero,costume,treetops.world.visible?treetops.side:level,actor.state)
  animateLava(time)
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
