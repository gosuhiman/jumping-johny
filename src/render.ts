import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const scene = Object.assign(new T.Scene(),{
  background:new T.Color(0x89dcff),
  fog:new T.Fog(0xadeaff, 18, 68)
})
export const camera = new T.PerspectiveCamera(54, 1, 0.05, 120)
export const renderer = new T.WebGLRenderer({ antialias: true })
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

export function followWithSun(position:T.Vector3) {
  // Keep the shadow grid aligned to the world as the player moves.
  const step = 2 * shadowExtent / sun.shadow.mapSize.x
  const target = sun.target.position.copy(position)
  for(const axis of [shadowRight, shadowUp]) {
    const distance = target.dot(axis)
    target.addScaledVector(axis, Math.round(distance / step) * step - distance)
  }
  sun.position.copy(target).addScaledVector(sunDirection, 36)
}

export function shape(parent:T.Object3D,geometry:T.BufferGeometry,color:number,x:number,y:number,z:number) {
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
export function box(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,d:number,radius=0) {
  const geo = radius ? new RoundedBoxGeometry(w,h,d,2,radius) : new T.BoxGeometry(w,h,d)
  return shape(parent, geo, color, x,y,z)
}
export const sphere = new T.SphereGeometry(1, 14, 10)
export function oval(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,d:number) {
  const mesh = shape(parent, sphere, color, x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}
