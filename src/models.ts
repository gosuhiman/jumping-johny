import { named } from './modelParts.ts'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import explorerUrl from './art/explorer.glb?url'
import meadowUrl from './art/meadow.glb?url'
import worldsUrl from './art/worlds.glb?url'
import oakUrl from './art/oak.svg'
import leavesUrl from './art/leaves.svg'
import grassUrl from './art/grass.svg'
import weaveUrl from './art/weave.svg'
import stoneUrl from './art/stone.svg'
import surfUrl from './art/surf.svg'
import magmaUrl from './art/magma.svg'
import acidUrl from './art/acid.svg'
import plateUrl from './art/plate.svg'
import mistUrl from './art/mist.svg'

export type Placement={transform:T.Matrix4,tint:T.Color}
type Shader=Parameters<T.Material['onBeforeCompile']>[0]
type ArtMesh=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
export function isArtMesh(part:T.Object3D):part is ArtMesh {
  return part instanceof T.Mesh && part.material instanceof T.MeshStandardMaterial
}

const models=new GLTFLoader()
const images=new T.TextureLoader()
async function texture(url:string,x=1,y=1) {
  const map=await images.loadAsync(url)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(x,y)
  map.anisotropy=4
  return map
}
const [cast,grove,worlds,oak,leaves,grass,weave,stone,surf,magma,acid,plate,mist]=await Promise.all([
  models.loadAsync(explorerUrl),models.loadAsync(meadowUrl),models.loadAsync(worldsUrl),
  texture(oakUrl),texture(leavesUrl),texture(grassUrl,20,20),texture(weaveUrl),
  texture(stoneUrl),texture(surfUrl),texture(magmaUrl),texture(acidUrl),
  texture(plateUrl),texture(mistUrl,3,2)
])
const bark=oak.clone()
bark.center.set(.5,.5)
bark.rotation=Math.PI/2
bark.repeat.set(2,1)
const maps:Record<string,T.Texture>={
  Bark:bark,Oak:oak,Jacket:weave,Denim:weave,Pack:weave,Pocket:weave,Hood:weave,
  Rock:stone,Pumice:stone,Obsidian:stone,Banner:weave,Plum:weave,Cut:oak,
  CloudWhite:mist,CloudBlue:mist,Sand:stone
}
for(const {scene} of [cast,grove,worlds]) scene.traverse(part=>{
  if(!isArtMesh(part)) return
  part.castShadow=part.receiveShadow=true
  const m=part.material
  m.map=m.name.startsWith('Leaf')?leaves:maps[m.name]??null
  if(['Hot','Violet','Elixir','Jet'].includes(m.name)) m.emissive.copy(m.color).multiplyScalar(.62)
  if(['Glass','Hull','Deck','Elixir','Trim'].includes(m.name)) m.roughness=.29
})

// All flags share this mesh. Keep the seam at the pole fixed.
const flag=named(worlds.scene,'Finish').children.find(p=>isArtMesh(p) && p.material.name==='Banner')
if(!flag || !isArtMesh(flag)) throw new Error('Brak flagi')
const banner=flag.geometry
const fabric=banner.attributes.position
if(!(fabric instanceof T.BufferAttribute)) throw new Error('Brak wierzchołków flagi')
const rest=fabric.clone()
fabric.setUsage(T.DynamicDrawUsage)
let wind=0
export function waveFlags(dt:number,celebrating:boolean) {
  wind+=dt*(celebrating?11:5)
  for(let i=0;i<fabric.count;i++) {
    const x=rest.getX(i)
    const phase=x*5-wind
    const strength=x*(celebrating?.195:.11)
    fabric.setY(i,rest.getY(i)+strength*.35*Math.sin(phase*.5))
    fabric.setZ(i,strength*(Math.sin(phase)+.22*Math.sin(2*phase+rest.getY(i))))
  }
  fabric.needsUpdate=true
  banner.computeVertexNormals()
}

// Each shell uses the same five ridges. Draw the beach in two batches.
const beach=named(worlds.scene,'Island')
beach.updateMatrixWorld(true)
for(const name of ['Coral','Ivory']) {
  const ridges:ArtMesh[]=[]
  beach.traverse(part=>{ if(isArtMesh(part) && part.material.name===name) ridges.push(part) })
  if(!ridges.length) throw new Error("Brak muszli "+name)
  const batch=new T.InstancedMesh(ridges[0].geometry,ridges[0].material,ridges.length)
  ridges.forEach((part,i)=>batch.setMatrixAt(i,part.matrixWorld))
  batch.receiveShadow=true
  beach.add(batch)
}
for(const part of [...beach.children]) if(part.name.startsWith('Shell')) part.removeFromParent()

export function prop(parent:T.Object3D,name:string,x=0,y=0,z=0) {
  const model=named(worlds.scene,name).clone()
  model.position.set(x,y,z)
  parent.add(model)
  return model
}

