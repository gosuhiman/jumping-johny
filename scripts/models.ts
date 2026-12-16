// Run with node --experimental-strip-types scripts/models.ts. Geometry is baked once, outside the game.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { writeFile } from 'node:fs/promises'

// The binary exporter uses the browser FileReader interface for its two blobs.
Object.defineProperty(globalThis,'FileReader',{configurable:true,value:class {
  result?:ArrayBuffer
  onloadend?:()=>void
  async readAsArrayBuffer(blob:Blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}})

const materials = new Map<string,T.MeshStandardMaterial>()
function mesh(parent:T.Object3D,geometry:T.BufferGeometry,name:string,color:number,x=0,y=0,z=0) {
  if(!materials.has(name)) {
    const material=new T.MeshStandardMaterial({color,roughness:.8})
    material.name=name
    materials.set(name,material)
  }
  const part=new T.Mesh(geometry,materials.get(name)!)
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
function group(parent:T.Object3D,name:string,x=0,y=0,z=0) {
  const part=new T.Group()
  part.name=name
  part.position.set(x,y,z)
  parent.add(part)
  return part
}
const round=new T.SphereGeometry(1,14,10)
const polished=new T.SphereGeometry(1,26,18)
let character=false
function bead(parent:T.Object3D,name:string,color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
  const part=mesh(parent,character?polished:round,name,color,x,y,z)
  part.scale.set(w,h,d)
  return part
}
function seam(parent:T.Object3D,name:string,color:number,r:number,points:number[][]) {
  const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(parent,new T.TubeGeometry(line,character?24:10,r,character?10:6),name,color)
}

// Sculpt a closed surface from elliptical cross sections. UV seams face the back.
function sculpt(parent:T.Object3D,name:string,color:number,rows:number[][],segments=24,warp:(point:T.Vector3,angle:number,row:number)=>void=()=>{}) {
  const geometry=new T.BufferGeometry()
  const vertices=[],uv=[],indices=[]
  const steps=character?3:1
  if(character) segments*=2
  // Smooth the silhouette between authored rings, keeping each control point.
  const columns=Array.from({length:segments+1},(_,i)=>{
    const angle=Math.PI*2*i/segments
    const points=rows.map(([y,w,d,cx=0,cz=0],row)=>{
      const p=new T.Vector3(cx+w*Math.sin(angle),y,cz+d*Math.cos(angle))
      warp(p,angle,row)
      return p
    })
    return character?new T.CatmullRomCurve3(points).getPoints((rows.length-1)*steps):points
  })
  for(let row=0;row<columns[0].length;row++) {
    for(let i=0;i<=segments;i++) {
      vertices.push(...columns[i][row].toArray())
      uv.push(i/segments,row/(columns[0].length-1))
      const a=vertices.length/3-1, b=a-segments-1
      if(row && i) indices.push(b-1,b,a,a,a-1,b-1)
    }
  }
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
async function bake(scene:T.Scene,file:string) {
  const data=await new GLTFExporter().parseAsync(scene,{binary:true,trs:true})
  if(!(data instanceof ArrayBuffer)) throw new Error('Niepoprawny plik GLB')
  await writeFile(new URL('../src/art/'+file+'.glb',import.meta.url),new Uint8Array(data))
  materials.clear()
}

character=true
const cast=new T.Scene()
const explorer=group(cast,'Explorer')
const hero=group(explorer,'Traveler')
const skin=0xffb079, brown=0x613023, ink=0x251a32, cloth=0xff4d24
const navy=0x203965, cream=0xfff3cf, gold=0xffb423
const jacket=group(hero,'Outerwear')
sculpt(jacket,'Jacket',cloth,[
  [.35,0,0],[.37,.25,.18],[.43,.32,.22],[.55,.32,.225],[.78,.28,.21],
  [.88,.33,.2],[.97,.18,.16],[.98,0,0]
])
sculpt(jacket,'Trim',gold,[[.42,.3,.22],[.46,.325,.23],[.5,.326,.23]])
seam(jacket,'Zip',cream,.014,[[0,.46,-.23],[0,.66,-.226],[0,.92,-.19]])
bead(jacket,'Hood',cloth,0,.92,.07,.37,.135,.32)
const bodice=group(hero,'Bodice')
sculpt(bodice,'Skirt',0xec427b,[
  [.44,0,0],[.5,.315,.211],[.64,.302,.216],[.83,.316,.207],
  [.91,.29,.187],[.995,.181,.137],[1.015,0,0]
])
for(const side of [-1,1]) {
  bead(bodice,'Lace',cream,side*.116,.901,-.162,.121,.07,.053).rotation.z=side*.38
}
for(const y of [.686,.77,.852]) bead(bodice,'Trim',gold,0,y,-.217,.025,.025,.015)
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
const blonde=group(head,'Blonde')
const flax=0xffce56
sculpt(blonde,'HoneyHair',flax,[
  [1.21,.34,.29,0,.035],[1.31,.482,.408,0,.019],[1.47,.509,.436],
  [1.67,.445,.405],[1.8,.29,.298],[1.855,0,0]
],36,(p,a,k)=>{
  p.y+=Math.max(0,-Math.cos(a))*.3*Math.max(0,1-k/2)
})
bead(blonde,'HoneyHair',flax,.133,1.628,-.316,.337,.139,.142).rotation.z=-.42
bead(blonde,'SunHair',0xffdf7c,.16,1.57,-.36,.274,.068,.084).rotation.z=-.39
bead(blonde,'HoneyHair',flax,-.32,1.55,-.25,.134,.227,.098).rotation.z=-.55
const braids=group(blonde,'Braids',0,1.6,.1)
const mohawk=group(head,'Mohawk',0,1.34,0)
const locks=[.23,.33,.41,.388,.34,.29,.23,.17]
for(const [i,length] of locks.entries()) {
  const lock=group(mohawk,'Lock'+i)
  lock.rotation.x=-.89+i*.342
  const bright=i%2===0
  sculpt(lock,bright?'Scarlet':'Crimson',bright?0xff3220:0xc6102c,[
    [.31,0,0],[.354,.096,.105],[.403,.112,.102],
    [.39+length*.46,.088,.079,0,.018],
    [.39+length*.8,.041,.039,0,.066],[.39+length,0,0,0,.092]
  ],12)
}
const stud=new T.ConeGeometry(.047,.128,10)
const face=group(head,'Expression')
seam(face,'Smile',0x842f2a,.012,[[-.064,1.207,-.378],[-.037,1.184,-.38],[.012,1.179,-.38],[.068,1.211,-.379]])
for(const side of [-1,1]) {
  const s=side
  bead(head,'Skin',skin,s*.46,1.237,0,.084,.104,.082)
  bead(head,'Ear',0xf98057,s*.485,1.237,-.047,.042,.063,.039)
  const eye=group(head,s<0?'EyeL':'EyeR',s*.191,1.302,-.353)
  eye.rotation.y=-s*.35
  bead(eye,'Eyes',ink,0,0,0,.043,.059,.016)
  bead(eye,'Glint',0xffffff,.009,.021,-.015,.009,.01,.004)
  bead(face,'Blush',0xff8c78,s*.262,1.232,-.314,.064,.029,.012).rotation.y=-s*.51
  bead(face,'Brow',brown,s*.187,1.407,-.36,.046,.012,.009)
  const tail=group(braids,'Tail'+s,s*.45,0,0)
  sculpt(tail,'HoneyHair',flax,[
    [-.56,0,0,s*.31,.1],[-.47,.095,.092,s*.224,.087],
    [-.28,.144,.139,s*.18,.069],[-.058,.16,.155,s*.159,.043],
    [.096,.11,.114,s*.113,.02],[.13,0,0,s*.06]
  ],18)
  bead(tail,'Ribbon',0xeb4972,0,.023,0,.085,.131,.153).rotation.z=-s*.39
  for(const n of [-1,1]) {
    bead(tail,'Ribbon',0xeb4972,.062*n,.062,-.14,.074,.054,.032).rotation.z=.51*n
  }
  bead(tail,'SunHair',0xffdf7c,0,.044,-.177,.039,.039,.026)
  const strap=group(hero,s<0?'StrapL':'StrapR')
  seam(strap,'Strap',navy,.044,[[s*.21,.48,-.17],[s*.23,.81,-.175],[s*.21,.935,.025],[s*.21,.68,.26]])
  bead(strap,'Trim',gold,s*.226,.695,-.24,.058,.043,.018)
  bead(strap,'Strap',navy,s*.226,.695,-.257,.032,.016,.008)
  seam(jacket,'Cord',cream,.012,[[s*.105,.925,-.219],[s*.086,.837,-.209],[s*.102,.758,-.229]])
  bead(strap,'Trim',gold,s*.102,.754,-.23,.019,.032,.019)
  const arm=joint(hero,s<0?'ArmL':'ArmR',s*.29,.856,0)
  arm.rotation.z=s*.57
  sculpt(arm,'Jacket',cloth,[[-.366,0,0],[-.34,.115,.118],[-.18,.124,.135],[-.02,.134,.142],[.075,.086,.084],[.1,0,0]],16)
  const hem=group(arm,'Hem'+s)
  bead(hem,'Trim',gold,0,-.326,0,.124,.06,.124)
  bead(hem,'Piping',cream,0,-.269,0,.124,.023,.127)
  const puff=group(arm,'Puff'+s)
  bead(puff,'Skirt',0xec427b,0,-.045,0,.169,.158,.165)
  bead(puff,'Lace',cream,0,-.152,0,.149,.034,.15)
  const cuff=group(arm,s<0?'CuffL':'CuffR',0,-.313,0)
  sculpt(cuff,'Leather',0x261d28,[
    [-.073,.115,.115],[-.061,.146,.146],[.061,.146,.146],[.073,.115,.115]
  ],16)
  for(let i=0;i<8;i++) {
    const socket=group(cuff,'Rivet'+(s<0?'L':'R')+i)
    socket.rotation.y=i*Math.PI/4
    const spike=mesh(socket,stud,'Steel',0xe4ecff,0,0,.201)
    spike.rotation.x=Math.PI/2
    spike.material.metalness=.32
    spike.material.roughness=.28
  }
  bead(arm,'Skin',skin,0,-.427,-.015,.12,.136,.115)
  bead(arm,'Skin',skin,-s*.047,-.407,-.105,.056,.069,.061)
  const leg=joint(hero,s<0?'LegL':'LegR',s*.164,.425,0)
  sculpt(leg,'Denim',navy,[[-.31,0,0],[-.257,.118,.123],[-.14,.136,.139],[0,.144,.158],[.05,0,0]],16)
  sculpt(leg,'Shoe',0xc83127,[
    [-.4,0,0],[-.37,.15,.209,0,-.055],[-.31,.148,.212,0,-.06],
    [-.27,.14,.181,0,-.037],[-.216,.124,.13],[-.18,0,0]
  ],18)
  bead(leg,'Sole',cream,0,-.38,-.055,.16,.052,.223)
  bead(leg,'Heel',navy,0,-.291,.123,.114,.066,.049)
  seam(leg,'Piping',cream,.012,[[s*.117,-.31,-.17],[s*.15,-.301,-.071],[s*.123,-.27,.048]])
  for(const z of [-.178,-.136]) bead(leg,'Lace',cream,0,-.221+z*.33,z,.093,.017,.024)
}
const dress=group(hero,'Dress',0,.54,0)
function pleat(p:T.Vector3,a:number) {
  const fold=Math.cos(12*a)*Math.max(0,-p.y)
  p.z*=1+.17*fold
  p.x*=1+.17*fold
  p.y+=.036*fold
}
sculpt(dress,'Skirt',0xec427b,[
  [-.282,0,0],[-.278,.446,.379],[-.235,.447,.379],[-.13,.391,.321],
  [-.034,.339,.246],[.057,.325,.23]
],36,pleat)
sculpt(dress,'Lace',cream,[[-.259,.455,.389],[-.23,.453,.385]],36,pleat)
sculpt(dress,'DressBelt',0xa62458,[[-.004,.34,.25],[.062,.332,.243]])
for(const side of [-1,1]) {
  bead(dress,'Ribbon',0xeb4972,side*.084,.024,-.256,.089,.059,.03).rotation.z=side*.25
}
bead(dress,'Trim',gold,0,.03,-.284,.041,.041,.021)
const packParts=hero.children.length
// A bellows pocket, flap and embroidered star on the back of the pack.
sculpt(hero,'Pack',0x1254ad,[
  [.412,0,0],[.445,.226,.13],[.52,.279,.164],[.814,.28,.158],[.91,.222,.136],[.942,0,0]
]).position.z=.257
bead(hero,'Pocket',0x139fec,0,.608,.395,.227,.162,.065)
bead(hero,'Flap',0x25c8ff,0,.817,.375,.264,.098,.068)
seam(hero,'Piping',cream,.011,[[-.227,.797,.405],[0,.755,.43],[.227,.797,.405]])
for(const side of [-1,1]) {
  bead(hero,'Strap',navy,side*.174,.738,.423,.034,.069,.015)
  bead(hero,'Trim',gold,side*.174,.723,.44,.02,.02,.009)
  bead(hero,'Pocket',0x139fec,side*.245,.561,.273,.072,.113,.087)
}
const star=new T.Shape()
for(let i=0;i<10;i++) {
  const r=i%2?.052:.1
  star[i?'lineTo':'moveTo'](r*Math.sin(i*Math.PI/5),r*Math.cos(i*Math.PI/5))
}
star.closePath()
mesh(hero,new T.ExtrudeGeometry(star,{depth:.012,bevelSize:.006,bevelThickness:.004,bevelSegments:1}),'Trim',gold,0,.608,.46)
const pack=group(hero,'Satchel',0,.86,.21)
for(const part of hero.children.slice(packParts,-1)) pack.attach(part)
// Cień has its own hood, mantle and limbs. The joints match the explorer rig.
const shade=group(explorer,'Shade')
const night=0x0b0a10, fold=0x1c1923, piping=0x302a34
const hood=group(shade,'NightHood',0,1.34,0)
sculpt(hood,'Midnight',night,[
  [-.417,0,0],[-.398,.412,.331],[-.29,.53,.411],[-.065,.51,.418],
  [.161,.473,.399],[.324,.379,.343,.012,.02],[.461,.244,.261,.043,.089],
  [.539,.153,.154,.082,.186],[.537,.113,.101,.133,.323],[.454,.074,.068,.164,.452],
  [.329,.038,.038,.176,.51],[.271,0,0,.158,.541]
],40,(p,a,k)=>{
  const ripple=1+.066*Math.cos(9*a+.23*k)*Math.max(0,1-k/7)
  p.z*=ripple
  p.x*=ripple
  if(p.z<0) p.z*=.61
  // Turn the sections with the falling tip so the cloth doesn't fold inside out.
  if(k>=6) {
    const bend=[.36,1.08,1.83,2.38,2.85,3][k-6]
    const depth=p.z-[.089,.186,.323,.452,.51,.541][k-6]
    p.y-=depth*Math.sin(bend)
    p.z+=depth*(Math.cos(bend)-1)
  }
})
// The arched hood falls over the shoulders and shades the upper face.
function mask(name:string,color:number,rows:number[][]) {
  const part=sculpt(hood,name,color,rows,40,(p,a)=>{
    const edge=Math.min(1,Math.hypot(p.x,p.z)/.25)
    const upper=Math.max(0,Math.cos(a))*edge
    const lower=Math.max(0,-Math.cos(a))*edge
    p.x*=1-.38*upper+.18*lower
    p.y+=.109*upper-.139*lower+.017*Math.sin(5*a)*edge
    p.z+=.072*upper**8-.087*lower
  })
  part.rotation.x=-Math.PI/2
  part.position.y=-.027
}
mask('HoodEdge',fold,[
  [.001,.433,.273],[.163,.495,.364],[.304,.473,.349],
  [.388,.443,.329],[.456,.402,.319],[.484,.378,.3]
])
mask('Lining',night,[[.484,.378,.3],[.489,.354,.287],[.471,.342,.274]])
mask('Void',0x010107,[[.471,.342,.274],[.453,.332,.26],[.46,.241,.179],[.47,0,0]])
for(const s of [-1,1]) {
  const eye=group(hood,s<0?'GlowL':'GlowR',s*.147,-.046,-.49)
  eye.rotation.z=s*.32
  sculpt(eye,'Azure',0x0072fa,[
    [-.058,0,0],[-.047,.062,.015],[-.013,.09,.019],[.019,.098,.014],[.027,0,0]
  ],20)
  bead(eye,'Ice',0x77dfff,0,-.013,-.016,.046,.023,.008)
}
sculpt(shade,'Midnight',night,[
  [.331,0,0],[.356,.316,.242],[.412,.327,.248],[.562,.242,.199],
  [.779,.277,.203],[.877,.319,.189],[.944,.112,.118],[.953,0,0]
])
sculpt(shade,'Sash',fold,[[.492,.28,.218],[.54,.27,.216],[.597,.259,.211]],24,(p,a)=>{p.y+=.038*Math.sin(a)})
for(const s of [-1,1]) {
  const arm=joint(shade,s<0?'ShadeArmL':'ShadeArmR',s*.29,.856,0)
  arm.rotation.z=s*.48
  sculpt(arm,'Midnight',night,[
    [-.366,0,0],[-.33,.104,.113],[-.221,.131,.131],[-.123,.125,.129],
    [-.058,.151,.146],[.058,.113,.126],[.093,0,0]
  ],16)
  bead(arm,'HoodEdge',fold,0,-.425,-.018,.113,.133,.119)
  bead(arm,'HoodEdge',fold,-s*.058,-.409,-.11,.044,.063,.052)
  sculpt(arm,'Seam',piping,[[-.356,.133,.128],[-.311,.14,.132],[-.235,.133,.131]],16)
  const leg=joint(shade,s<0?'ShadeLegL':'ShadeLegR',s*.164,.425,0)
  sculpt(leg,'Midnight',night,[
    [-.31,0,0],[-.28,.116,.13],[-.135,.129,.143],[.006,.144,.146],[.07,0,0]
  ],16)
  sculpt(leg,'HoodEdge',fold,[
    [-.407,0,0],[-.373,.143,.192,0,-.055],[-.312,.149,.21,0,-.068],
    [-.239,.119,.162,0,-.023],[-.16,.135,.141],[-.147,0,0]
  ],20)
  bead(leg,'Void',0x01010b,0,-.385,-.061,.153,.045,.228)
}
const cape=joint(shade,'Mantle',0,.896,.131)
sculpt(cape,'MantleCloth',0x18151f,[
  [-.676,.511,.086,0,.298],[-.54,.451,.09,0,.274],[-.315,.361,.094,0,.183],
  [-.147,.337,.11,0,.12],[.024,.28,.121,0,.059],[.056,0,0,0,.014]
],32,(p,a,k)=>{
  const weight=Math.max(0,1-k/4)
  p.z+=(.25+weight)*.066*Math.cos(9*a+.18*k)
  p.y+=weight**2*(.107*Math.sin(7*a+.3)+.056*Math.cos(11*a))
}).material.side=T.DoubleSide
for(let i=0;i<3;i++) {
  const scarf=bead(shade,i===1?'Seam':'HoodEdge',i===1?piping:fold,0,.887+.054*i,.012,.399,.093,.316)
  scarf.rotation.z=i===1?.121:-.102
}
function joint(parent:T.Object3D,name:string,x:number,y:number,z:number) {
  const bone=new T.Bone()
  bone.name=name
  bone.position.set(x,y,z)
  parent.add(bone)
  return bone
}

// Keep rigid accessories on the joints. Blend cloth across each bend in bind space.
function rig(body:T.Group,prefix:string) {
  const pieces=[...body.children]
  const hips=joint(body,prefix+'Hips',0,.425,0)
  const spine=joint(hips,prefix+'Spine',0,.05,0)
  const neck=joint(spine,prefix+'Neck',0,.48,0)
  for(const part of pieces) {
    if(part===head || part===hood) neck.attach(part)
    else if(part.name.startsWith(prefix+'Leg') || part===dress) hips.attach(part)
    else spine.attach(part)
  }
  const skins:{skin:T.SkinnedMesh,indices:T.Bone[]}[]=[]
  function bend(part:T.Object3D,bones:T.Bone[],centers:number[],blend:number) {
    if(!(part instanceof T.Mesh)) throw new Error('Brak siatki '+part.name)
    const geometry=part.geometry
    const indices=[], weights=[]
    const pos=geometry.attributes.position
    for(let i=0;i<pos.count;i++) {
      const d=-pos.getY(i)
      const index=centers.length===2 && d>centers[0]+blend?1:0
      const t=T.MathUtils.smoothstep(d,centers[index]-blend,centers[index]+blend)
      indices.push(bones[index],bones[index+1])
      weights.push(1-t,t,0,0)
    }
    part.updateWorldMatrix(true,false)
    geometry.applyMatrix4(part.matrixWorld)
    geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    const skin=new T.SkinnedMesh(geometry,part.material)
    part.removeFromParent()
    body.add(skin)
    skins.push({skin,indices})
  }
  for(const side of ['L','R']) {
    const arm=body.getObjectByName(prefix+'Arm'+side)
    if(!(arm instanceof T.Bone)) throw new Error('Brak kości arm '+side)
    const [sleeve,...accessories]=arm.children
    const elbow=joint(arm,prefix+'Elbow'+side,0,-.195,0)
    const wrist=joint(elbow,prefix+'Wrist'+side,0,-.16,0)
    for(const part of accessories) {
      if(part.name.startsWith('Puff')) continue
      if(part.position.y<-.38) wrist.attach(part)
      else elbow.attach(part)
    }
    bend(sleeve,[arm,elbow],[.195],.102)
    const leg=body.getObjectByName(prefix+'Leg'+side)
    if(!(leg instanceof T.Bone)) throw new Error('Brak kości leg '+side)
    const [pants,...shoes]=leg.children
    const knee=joint(leg,prefix+'Knee'+side,0,-.155,0)
    const ankle=joint(knee,prefix+'Ankle'+side,0,-.14,0)
    for(const part of shoes) ankle.attach(part)
    bend(pants,[leg,knee],[.155],.084)
  }
  if(body===shade) {
    const cloth=cape.children[0]
    const mid=joint(cape,'CapeMid',0,-.24,.146)
    const hem=joint(mid,'CapeHem',0,-.214,.092)
    bend(cloth,[cape,mid,hem],[.24,.454],.101)
  }
  const bones:T.Bone[]=[]
  hips.traverse(part=>{ if(part instanceof T.Bone) bones.push(part) })
  cast.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(bones)
  for(const {skin,indices} of skins) {
    const ids=[]
    for(let i=0;i<indices.length;i+=2) ids.push(bones.indexOf(indices[i]),bones.indexOf(indices[i+1]),0,0)
    skin.geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
    skin.bind(skeleton)
  }
}
rig(hero,'')
rig(shade,'Shade')
await bake(cast,'explorer')

character=false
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
  const square=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.19)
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


const worlds=new T.Scene()
const asset=(name:string)=>group(worlds,name)
function rim(parent:T.Object3D,name:string,color:number,r:number,t:number,y:number) {
  const part=mesh(parent,new T.TorusGeometry(r,t,6,32),name,color,0,y,0)
  part.rotation.x=Math.PI/2
  return part
}
function badge(parent:T.Object3D,x:number,y:number,z:number,scale:number) {
  const part=mesh(parent,new T.ExtrudeGeometry(star,{depth:.012,bevelSize:.006,bevelThickness:.004,bevelSegments:1}),'Trim',gold,x,y,z)
  part.scale.setScalar(scale)
}
character=true
const ghost=asset('Wisp')
sculpt(ghost,'Spirit',0xffffff,[
  [-.33,0,0],[-.405,.376,.326],[-.362,.464,.395],[-.035,.492,.416],
  [.202,.436,.389],[.354,.326,.258],[.45,.16,.149,.046],[.54,.085,.077,.14,-.024],
  [.63,.038,.03,.173,-.053],[.686,0,0,.142,-.071]
],32,(p,a,k)=>{
  if(k<3) p.y+=.078*Math.cos(6*a)
})
const imp=asset('Imp')
sculpt(imp,'Plum',0x9438da,[
  [-.406,0,0],[-.32,.38,.31],[-.125,.49,.419],[.147,.478,.421],
  [.385,.329,.285],[.448,.095,.11],[.45,0,0]
])
for(const s of [-1,1]) {
  const wing=group(ghost,s<0?'WingL':'WingR',s*.399,-.077,0)
  bead(wing,'Spirit',0xffffff,s*.123,.065,0,.191,.104,.116).rotation.z=s*.64
  bead(wing,'CloudWhite',0xfffbff,s*.128,-.012,0,.139,.062,.105).rotation.z=s*.31
  bead(ghost,'Eyes',ink,s*.164,.044,.39,.066,.094,.035)
  bead(ghost,'Glint',0xffffff,s*.164+.019,.077,.42,.019,.022,.01)
  bead(ghost,'Blush',0xfa7f64,s*.275,-.059,.341,.071,.032,.021).rotation.y=s*.51
  bead(ghost,'Glint',0xffffff,s*.164-.016,.016,.424,.011,.011,.009)
  bead(ghost,'Brow',brown,s*.179,.181,.35,.055,.014,.017).rotation.z=-s*.14
  for(let i=0;i<3;i++) {
    bead(ghost,'Glint',0xffffff,s*(.259+i*.026),-.057+i%2*.012,.37-i*.015,.009,.009,.009)
  }
  sculpt(imp,'Horn',0xff9beb,[
    [.25,.148,.148,s*.265],[.398,.135,.13,s*.34],[.512,.098,.101,s*.439],
    [.636,.062,.066,s*.456,-.019],[.728,0,0,s*.404,-.051]
  ],16)
  for(let i=0;i<2;i++) {
    const y=.396+i*.082
    const x=.34+i*.073
    const r=.143-i*.026
    sculpt(imp,'Trim',gold,[
      [y-.018,r-.004,r-.008,s*(x-.014)],[y,r+.006,r,s*x],
      [y+.018,r-.012,r-.014,s*(x+.014)]
    ],16)
  }
  bead(imp,'Boot',0x4b186c,s*.462,.065,-.043,.171,.09,.081).rotation.z=s*.46
  bead(imp,'Horn',0xff9beb,s*.506,.084,.013,.087,.042,.024).rotation.z=s*.46
  bead(imp,'Plum',0x9438da,s*.421,-.15,.084,.133,.16,.147).rotation.z=s*.31
  for(let j=0;j<3;j++) bead(imp,'Sole',cream,s*(.37+j*.054),-.226,.201,.022,.038,.023)
  bead(imp,'Sclera',0xffec94,s*.175,.052,.377,.141,.148,.069)
  bead(imp,'Eyes',ink,s*.16,.05,.444,.057,.091,.022)
  bead(imp,'Glint',0xffffff,s*.16+.016,.081,.467,.02,.026,.008)
  bead(imp,'Boot',0x4b186c,s*.235,-.343,.12,.183,.126,.22)
  bead(imp,'Boot',0x4b186c,s*.202,.203,.415,.148,.03,.046).rotation.z=s*.373
  bead(imp,'Sole',cream,s*.105,-.18,.414,.028,.056,.025)
}
seam(imp,'Boot',0x4b186c,.042,[[0,-.224,-.316],[.184,-.213,-.52],[.441,-.07,-.555],[.528,.147,-.574]])
bead(imp,'Horn',0xff9beb,.528,.147,-.574,.078,.115,.076)
for(let i=-1;i<=1;i++) {
  bead(imp,'Horn',0xff9beb,i*.109,.33-Math.abs(i)*.047,.232+Math.abs(i)*.044,.034,.045,.02)
}
seam(ghost,'Smile',0x842f2a,.014,[[-.072,-.074,.413],[0,-.116,.423],[.072,-.074,.413]])
seam(imp,'Eyes',ink,.017,[[-.183,-.143,.387],[0,-.163,.42],[.183,-.143,.387]])

character=false
const pillar=asset('Basalt')
sculpt(pillar,'Rock',0x593a55,[
  [0,1.34,1.34],[.191,1.15,1.15],[.47,1.22,1.22],[.51,1.09,1.09],
  [.86,1,1],[.98,1,1],[1,.846,.846],[1,0,0]
],10,(p,a,k)=>{
  const shift=.085*Math.sin(3*a+1.3*k)
  p.x*=1+shift
  p.z*=1+shift
  if(k>0 && k<5) p.y+=Math.sin(a*4+.2*k)*.043
})
sculpt(pillar,'Hot',0xff5d19,[[.44,1.215,1.215],[.468,1.23,1.23]],10,(p,a)=>{
  const shift=.085*Math.sin(3*a+2.6)
  p.x*=1+shift
  p.z*=1+shift
  p.y+=Math.sin(a*4+.4)*.043
})
function planarTop(part:T.Mesh,radius:number) {
  const {position,uv}=part.geometry.attributes
  for(let i=0;i<position.count;i++) {
    uv.setXY(i,.5+position.getX(i)/(2*radius),.5+position.getZ(i)/(2*radius))
  }
}
const rock=asset('SteppingStone')
planarTop(sculpt(rock,'Pumice',0xd1a5a4,[[-.31,.86,.86],[-.211,1,1],[-.059,1,1],[0,.93,.93],[0,0,0]],18),1)
rim(rock,'BasaltTrim',0x744457,.763,.023,.002)
for(let i=0;i<8;i++) {
  const a=i*Math.PI/4
  bead(rock,'Hot',0xff5d19,.846*Math.cos(a),0,.846*Math.sin(a),.046,.012,.046)
}
const cloud=asset('Cloud')
sculpt(cloud,'CloudWhite',0xfffbff,[
  [-1,0,0],[-.93,.77,.77],[-.54,1,1],[-.26,1,1],[-.043,.958,.958],[0,.858,.858],[0,0,0]
],36,(p,a,k)=>{
  const scallop=1+.088*Math.cos(9*a)
  const factor=scallop/Math.pow(Math.cos(a)**6+Math.sin(a)**6,1/6)
  p.x*=factor
  p.z*=factor
  if(k===1) p.y+=.095*Math.cos(9*a)
})
sculpt(cloud,'CloudBlue',0x99dbff,[
  [-1.12,0,0],[-1.02,.852,.852],[-.714,1.028,1.028],[-.435,.999,.999]
],36,(p,a)=>{
  const f=(1+.087*Math.cos(a*9))/Math.pow(Math.cos(a)**6+Math.sin(a)**6,1/6)
  p.x*=f
  p.z*=f
  p.y+=.094*Math.cos(9*a)
})
const puff=asset('Cumulus')
for(const side of [-1,1]) {
  bead(puff,'CloudWhite',0xfffbff,.617*side,.06,.142,.54,.69,.78)
}
sculpt(puff,'CloudWhite',0xfffbff,[
  [-.66,0,0],[-.61,.71,.67],[-.3,1,.97],[.12,.969,.916],
  [.44,.73,.752],[.85,.562,.568],[1.17,.392,.391],[1.27,0,0]
],32,(p,a,k)=>{
  const f=1+.102*Math.cos(a*6)
  p.x*=f
  p.z*=f
  if(k>1 && k<6) p.y+=.121*Math.sin(a*5)
})

const pad=asset('NightPad')
function square(p:T.Vector3,a:number) {
  const f=1/Math.pow(Math.cos(a)**18+Math.sin(a)**18,1/18)
  p.x*=f
  p.z*=f
}
planarTop(sculpt(pad,'Obsidian',0x493468,[
  [-.66,0,0],[-.63,1.46,1.46],[-.51,1.7,1.7],[-.095,1.7,1.7],[0,1.59,1.59],[0,0,0]
],40,square),1.7)
sculpt(pad,'Violet',0xbd60ff,[[-.38,1.718,1.718],[-.282,1.718,1.718]],40,square)
sculpt(pad,'Inlay',0xbb79ef,[[.008,1.493,1.493],[.008,1.431,1.431]],40,square)
for(const s of [-1,1]) for(const d of [-1,1]) {
  bead(pad,'Violet',0xbd60ff,1.26*s,.004,1.26*d,.081,.028,.081)
}

const stump=asset('Stump')
sculpt(stump,'Bark',0xad592f,[
  [-5,1.8,1.8],[-4.3,1.63,1.62],[-2,1.52,1.56],[-.28,1.562,1.562],[-.08,1.51,1.51],[0,1.413,1.413]
],24,(p,a,k)=>{
  const f=1+.054*Math.sin(a*8+k*.15)*(1-k/5)
  p.x*=f
  p.z*=f
})
planarTop(sculpt(stump,'Cut',0xffd789,[[0,1.42,1.42],[0,0,0]],24),1.5)
for(const r of [.22,.52,.9,1.24]) rim(stump,'Ring',0xc57739,r,.021,.005)
const flag=asset('Finish')
sculpt(flag,'Pole',cream,[[0,.148,.148],[.162,.148,.148],[.193,.064,.064],[3.1,.053,.053],[3.13,0,0]],14)
bead(flag,'Trim',gold,0,3.141,0,.119,.119,.119)
const banner=new T.PlaneGeometry(1.59,.881,24,4)
const coords=banner.attributes.position
for(let i=0;i<coords.count;i++) {
  const x=coords.getX(i)+.795
  coords.setXYZ(i,x,2.526+coords.getY(i)+.06*Math.sin(4*x),.134*Math.sin(5*x))
}
banner.computeVertexNormals()
const finishCloth=banner.toNonIndexed()
const checks=[]
for(let row=0;row<4;row++) {
  for(let col=0;col<24;col++) {
    const color=new T.Color((row+Math.floor(col/4))%2?0x151527:0xffffff)
    for(let i=0;i<6;i++) checks.push(...color.toArray())
  }
}
finishCloth.setAttribute('color',new T.Float32BufferAttribute(checks,3))
const bannerMaterial=mesh(flag,finishCloth,'Banner',0xffffff).material
bannerMaterial.vertexColors=true
bannerMaterial.side=T.DoubleSide

const speedboat=asset('Speedboat')
function bow(p:T.Vector3,a:number) {
  p.x*=1+.32*Math.cos(a)
  if(p.z<0) p.y+=.18*p.z*p.z/3
}
sculpt(speedboat,'Hull',0xff3527,[
  [-.24,0,0],[-.18,.47,1.31],[.128,.795,1.682],[.486,.9,1.795],[.577,.859,1.742],[.577,.668,1.243],[.388,.624,1.193],[.388,0,0]
],32,bow)
sculpt(speedboat,'Deck',0xfff6d9,[[.24,.863,1.749],[.374,.893,1.786]],32,bow)
sculpt(speedboat,'Cockpit',0x253755,[[.394,.637,1.211],[.394,0,0]],32)
sculpt(speedboat,'Glass',0x58dfff,[
  [.581,.64,.34,0,-.889],[.829,.579,.21,0,-.798],[.885,.49,.078,0,-.697],[.885,0,0,0,-.697]
],20)
sculpt(speedboat,'Cockpit',0x253755,[
  [-.129,.223,.171,0,1.66],[.718,.257,.197,0,1.66],[.808,.176,.141,0,1.66],[.828,0,0,0,1.66]
],12,square)
for(const side of [-1,1]) {
  seam(speedboat,'Trim',gold,.039,[[side*.637,.585,-.654],[side*.79,.674,.1],[side*.859,.575,.605]])
  bead(speedboat,'Jet',0xa3eeff,side*.54,.192,1.522,.188,.161,.247)
}
const potion=asset('Potion')
sculpt(potion,'Elixir',0xb526ed,[
  [-.372,0,0],[-.342,.199,.199],[-.171,.341,.341],[.089,.358,.358],[.231,.273,.273],[.318,.134,.134],[.456,.134,.134]
],16)
rim(potion,'Glass',0x58dfff,.144,.052,.45)
rim(potion,'Trim',gold,.159,.027,.311)
sculpt(potion,'Cork',0xbd7141,[[.452,.121,.121],[.592,.15,.15],[.62,0,0]],10)
bead(potion,'Glint',0xffffff,.181,.118,.296,.054,.099,.028)
badge(potion,-.036,-.052,.359,1.131)
const chest=asset('Treasure')
sculpt(chest,'Oak',0xffbc68,[
  [0,.574,.389],[.089,.661,.441],[.671,.661,.441],[.774,.644,.43],[.925,.641,.316],[1,.609,.128],[1,0,0]
],28,square)
for(const y of [.102,.615]) sculpt(chest,'Trim',gold,[[y-.054,.68,.461],[y+.054,.68,.461]],28,square)
for(const side of [-1,1]) seam(chest,'Trim',gold,.042,[
  [side*.477,.081,.446],[side*.477,.721,.446],[side*.477,.96,.283],
  [side*.477,1.003,0],[side*.477,.96,-.283],[side*.477,.721,-.446],[side*.477,.081,-.446]
])
bead(chest,'Trim',gold,0,.594,.47,.165,.182,.056)
bead(chest,'Eyes',ink,0,.606,.525,.049,.071,.018)
badge(chest,0,1.441,0,3.38)
const island=asset('Island')
planarTop(sculpt(island,'Sand',0xffda8b,[
  [-1,6.99,6.99],[-.65,6.68,6.68],[-.26,6.28,6.28],[0,6,6],[0,0,0]
],64,(p,a,k)=>{
  const f=1+.016*Math.sin(7*a)*Math.max(0,3-k)
  p.x*=f
  p.z*=f
}),7)
for(let i=0;i<20;i++) {
  const a=i*2.4
  const r=3.35+(i%6)*.46
  const shell=group(island,'Shell'+i,r*Math.cos(a),.019,r*Math.sin(a))
  shell.rotation.y=a*3
  for(let n=-2;n<=2;n++) {
    bead(shell,i%2?'Coral':'Ivory',i%2?0xf98456:0xfff6d1,n*.047,.018,0,.044,.04,.12).rotation.y=n*.331
  }
}
const palm=asset('Palm')
sculpt(palm,'Bark',0xad592f,[
  [0,.376,.36],[.48,.235,.234],[1.7,.193,.18,.256],[3,.19,.175,.237],
  [3.83,.17,.165],[4,.246,.21],[4.12,0,0]
],10)
for(let i=0;i<9;i++) {
  const frond=group(palm,'Frond'+i,0,4,0)
  frond.rotation.y=i*2*Math.PI/9
  frond.rotation.x=i%2?.175:-.13
  sculpt(frond,i%2?'LeafLight':'LeafDark',i%2?0x83de39:0x24af54,[
    [0,0,0],[.57,.344,.09,0,-.38],[1.23,.529,.105,0,-.532],
    [1.73,.364,.088,0,-.379],[2.28,0,0,0,.187]
  ],9).rotation.x=Math.PI/2
  if(i%3===0) bead(frond,'Coconut',0x7d4329,0,-.096,.284,.21,.286,.22)
}
const cable=asset('Cable')
for(let strand=0;strand<3;strand++) {
  const points=Array.from({length:97},(_,i)=>{
    const a=2*Math.PI*(strand/3+i/16)
    return new T.Vector3(.07*Math.sin(a),.07*Math.cos(a),-5*i/96)
  })
  const path=new T.CatmullRomCurve3(points)
  const geo=new T.TubeGeometry(path,96,.073,7)
  mesh(cable,geo,'Twine'+strand,[0xf4ac43,0xffdb83,0xc17b35][strand])
}
await bake(worlds,'worlds')
