import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Camera, Group, Mesh, MeshStandardMaterial } from 'three'
import { houseWall, makeHouseFade } from '../src/house.ts'
import { resolvePlatforms } from '../src/platforms.ts'

test('A wall blocks both sides even before the first scene render',()=>{
  const house=new Group()
  house.position.set(-3.55,0,-13.2)
  const wall=new Mesh(new BoxGeometry(.28,2.5,3.1))
  wall.position.set(1.54,1.25,-2)
  house.add(wall)
  const {surface}=houseWall(wall)
  const outside=resolvePlatforms([surface],-1.6,15,1.1,1.2,2)
  const inside=resolvePlatforms([surface],-2.45,15,0,-.01,-1)
  assert.ok(Math.abs(outside.x+1.45)<1e-6)
  assert.ok(Math.abs(inside.x+2.57)<1e-6)
  assert.equal(resolvePlatforms([surface],-1.6,12,1.1,1.2,2).x,-1.6)
})

test('Leaves fade gradually, stay visible and recover away from the house',()=>{
  const plants=new Group(),roof=new Mesh(),bush=new Mesh(new BoxGeometry(),new MeshStandardMaterial())
  plants.add(roof,bush)
  const fade=makeHouseFade(plants,roof,[])
  const camera=new Camera(),hero=new Group()
  fade(.02,camera,hero,0,1)
  assert.ok(bush.material.opacity<1 && bush.material.opacity>.5)
  fade(1,camera,hero,0,1)
  assert.ok(bush.visible && bush.material.opacity>0 && bush.material.opacity<.15)
  assert.equal(bush.material.depthWrite,false)
  fade(1,camera,hero,5,1)
  assert.equal(bush.material.opacity,1)
  assert.equal(bush.material.depthWrite,true)
})