export function spiritMaterial(color:number) {
  const material=new T.MeshStandardMaterial({color,transparent:true,roughness:.46})
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float height;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nheight = position.y;'
    )
    shader.fragmentShader='varying float height;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = 1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);
      float mist = smoothstep(-.51,-.14,height);
      outgoingLight = mix(outgoingLight,diffuseColor.rgb,.38);
      outgoingLight += vec3(.38,.47,.54) * edge * edge;
      diffuseColor.a = mix(.29,.98,mist);
      #include <opaque_fragment>
    `)
  }
  return material
}

export function stoneCover(part:T.Object3D) {
  if(!isArtMesh(part)) return
  part.material.map=stone
}
export function liquid(part:ArtMesh,tiles:number,kind:'sea'|'acid'|'magma'='sea') {
  const map=({sea:surf,magma,acid})[kind].clone()
  map.repeat.set(tiles,tiles)
  part.material.map=map
  part.material.roughness=.29
  if(kind==='magma') {
    part.material.color.set(0xffffff)
    part.material.emissive.set(0xff8a30)
    part.material.emissiveMap=map
    part.material.emissiveIntensity=.58
  }
  return map
}

export const hero=named(cast.scene,'Explorer')
const shade=named(hero,'Shade')

// A faint cool rim keeps black fabric readable against the dark levels.
function rimLight(shader:Shader) {
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float edgeLight = pow(1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
    outgoingLight += vec3(.026,.023,.039) * edgeLight;
    #include <opaque_fragment>
  `)
}
// Measure the light on the mask itself so it follows the eyes at every camera angle.
const eyePulse={value:1}
function eyeLight(shader:Shader) {
  shader.uniforms.eyePulse=eyePulse
  shader.vertexShader='varying vec2 maskPoint;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\nmaskPoint = position.xz;'
  )
  shader.fragmentShader='varying vec2 maskPoint; uniform float eyePulse;\n'+
    shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 distanceToEye = vec2(abs(maskPoint.x) - .147, maskPoint.y + .03) * vec2(9., 13.);
      float halo = exp(-dot(distanceToEye, distanceToEye));
      outgoingLight = vec3(.0002,.0002,.0006) + eyePulse * halo * vec3(.001,.036,.14);
      #include <opaque_fragment>
    `)
}
const shadeMaterials=new Map<string,T.MeshStandardMaterial>()
shade.traverse(part=>{
  if(!isArtMesh(part)) return
  const m=part.material
  shadeMaterials.set(m.name,m)
  if(['Midnight','HoodEdge','MantleCloth'].includes(m.name)) m.onBeforeCompile=rimLight
  if(['Azure','Ice'].includes(m.name)) m.emissive.copy(m.color)
  if(m.name==='Void' && part.parent?.name==='NightHood') {
    part.material=m.clone()
    part.material.onBeforeCompile=eyeLight
  }
})

const eyeMaterial=shadeMaterials.get('Azure')
if(!eyeMaterial) throw new Error('Brak materiału oczu')
const azure=eyeMaterial
export function pulseEyes(time:number) {
  const pulse=Math.sin(time*2.7)
  eyePulse.value=.87+.13*pulse
  azure.emissiveIntensity=.9+.21*pulse
}

const outfits=[0,1,2].map(index=>{
  const palette=new Map<string,T.MeshStandardMaterial>()
  named(hero,'Traveler').traverse(part=>{
    if(!isArtMesh(part) || palette.has(part.material.name)) return
    const m=part.material.clone()
    if(index===1 && m.name==='Jacket') {
      m.map=null
      m.color.set(0xffb079)
    }
    if(index===1 && m.name==='Pack') m.color.set(0xec427b)
    if(index===2 && !['Skin','Blush','Eyes','Glint','Brow','Ear','Smile',
      'Scarlet','Crimson','Leather','Steel'].includes(m.name)) {
      m.color.set(['Sole','Zip','Trim','Piping'].includes(m.name)?0x38415b:0x101324)
    }
    palette.set(m.name,m)
  })
  return palette
})

export function dress(model:T.Object3D,index:number) {
  const traveler=named(model,'Traveler')
  traveler.visible=index!==3
  named(model,'Shade').visible=index===3
  if(index===3) return
  named(model,'Hair').visible=index===0
  for(const name of ['Blonde','Dress','Bodice','Puff-1','Puff1']) named(model,name).visible=index===1
  for(const name of ['Outerwear','Hem-1','Hem1','StrapL','StrapR']) named(model,name).visible=index!==1
  const pack=named(model,'Satchel')
  pack.scale.setScalar(index===1?.79:1)
  for(const name of ['Mohawk','CuffL','CuffR']) named(model,name).visible=index===2
  traveler.traverse(part=>{
    if(!isArtMesh(part)) return
    if(part.material.name==='Brow') {
      part.rotation.z=Math.sign(part.position.x)*(index===2?.37:-.12)
      part.scale.x=index===2?.068:.046
    }
    if(part.material.name==='Blush') part.visible=index!==2
    part.material=outfits[index].get(part.material.name) ?? part.material
  })
}

// Keep the collision and motion groups in the game. Batch repeated artwork inside them.
export function scatter(parent:T.Object3D,name:string,placements:Placement[]) {
  const source=named(grove.scene,name)
  source.updateMatrixWorld(true)
  source.traverse(part=>{
    if(!isArtMesh(part)) return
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

export function makeClearing() {
  const clearing=new T.Group()
  const ground=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({color:0x99db4c,map:grass}))
  ground.rotation.x=-Math.PI/2
  ground.position.y=-.32
  ground.receiveShadow=true
  clearing.add(ground)
  const trees:Placement[]=[],flowers:Placement[]=[]
  function plant(batch:Placement[],x:number,z:number,size:number,tint:number) {
    const transform=new T.Matrix4().makeRotationY(x+z)
    transform.scale(new T.Vector3(size,size,size))
    transform.setPosition(x,ground.position.y,z)
    batch.push({transform,tint:new T.Color(tint)})
  }
  for(const side of [-1,1]) {
    plant(trees,side*4.9,-1.35,1.3,0xffffff)
    plant(trees,side*3.1,-5.7,.87,0xeaffba)
    for(let i=0;i<16;i++) {
      plant(trees,side*(1.9+i%8*3),-10-6*Math.floor(i/8)+Math.sin(i),1.2+.45*Math.sin(i*4+side),0xafffff)
    }
    for(let i=0;i<36;i++) {
      plant(flowers,side*(.35+i%9*.85),-1.6-Math.floor(i/9)*1.5+.47*Math.sin(i),.66+.22*Math.cos(i),0xffffff)
    }
    for(const [x,z] of [[.16,.52],[1.8,.74],[2.12,.97],[3.86,.22],[4.12,-.14]]) {
      plant(flowers,side*x,z,.65,0xffe6a1)
    }
  }
  scatter(clearing,'Orchard',trees)
  scatter(clearing,'Daisy',flowers)
  return clearing
}

export function plantMeadow(meadow:T.Object3D,ground:ArtMesh) {
  ground.material.map=grass
  const trees:Placement[]=[],flowers:Placement[]=[]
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

const boardStyles={
  meadow:{map:oak,palette:[0xffedd5,0xffffff,0xffdabd,0xfff9e3]},
  lava:{map:stone,palette:[0x917bbe,0x8069b4,0xa58bcc,0x9284c6]},
  sea:{map:oak,palette:[0x70c7ce,0xabe4dd,0xffedc4,0xb0ebe8]},
  acid:{map:plate,palette:[0xc5c4db,0xdbe8ff,0xd7d3e2,0xe2e6ef]}
}
export function addBoards(platform:T.Object3D,a:number,b:number,width:number,height=0,count=12,style:keyof typeof boardStyles='meadow') {
  const {map,palette}=boardStyles[style]
  const length=(b-a)/count
  const placements=Array.from({length:count},(_,i)=>{
    const transform=new T.Matrix4().makeScale(width,1,length-.004)
    if(i%3===0) transform.multiply(new T.Matrix4().makeRotationY(Math.PI))
    transform.setPosition(0,height,-a-(i+.5)*length)
    return {transform,tint:new T.Color(palette[i%palette.length])}
  })
  scatter(platform,'Board',placements)
  if(style!=='meadow') for(const part of platform.children) {
    if(!isArtMesh(part) || part.material.name!=='Oak') continue
    part.material=part.material.clone()
    part.material.color.set(0xfffaff)
    part.material.map=map
  }
}
export function canopy(world:T.Object3D) {
  const trees=[]
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.63,1.1,1,10),
    new T.MeshStandardMaterial({color:0x9c502c,map:bark}),90)
  trunks.castShadow=trunks.receiveShadow=true
  world.add(trunks)
  for(let n=0;n<90;n++) {
    const x=(n%2?1:-1)*(7+Math.random()*25)
    const z=10-Math.random()*95
    const h=12+Math.random()*16
    const transform=new T.Matrix4().makeScale(1.95,2.4,1.95)
    transform.setPosition(x,h-42,z)
    const height=h-7.5
    trunks.setMatrixAt(n,new T.Matrix4().makeScale(1,height,1).setPosition(x,-34+height/2,z))
    trees.push({transform,tint:new T.Color(n%3?0x9fe5dd:0xfeffac)})
    if(n%4===0) prop(world,'Cumulus',x,-5-Math.random()*10,z).scale.set(4,1.4,2.4)
  }
  scatter(world,'Orchard',trees)
}
export function wood(part:T.Object3D) {
  if(!isArtMesh(part)) return
  part.material.map=oak
}
export function leafCover(part:T.Object3D) {
  if(!isArtMesh(part)) return
  part.material.map=leaves
}
