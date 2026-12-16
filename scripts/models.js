// Run with node scripts/models.js. Geometry is baked once, outside the game.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { writeFile } from 'node:fs/promises'

// The binary exporter uses the browser FileReader interface for its two blobs.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const materials = new Map()
function mesh(parent,geometry,name,color,x=0,y=0,z=0) {
  if(!materials.has(name)) {
    const material=new T.MeshStandardMaterial({color,roughness:.8})
    material.name=name
    materials.set(name,material)
  }
  const part=new T.Mesh(geometry,materials.get(name))
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
function group(parent,name,x=0,y=0,z=0) {
  const part=new T.Group()
  part.name=name
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
const round=new T.SphereGeometry(1,14,10)
function bead(parent,name,color,x,y,z,w,h,d) {
  const part=mesh(parent,round,name,color,x,y,z)
  part.scale.set(w,h,d)
  return part
}
function seam(parent,name,color,r,points) {
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(parent,new T.TubeGeometry(line,10,r,6),name,color)
}

// Sculpt a closed surface from elliptical cross sections. UV seams face the back.
function sculpt(parent,name,color,rows,segments=24,warp=()=>{}) {
  const geometry=new T.BufferGeometry()
  const vertices=[],uv=[],indices=[]
  rows.forEach(([y,w,d,cx=0,cz=0],row)=>{
    for(let i=0;i<=segments;i++) {
      const u=i/segments
      const angle=Math.PI*2*u
      const point=new T.Vector3(cx+w*Math.sin(angle),y,cz+d*Math.cos(angle))
      warp(point,angle,row)
      vertices.push(...point.toArray())
      uv.push(u,row/(rows.length-1))
      const a=vertices.length/3-1, b=a-segments-1
      if(row && i) indices.push(b-1,b,a,a,a-1,b-1)
    }
  })
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const normals=geometry.attributes.normal
  for(let i=0;i<normals.count;i+=segments+1) {
    const n=new T.Vector3().fromBufferAttribute(normals,i)
    n.add(new T.Vector3().fromBufferAttribute(normals,i+segments)).normalize()
    for(const j of [i,i+segments]) normals.setXYZ(j,n.x,n.y,n.z)
  }
  return mesh(parent,geometry,name,color)
}
async function bake(scene,file) {
  const data=await new GLTFExporter().parseAsync(scene,{binary:true,trs:true})
  await writeFile(new URL('../src/art/'+file+'.glb',import.meta.url),new Uint8Array(data))
}

const cast=new T.Scene()
const hero=group(cast,'Explorer')
const skin=0xffb079, brown=0x613023, ink=0x251a32, cloth=0xff4d24
const navy=0x203965, cream=0xfff3cf, gold=0xffb423
sculpt(hero,'Jacket',cloth,[
  [.35,0,0],[.37,.25,.18],[.43,.32,.22],[.55,.32,.225],[.78,.28,.21],
  [.88,.33,.2],[.97,.18,.16],[.98,0,0]
])
sculpt(hero,'Trim',gold,[[.42,.3,.22],[.46,.325,.23],[.5,.326,.23]])
seam(hero,'Zip',cream,.014,[[0,.46,-.23],[0,.66,-.226],[0,.92,-.19]])
bead(hero,'Hood',cloth,0,.92,.07,.37,.135,.32)
const head=group(hero,'Head')
sculpt(head,'Skin',skin,[
  [.97,0,0],[.99,.23,.21],[1.04,.35,.29],[1.13,.436,.36],[1.28,.47,.39],
  [1.46,.46,.39],[1.59,.4,.345],[1.69,.27,.25],[1.73,0,0]
],32)
const hair=group(head,'Hair')
sculpt(hair,'HairTint',brown,[
  [1.34,.414,.36],[1.37,.486,.415],[1.51,.503,.447],[1.69,.45,.405],
  [1.79,.335,.317],[1.84,.155,.16,-.04],[1.85,0,0,-.06]
],36,(p,a,k)=>{
  p.y-=(.21*Math.cos(a)+.045*Math.sin(6*a))*Math.max(0,1-k/3)
  p.z+=.011*Math.cos(a*9)
})
for(let i=-1;i<=1;i++) {
  bead(hair,'Fringe',0x773923,i*.224,1.64+.04*i,-.308+.066*i*i,.165,.208,.13).rotation.z=-.65
}
bead(hair,'Fringe',0x773923,-.095,1.82,.02,.2,.098,.093).rotation.z=-.56
const braids=group(head,'Braids')
const face=group(head,'Expression')
seam(face,'Smile',0x842f2a,.014,[[-.079,1.17,-.37],[0,1.144,-.377],[.079,1.17,-.37]])
bead(face,'Nose',0xff905c,0,1.236,-.386,.046,.032,.029)
for(const side of [-1,1]) {
  const s=side
  bead(head,'Skin',skin,s*.46,1.237,0,.084,.104,.082)
  bead(face,'Blush',0xfa7f64,s*.287,1.211,-.288,.067,.033,.016).rotation.y=-s*.69
  bead(head,'Eyes',ink,s*.183,1.316,-.365,.061,.092,.032)
  bead(face,'Glint',0xffffff,s*.183+.015,1.354,-.397,.019,.022,.009)
  bead(face,'Brow',brown,s*.18,1.465,-.367,.081,.021,.014).rotation.z=s*.11
  for(let i=0;i<3;i++) {
    bead(braids,'HairTint',brown,s*(.467+.05*i),1.37-.14*i,.15,.147-i*.017,.154,.13)
  }
  bead(braids,'Trim',gold,s*.58,1.005,.15,.113,.048,.118)
  bead(braids,'Fringe',brown,s*.6,.93,.15,.089,.092,.077)
  seam(hero,'Strap',navy,.044,[[s*.21,.48,-.17],[s*.23,.81,-.175],[s*.21,.935,.025],[s*.21,.68,.26]])
  const arm=group(hero,s<0?'ArmL':'ArmR',s*.29,.856,0)
  arm.rotation.z=s*.57
  sculpt(arm,'Jacket',cloth,[[-.366,0,0],[-.34,.115,.118],[-.18,.124,.135],[-.02,.134,.142],[.075,.086,.084],[.1,0,0]],16)
  bead(arm,'Trim',gold,0,-.326,0,.124,.06,.124)
  bead(arm,'Skin',skin,0,-.427,-.015,.12,.136,.115)
  bead(arm,'Skin',skin,-s*.047,-.407,-.105,.056,.069,.061)
  const leg=group(hero,s<0?'LegL':'LegR',s*.164,.425,0)
  sculpt(leg,'Denim',navy,[[-.31,0,0],[-.257,.118,.123],[-.14,.136,.139],[0,.144,.158],[.05,0,0]],16)
  sculpt(leg,'Shoe',0xc83127,[
    [-.4,0,0],[-.37,.15,.209,0,-.055],[-.31,.148,.212,0,-.06],
    [-.27,.14,.181,0,-.037],[-.216,.124,.13],[-.18,0,0]
  ],18)
  bead(leg,'Sole',cream,0,-.38,-.055,.16,.052,.223)
  for(const z of [-.178,-.136]) bead(leg,'Lace',cream,0,-.221+z*.33,z,.093,.017,.024)
}
// A bellows pocket, flap and embroidered star on the back of the pack.
sculpt(hero,'Pack',0x1254ad,[
  [.412,0,0],[.445,.226,.13],[.52,.279,.164],[.814,.28,.158],[.91,.222,.136],[.942,0,0]
]).position.z=.257
bead(hero,'Pocket',0x139fec,0,.608,.395,.227,.162,.065)
bead(hero,'Flap',0x25c8ff,0,.817,.375,.264,.098,.068)
const star=new T.Shape()
for(let i=0;i<10;i++) {
  const r=i%2?.052:.1
  star[i?'lineTo':'moveTo'](r*Math.sin(i*Math.PI/5),r*Math.cos(i*Math.PI/5))
}
star.closePath()
mesh(hero,new T.ExtrudeGeometry(star,{depth:.012,bevelSize:.006,bevelThickness:.004,bevelSegments:1}),'Trim',gold,0,.608,.46)
await bake(cast,'explorer')

const grove=new T.Scene()
const tree=group(grove,'Orchard')
sculpt(tree,'Bark',0xad592f,[
  [0,.62,.56],[.46,.356,.32],[1.3,.27,.25,-.16],[2.12,.197,.16,.03],[3.3,.071,.06,.24],[3.35,0,0,.24]
],12,(p,a,k)=>{
  const flute=Math.sin(a*4+.4)*.11/(k+1)
  p.x+=flute*Math.sin(a)
  p.z+=flute*Math.cos(a)
})
for(const s of [-1,1]) {
  sculpt(tree,'Bark',0xad592f,[
    [1.32,.16,.15,-.09],[1.78,.177,.14,s*.32],[2,.126,.136,s*.68],
    [2.77,.061,.092,s*1.04],[3,0,0,s*1.12]
  ],9)
}
for(const [x,y,z,r,color] of [
  [-.91,2.95,.09,1.12,0x55af39],[.99,3.37,-.07,1.16,0x78c72e],
  [0,3.19,.7,1.15,0x42ae57],[-.18,4.05,-.13,1.41,0x93d839]
]) {
  const crown=sculpt(tree,'Leaf'+color,color,[
    [-.86,0,0],[-.71,.66,.68],[-.36,.98,.92],[.14,1,.97],
    [.57,.843,.81],[.91,.54,.48],[1.08,0,0]
  ],14,(p,a,k)=>{
    const lobe=1+.088*Math.sin(5*a+k*.45+y)
    p.x*=lobe
    p.z*=lobe
    p.y+=.067*Math.cos(4*a+k)
  })
  crown.position.set(x,y,z)
  crown.scale.setScalar(r)
}

const flower=group(grove,'Daisy')
for(let i=0;i<6;i++) {
  const angle=i*Math.PI/3
  bead(flower,'Petal',0xfff8de,.128*Math.sin(angle),.21,.128*Math.cos(angle),.075,.055,.139).rotation.y=angle
}
bead(flower,'Pollen',0xffac00,0,.246,0,.106,.08,.106)
for(const s of [-1,1]) bead(flower,'Blade',0x379640,s*.125,.079,0,.245,.058,.107).rotation.z=s*.48

// A chamfered board with grain running across the path.
const deck=group(grove,'Board')
const board=sculpt(deck,'Oak',0xffbc68,[
  [-.44,0,0],[-.44,.472,.45],[-.398,.5,.5],[-.048,.5,.5],[0,.483,.44],[0,0,0]
],24,(p,a)=>{
  const square=v=>Math.sign(v)*Math.pow(Math.abs(v),.19)
  p.x=Math.abs(p.x)<1e-8?0:Math.abs(p.x/Math.sin(a))*square(Math.sin(a))
  p.z=Math.abs(p.z)<1e-8?0:Math.abs(p.z/Math.cos(a))*square(Math.cos(a))
})
const {position,uv}=board.geometry.attributes
for(let i=0;i<uv.count;i++) {
  uv.setXY(i,position.getX(i)+.5,position.getZ(i)+.5+position.getY(i))
}
for(const side of [-1,1]) {
  bead(deck,'Stud',0x754130,side*.429,.001,0,.021,.014,.08)
  bead(deck,'Brass',0xffdb72,side*.429,.012,0,.014,.012,.057)
}
await bake(grove,'meadow')
