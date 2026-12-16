import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import explorerUrl from './art/explorer.glb?url'
import meadowUrl from './art/meadow.glb?url'
import oakUrl from './art/oak.svg'
import leavesUrl from './art/leaves.svg'
import grassUrl from './art/grass.svg'
import weaveUrl from './art/weave.svg'

const models=new GLTFLoader()
const images=new T.TextureLoader()
async function texture(url,x=1,y=1) {
  const map=await images.loadAsync(url)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(x,y)
  map.anisotropy=4
  return map
}
const [cast,grove,oak,leaves,grass,weave]=await Promise.all([
  models.loadAsync(explorerUrl),models.loadAsync(meadowUrl),
  texture(oakUrl),texture(leavesUrl),texture(grassUrl,20,20),texture(weaveUrl)
])
const bark=oak.clone()
bark.center.set(.5,.5)
bark.rotation=Math.PI/2
bark.repeat.set(2,1)
const maps={Bark:bark,Oak:oak,Jacket:weave,Denim:weave,Pack:weave,Pocket:weave,Hood:weave}
for(const {scene} of [cast,grove]) scene.traverse(part=>{
  if(!part.isMesh) return
  part.castShadow=part.receiveShadow=true
  const m=part.material
  m.map=m.name.startsWith('Leaf')?leaves:maps[m.name]??null
})

export const hero=cast.scene.getObjectByName('Explorer')
const pair=name=>['L','R'].map(side=>hero.getObjectByName(name+side))
export const legs=pair('Leg')
const arms=pair('Arm')
export function swingArms() {
  arms.forEach((arm,i)=>arm.rotation.x=-legs[i].rotation.x*.8)
}

const outfits=[0,1,2,3].map(index=>{
  const palette=new Map()
  hero.traverse(part=>{
    if(!part.isMesh || palette.has(part.material.name)) return
    const m=part.material.clone()
    if(index===1 && ['Jacket','Hood'].includes(m.name)) m.color.set(0x009d96)
    if(index===2 && !['Skin','Blush','Nose','Eyes','Glint','Brow'].includes(m.name)) {
      m.color.set(['Sole','Zip','Trim'].includes(m.name)?0x38415b:0x101324)
    }
    if(index===3) {
      m.color.set(0x060718)
      if(m.name==='Eyes') m.emissive.set(0x009fff)
    }
    palette.set(m.name,m)
  })
  return palette
})

export function dress(model,index) {
  model.getObjectByName('Hair').visible=index<2
  model.getObjectByName('Braids').visible=index===1
  model.getObjectByName('Expression').visible=index!==3
  model.traverse(part=>{
    if(!part.isMesh) return
    part.material=outfits[index].get(part.material.name)
    if(part.material.name==='Brow') part.rotation.z=Math.sign(part.position.x)*(index===2?.47:.11)
    if(part.material.name==='Eyes') {
      part.scale.set(index===3?.092:.061,index===2?.055:.092,.032)
    }
  })
}

// Keep the collision and motion groups in the game. Batch repeated artwork inside them.
function scatter(parent,name,placements) {
  const source=grove.scene.getObjectByName(name)
  source.updateMatrixWorld(true)
  source.traverse(part=>{
    if(!part.isMesh) return
    const batch=new T.InstancedMesh(part.geometry,part.material,placements.length)
    batch.castShadow=batch.receiveShadow=true
    const matrix=new T.Matrix4()
    placements.forEach(({transform,tint},i)=>{
      batch.setMatrixAt(i,matrix.multiplyMatrices(transform,part.matrixWorld))
      batch.setColorAt(i,tint)
    })
    parent.add(batch)
  })
}

export function plantMeadow(meadow,ground) {
  ground.material.map=grass
  const trees=[],flowers=[]
  const random=T.MathUtils.seededRandom
  random(544)
  for(let i=0;i<76;i++) {
    const x=(i%2?1:-1)*(6.6+random()*30)
    const z=10-random()*58
    const size=.68+random()*.72
    const transform=new T.Matrix4().makeRotationY(random()*Math.PI*2)
    transform.scale(new T.Vector3(size,size*(.85+random()*.32),size))
    transform.setPosition(x,-8,z)
    trees.push({transform,tint:new T.Color([0xffffff,0x9fe6ff,0xeaffba][i%3])})
  }
  for(let i=0;i<145;i++) {
    const size=.54+random()*.94
    const transform=new T.Matrix4().makeScale(size,size,size)
    transform.setPosition(random()*26-13,-8,6-random()*38)
    flowers.push({transform,tint:new T.Color([0xffffff,0xffceb7,0xffef79][i%3])})
  }
  scatter(meadow,'Orchard',trees)
  scatter(meadow,'Daisy',flowers)
}

export function addBoards(platform,a,b,width) {
  const count=12
  const length=(b-a)/count
  const placements=Array.from({length:count},(_,i)=>{
    const transform=new T.Matrix4().makeScale(width,1,length-.004)
    if(i%3===0) transform.multiply(new T.Matrix4().makeRotationY(Math.PI))
    transform.setPosition(0,0,-a-(i+.5)*length)
    return {transform,tint:new T.Color([0xffedd5,0xffffff,0xffdabd,0xfff9e3][i%4])}
  })
  scatter(platform,'Board',placements)
}
export function wood(part) {
  part.material.map=oak
}
export function leafCover(part) {
  part.material.map=leaves
}
