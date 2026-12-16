import type { Object3D } from 'three'

export function named(root:Object3D,name:string) {
  const part=root.getObjectByName(name)
  if(!part) throw new Error('Brak części modelu '+name)
  return part
}
