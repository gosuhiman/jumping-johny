import * as T from 'three'
import { courseIds, courses as courseSpecs, mapCourses, type CourseId, type LevelId } from './levels.ts'
import type { Surface } from './platforms.ts'
import { houseWall, makeHouseFade } from './house.ts'
import { isArtMesh, plantMeadow, addBoards, wood, leafCover, prop, liquid } from './models.ts'
import { shape, box, oval, sphere } from './render.ts'

export type Beam={a:number,b:number,width:number,platform:T.Group,spikeSide?:number,cloud?:{bar:ReturnType<typeof box>,strength:number}}
export type Floor=Surface & {i?:number,tree?:boolean,stone?:boolean}

export function makeCourses(scene:T.Scene) {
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
  const lavaMap=liquid(lava,24,'magma')
  const embers:ReturnType<typeof oval>[] = []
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
  const houseWalls:ReturnType<typeof houseWall>[]=[]
  function wall(...args:[number,number,number,number,number,number,number]) {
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
    if(!isArtMesh(part) || part===roof) return
    if(part.parent===foliage) leafCover(part)
    else wood(part)
  })
  const treeLoot = loot.clone()
  hollow.add(treeLoot)
  treeLoot.position.set(0,0,-5.5)
  treeLoot.scale.setScalar(.78)
  function makeCourse(track:T.Group,count:number) {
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
        for(const part of platform.children) if(!(part instanceof T.InstancedMesh)) wood(part)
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
  function makeSky() {
    const path:Beam[] = []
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
        path[n].cloud={strength:1,bar:box(cloud,0x21df85,0,.045,-d+1.04,2.1,.025,.23)}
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
  const beasts:{body:T.Object3D,home:T.Vector3,pad:T.Group,side:number}[] = []
  const fumes:ReturnType<typeof shape>[] = []
  const rimGeometry = new T.TorusGeometry(.74,.26,7,16)
  const rimMaterial = new T.MeshStandardMaterial({color:0xc38aff})
  const cupMaterial = new T.MeshStandardMaterial({color:0x53138f})
  function addSuckers(parent:T.Object3D,points:{p:T.Vector3,r:number}[]) {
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
    const path:Beam[] = []
    for(let i=0;i<=15;i++) {
      const pad = new T.Group()
      purple.add(pad)
      const d = 5*i
      path.push({a:d-1.7,b:d+1.7,width:3.4,platform:pad})
      prop(pad,'NightPad',0,0,-d)
      if(i===0 || i===15) continue
      const spikeSide = i%3===0 ? (i%2 ? 1 : -1) : 0
      path[i].spikeSide = spikeSide
      if(spikeSide) {
        box(pad,0xff3f46,spikeSide*1.35,.025,-d,.7,.05,3.4)
        for(let j=-2;j<=2;j++) {
          shape(pad,new T.ConeGeometry(.32,.85,8),0xffead3,spikeSide*1.35,.45,-d+j*.66)
        }
      }
      if(i%2===0) continue
      const beast=prop(pad,'Imp')
      if(i%4===3) beast.scale.setScalar(.78)
      const home = new T.Vector3(i%4===1 ? -.74 : .74,.46,-d)
      beast.position.copy(home)
      beasts.push({body:beast,home,pad,side:spikeSide})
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
  const layouts:Record<CourseId,{track:T.Group,path:Beam[]}>={
    meadow:{track:meadow,path:makeCourse(meadow,3)},
    lava:{track:volcano,path:makeCourse(volcano,6)},
    sky:{track:sky,path:makeSky()},
    purple:{track:purple,path:makePurple()}
  }
  const routes=mapCourses(id=>layouts[id].path)
  const floors=mapCourses((id):Floor[]=>routes[id].map((surface,i)=>({
    ...surface,i,h:0,thickness:courseSpecs[id].thickness
  })))
  for(const id of courseIds) {
    if(courseSpecs[id].ghostHomes.some(i=>!routes[id][i])) throw new Error('Błędna pozycja ducha na trasie '+id)
  }
  function select(id:LevelId) {
    for(const name of courseIds) layouts[name].track.visible=name===id
  }
  const houseStart=-tree.position.z
  floors.meadow.push(
    {x:tree.position.x,a:houseStart-1.7,b:houseStart+6.6,h:0,width:3.8,thickness:8,tree:true},
    ...houseWalls.map(wall=>wall.surface),
    {x:tree.position.x,a:houseStart+.45,b:houseStart+3.55,h:2.5,width:2.8,thickness:.08}
  )
  const closedMeadow:Floor[]=[...floors.meadow,doorSurface]
  for(const [x,d,r] of stones) {
    floors.lava.push({x,a:d-r,b:d+r,h:0,width:2*r,round:true,thickness:6,stone:true})
  }
  function animateLava(time:number) {
    if (volcano.visible) {
      bigCoin.rotation.z=time*.003
      lavaMap.offset.x=time*.00003
      lava.position.y = -6.5 + .08*Math.sin(time*.003)
      embers.forEach((spark,i) => {
        spark.position.y = -6 + (time*.002+i*1.73)%9
      })
    }
  }
  return {meadow,sky,purple,tree,loot,treeLoot,door,alcove,hollow,fadeHouse,closedMeadow,
    beasts,fumes,addSuckers,routes,floors,select,animateLava}
}
