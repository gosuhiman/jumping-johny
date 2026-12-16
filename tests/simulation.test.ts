import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, BoxGeometry, MeshStandardMaterial } from 'three'
import { advanceFrame } from '../src/clock.ts'
import { resetClouds, updateClouds } from '../src/clouds.ts'
import { resolvePlatforms } from '../src/platforms.ts'
import { courses, courseIds, stages, islands, levels, mapCourses } from '../src/levels.ts'

test('A slow frame gives movement and attacks equal time without a large collision step',()=>{
  for(const [delta,budget] of [[-.01,0],[.016,.016],[.09,.09],[15,.1]]) {
    let total=0
    advanceFrame(delta,dt=>{
      assert.ok(dt>=0 && dt<=.02)
      total+=dt
    })
    assert.ok(Math.abs(total-budget)<1e-10)
  }
})

test('Cloud bar, visibility and collision recover together at slow and fast frame rates',()=>{
  for(const fps of [10,30,60,144]) {
    const bar=new Mesh(new BoxGeometry(),new MeshStandardMaterial())
    const beam={platform:new Group(),a:0,b:2,width:3,h:0,cloud:{bar,strength:1}}
    const floor=()=>resolvePlatforms([beam],0,1,.1,-.01,-1).floor
    function simulate(frames:number,i:number) {
      for(let f=0;f<frames;f++) advanceFrame(1/fps,dt=>updateClouds([beam],i,dt))
    }
    simulate(fps,0)
    assert.equal(floor(),null)
    assert.equal(bar.scale.x,0)
    simulate(4*fps-1,-1)
    assert.equal(floor(),null)
    simulate(1,-1)
    assert.equal(floor(),beam)
    simulate(fps,0)
    resetClouds([beam])
    assert.equal(floor(),beam)
    assert.equal(bar.scale.x,1)
  }
})

test('All level families have valid settings and distinct map nodes',()=>{
  assert.deepEqual(Object.keys(mapCourses(id=>courses[id])),courseIds)
  assert.deepEqual(Object.keys(islands).sort(),Object.keys(levels).sort())
  assert.equal(Object.keys(levels).length,courseIds.length+Object.keys(stages).length)
  const points=new Set(Object.values(islands).map(([x,z])=>[x,z].join(',')))
  assert.equal(points.size,Object.keys(levels).length)
  for(const spec of Object.values(courses)) {
    assert.ok(spec.thickness>0 && spec.lives>0 && spec.setback>=0)
    assert.ok(spec.ghostHomes.every(i=>Number.isInteger(i) && i>=0))
  }
  for(const spec of Object.values(stages)) {
    assert.ok(spec.beat>0 && spec.width>0 && spec.blinking>=0)
  }
})
