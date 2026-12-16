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


const worlds=new T.Scene()
const asset=name=>group(worlds,name)
function rim(parent,name,color,r,t,y) {
  const part=mesh(parent,new T.TorusGeometry(r,t,6,32),name,color,0,y,0)
  part.rotation.x=Math.PI/2
  return part
}
function badge(parent,x,y,z,scale) {
  const part=mesh(parent,new T.ExtrudeGeometry(star,{depth:.012,bevelSize:.006,bevelThickness:.004,bevelSegments:1}),'Trim',gold,x,y,z)
  part.scale.setScalar(scale)
}
const ghost=asset('Wisp')
sculpt(ghost,'Spirit',0xffffff,[
  [-.33,0,0],[-.405,.376,.326],[-.362,.464,.395],[-.035,.492,.416],
  [.202,.436,.389],[.354,.326,.258],[.45,.16,.149,.046],[.527,0,0,.15]
],32,(p,a,k)=>{
  if(k<3) p.y+=.078*Math.cos(6*a)
})
const imp=asset('Imp')
sculpt(imp,'Plum',0x9438da,[
  [-.406,0,0],[-.32,.38,.31],[-.125,.49,.419],[.147,.478,.421],
  [.385,.329,.285],[.448,.095,.11],[.45,0,0]
])
for(const s of [-1,1]) {
  bead(ghost,'Spirit',0xffffff,s*.507,-.03,0,.163,.097,.113).rotation.z=s*.65
  bead(ghost,'Eyes',ink,s*.164,.044,.39,.066,.094,.035)
  bead(ghost,'Glint',0xffffff,s*.164+.019,.077,.42,.019,.022,.01)
  bead(ghost,'Blush',0xfa7f64,s*.275,-.059,.341,.071,.032,.021).rotation.y=s*.51
  sculpt(imp,'Horn',0xff9beb,[[.25,.148,.148,s*.265],[.435,.12,.12,s*.321],[.554,.086,.092,s*.4],[.679,0,0,s*.413]],12)
  bead(imp,'Sclera',0xffec94,s*.175,.052,.377,.141,.148,.069)
  bead(imp,'Eyes',ink,s*.16,.05,.444,.057,.091,.022)
  bead(imp,'Glint',0xffffff,s*.16+.016,.081,.467,.02,.026,.008)
  bead(imp,'Boot',0x4b186c,s*.235,-.343,.12,.183,.126,.22)
  bead(imp,'Boot',0x4b186c,s*.202,.203,.415,.148,.03,.046).rotation.z=s*.373
  bead(imp,'Sole',cream,s*.105,-.18,.414,.028,.056,.025)
}
seam(ghost,'Smile',0x842f2a,.014,[[-.072,-.074,.413],[0,-.116,.423],[.072,-.074,.413]])
seam(imp,'Eyes',ink,.017,[[-.183,-.143,.387],[0,-.163,.42],[.183,-.143,.387]])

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
function planarTop(part,radius) {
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
function square(p,a) {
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
mesh(flag,banner,'Banner',0xff3157).material.side=T.DoubleSide
badge(flag,.464,2.554,.145,2.41)

const speedboat=asset('Speedboat')
function bow(p,a) {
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
