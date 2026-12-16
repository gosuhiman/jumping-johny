import * as T from 'three'
import type { Surface } from './platforms.ts'

// Keep collision dimensions and camera occlusion tied to the same static mesh.
export function houseWall(mesh:T.Mesh) {
  mesh.updateWorldMatrix(true,false)
  const bounds=new T.Box3().setFromObject(mesh)
  const {min,max}=bounds
  const surface:Surface={
    x:(min.x+max.x)/2,width:max.x-min.x,a:-max.z,b:-min.z,
    h:max.y,thickness:max.y-min.y
  }
  // Leave room around the sight line for the head and shoulders.
  return {mesh,bounds:bounds.expandByScalar(.43),surface}
}

export function makeHouseFade(foliage:T.Group,roof:T.Mesh,walls:ReturnType<typeof houseWall>[]) {
  const ray=new T.Ray()
  const hit=new T.Vector3()
  const focus=new T.Vector3()
  function fade(mesh:T.Mesh,opacity:number,dt:number) {
    const material=mesh.material as T.MeshStandardMaterial
    const alpha=T.MathUtils.damp(material.opacity,opacity,14,dt)
    material.opacity=Math.abs(alpha-opacity)<.002 ? opacity : alpha
    const translucent=material.opacity<1
    if(material.transparent!==translucent) {
      material.transparent=translucent
      material.depthWrite=!translucent
      material.needsUpdate=true
      mesh.castShadow=!translucent
    }
  }
  return function update(dt:number,camera:T.Camera,hero:T.Object3D,x:number,depth:number) {
    const distance=Math.hypot(Math.max(0,x-1.9),Math.max(0,-1.7-depth,depth-6.6))
    const near=1-T.MathUtils.smoothstep(distance,.05,1.52)
    for(const mesh of foliage.children) {
      if(mesh instanceof T.Mesh) fade(mesh,1-near*(mesh===roof?.95:.88),dt)
    }
    focus.copy(hero.position)
    focus.y+=1.13
    ray.origin.copy(camera.position)
    ray.direction.subVectors(focus,camera.position).normalize()
    for(const {mesh,bounds} of walls) {
      const blocking=near>0 && ray.intersectBox(bounds,hit) &&
        hit.distanceToSquared(camera.position)<focus.distanceToSquared(camera.position)
      fade(mesh,blocking ? .16 : 1,dt)
    }
  }
}
