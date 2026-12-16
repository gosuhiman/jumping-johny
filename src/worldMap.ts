import type { Placement } from './models.ts'
import type { LevelId } from './levels.ts'
import { element } from './dom.ts'
type Motion=(time:number)=>void
type Route={path:T.CatmullRomCurve3,markers:ReturnType<typeof oval>[]}
import * as T from 'three'
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import { makeAnimator } from './animation.ts'
import { islands, levels } from './levels.ts'
import { shape, oval, box } from './render.ts'
import { hero, dress, prop, liquid, wood, scatter, stoneCover } from './models.ts'

function disk(parent:T.Object3D,color:number,r:number,y:number,h:number,base=r) {
  return shape(parent,new T.CylinderGeometry(r,base,h,32),color,0,y-h/2,0)
}

function landscape(id:LevelId,land:T.Group,color:number,motions:Motion[]) {
  const rim=disk(land,0x5ae4df,2.69,-.74,.06)
  rim.material.emissive.set(0x115855)
  disk(land,0xccfcff,2.44,-.7,.08)
  stoneCover(disk(land,0xbe8464,2.1,-.18,.52,2.28))
  const top=disk(land,color,2.06,0,.24,2.15)
  if(id==='meadow' || id==='forest') {
    const trees:Placement[]=[],flowers:Placement[]=[]
    function plant(batch:Placement[],x:number,z:number,size:number) {
      const transform=new T.Matrix4().makeScale(size,size,size).setPosition(x,0,z)
      batch.push({transform,tint:new T.Color(0xffffff)})
    }
    for(const side of [-1,1]) {
      plant(trees,side*1.14,-.94,.37+side*.04)
      if(id==='meadow') plant(trees,side*.62,-1.47,.45)
      if(id==='meadow'||side<0) for(let i=0;i<6;i++) plant(flowers,side*(.4+i*.21),1.25+.22*Math.sin(i),.56)
    }
    if(id==='forest') {
      for(const side of [-1,1]) {
        prop(land,'Stump',side*1.54,.93,-.42).scale.set(.24,.18,.24)
      }
      wood(box(land,0xd18c41,0,1.05,-1.17,2.5,.15,.62))
      prop(land,'Treasure',0,1.12,-1.17).scale.setScalar(.66)
    }
    scatter(land,'Orchard',trees)
    scatter(land,'Daisy',flowers)
  } else if(id==='lava') {
    liquid(top,2,'magma')
    const cone=shape(land,new T.CylinderGeometry(.49,.92,1.54,10),0x6a3645,0,.78,-1.4)
    stoneCover(cone)
    const crater=disk(land,0xffc013,.52,1.59,.18,.61)
    crater.position.z=-1.4
    crater.material.emissive.set(0xff5e00)
    for(let i=0;i<5;i++) {
      const a=i*1.26
      const stream=oval(land,0xff7410,.61*Math.sin(a),1.18,-1.4+.61*Math.cos(a),.13,.53,.13)
      stream.rotation.set(-.35*Math.cos(a),0,.35*Math.sin(a))
      const spark=oval(land,0xffc521,0,0,0,.08,.08,.08)
      motions.push(time=>{
        const t=(time*1.5+i*.2)%1
        spark.position.set(.9*t*Math.sin(a),1.6+t*(3-3.25*t),-1.4+.9*t*Math.cos(a))
        spark.scale.setScalar(.11*(1-t))
      })
    }
    for(let i=0;i<6;i++) {
      const a=.56+i*.4
      prop(land,'Basalt',1.64*Math.cos(a),0,1.64*Math.sin(a)).scale.set(.27,.29+i%3*.15,.27)
    }
  } else if(id==='sky') {
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4
      prop(land,'Cumulus',1.64*Math.sin(a),-.09,1.64*Math.cos(a)).scale.set(.84,.52,.73)
    }
    const wisp=prop(land,'Wisp',0,1.22,-1.3)
    wisp.scale.setScalar(.81)
    motions.push(time=>wisp.position.y=1.22+.22*Math.sin(5*time))
  } else if(id==='purple') {
    liquid(top,2)
    for(const angle of [0,1.1,2.3,3.2,5.63]) {
      const arm=new T.Group()
      land.add(arm)
      arm.position.set(1.48*Math.sin(angle),0,1.48*Math.cos(angle))
      arm.rotation.y=angle
      motions.push(time=>arm.rotation.z=.24*Math.sin(time*4+angle))
      const line=new T.CatmullRomCurve3([
        new T.Vector3(),new T.Vector3(.16,.67,.29),new T.Vector3(-.26,1.44,.38),new T.Vector3(-.5,1.55,.02)
      ])
      shape(arm,new T.TubeGeometry(line,18,.17,10),0xb22bd1,0,0,0)
      for(let j=1;j<7;j++) {
        const p=line.getPoint(j/8)
        oval(arm,0xff9ecf,p.x,p.y,p.z+.15,.082,.08,.05)
      }
    }
  } else if(id==='sea') {
    for(const side of [-1,1]) prop(land,'Palm',side*1.2,0,-.8).scale.setScalar(.44)
    const boat=prop(land,'Speedboat',.2,-.63,2.9)
    boat.scale.setScalar(.41)
    boat.rotation.y=1.35
    motions.push(time=>{
      boat.position.x=1.7-time
      boat.position.y=-.72+.05*Math.sin(6*time)
    })
    prop(land,'Treasure',.18,0,-1.22).scale.setScalar(.5)
  } else if(id==='acid') {
    liquid(top,2,'acid')
    for(let i=0;i<3;i++) {
      const pipe=disk(land,0x626787,.31,1.32-i*.3,1.32-i*.3)
      pipe.position.setX(i*.78-.78).setZ(-1.26)
      const lip=disk(land,0xffae19,.38,1.4-i*.3,.19)
      lip.position.setX(pipe.position.x).setZ(-1.26)
      const goo=disk(land,0xb8ff13,.29,1.42-i*.3,.02)
      goo.position.setX(pipe.position.x).setZ(-1.26)
    }
    for(const a of [0,.49,.95,2.43,3.92,4.62,5.22,5.78]) {
      const bubble=oval(land,0xeaff54,1.54*Math.sin(a),.08,1.54*Math.cos(a),.1,.1,.1)
      motions.push(time=>bubble.scale.setScalar(.12+.08*Math.sin(6*time+a*3)))
    }
  }
  disk(land,0xffb32a,.71,.075,.09)
  disk(land,0xffefb5,.61,.09,.02)
}

export function makeWorldMap() {
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
  const ocean=box(scene,0x2ec4de,0,-.91,0,105,.24,105)
  const oceanMap=liquid(ocean,16)
  scene.add(new T.HemisphereLight(0xfffaff,0xffdec9,1.85))
  const sun=new T.DirectionalLight(0xfff4de,2.25)
  sun.position.set(-6,15,7)
  sun.castShadow=true
  sun.shadow.camera=new T.OrthographicCamera(-16,16,12,-12,1,40)
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.normalBias=.015
  sun.shadow.bias=-.0002
  scene.add(sun)
  const paths=new Map<LevelId,Route>()
  const motions:Motion[]=[]
  const nodes:Record<string,T.Group>={}
  for(const id of Object.keys(islands) as LevelId[]) {
    const [x,z,color]=islands[id]
    const land=new T.Group()
    land.position.set(x,0,z)
    scene.add(land)
    landscape(id,land,color,motions)
    nodes[id]=land
  }
  for(const id of Object.keys(levels) as LevelId[]) {
    const {next}=levels[id]
    if(!next) continue
    const a=nodes[id].position,b=nodes[next].position
    const middle=a.clone().lerp(b,.5)
    middle.z+=.49
    const path=new T.CatmullRomCurve3([a,middle,b])
    const markers=[]
    const count=Math.ceil(path.getLength()/.44)
    for(let i=2;i<count-1;i++) {
      const t=i/count,p=path.getPointAt(t),dir=path.getTangentAt(t)
      const plank=box(scene,0xda8440,p.x,.012,p.z,.8,.1,.4,.04)
      wood(plank)
      plank.rotation.y=Math.atan2(dir.x,dir.z)
      markers.push(oval(scene,0xfff8cf,p.x,.09,p.z,.094,.035,.094))
    }
    paths.set(id,{path,markers})
  }
  const traveler=cloneRig(hero)
  traveler.visible=true
  scene.add(traveler)
  const actor=makeAnimator(traveler)
  const ring=shape(scene,new T.TorusGeometry(.79,.055,8,48),0xffcf25,0,.125,0)
  ring.rotation.x=Math.PI/2
  ring.material.emissive.set(0xff9c10)
  const label=element('#route')
  const offset=new T.Vector3(0,22,18)
  const focus=new T.Vector3()
  let route:Route

  function begin(from:LevelId,to:LevelId,costume:number) {
    const path=paths.get(from)
    if(!path || levels[from].next!==to) throw new Error('Brak trasy z '+from+' do '+to)
    route=path
    ring.position.copy(nodes[to].position).y=.13
    for(const {markers} of paths.values()) {
      for(const m of markers) m.material.color.set(0xfff8cf)
    }
    dress(traveler,costume)
    const dir=route.path.getTangentAt(0)
    actor.reset(Math.atan2(-dir.x,-dir.z))
    label.textContent=islands[from][3]+'  →  '+islands[to][3]
  }
  function update(time:number,dt:number,aspect:number) {
    for(const move of motions) move(time)
    const travel=T.MathUtils.smoothstep(time,.43,2.69)
    const zoom=T.MathUtils.smoothstep(time,.1,1.72)
    const {path,markers}=route
    traveler.position.copy(path.getPointAt(travel))
    const hop=T.MathUtils.clamp((time-2.67)/.47,0,1)
    traveler.position.y=.095+1.9*hop*(1-hop)
    traveler.scale.setScalar(.86)
    const dir=path.getTangentAt(travel)
    if(travel===1) actor.move('win',0,0,0,0,Math.PI)
    else actor.move('ground',travel>0?dir.x:0,travel>0?-dir.z:0)
    actor.tick(dt)
    markers.forEach((m,i)=>{
      const lit=travel>=(i+2)/(markers.length+3)
      m.material.color.set(lit?0xffab0a:0xffffff)
      m.scale.y=lit?.081:.035
    })
    ring.scale.setScalar(1+.12*Math.sin(time*8))
    oceanMap.offset.y=time*.018
    const width=T.MathUtils.lerp(Math.max(27,16*aspect),Math.max(11,7.6*aspect),zoom)
    focus.set(0,0,-.8).lerp(traveler.position,zoom)
    camera.left=-width/2
    camera.right=width/2
    camera.top=width/(2*aspect)
    camera.bottom=-camera.top
    camera.position.copy(focus).add(offset)
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
  }
  return {scene,camera,begin,update}
}
