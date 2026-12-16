import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { SkinnedMesh, Mesh } from 'three'
import { makeAnimator } from '../src/animation.ts'
import { named } from '../src/modelParts.ts'

async function load(file:string) {
  const bytes=await readFile(new URL('../src/art/'+file+'.glb',import.meta.url))
  const result=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  return result.scene
}

test('Both character rigs support every pose and finite transforms',async()=>{
  const hero=named(await load('explorer'),'Explorer')
  const animator=makeAnimator(hero)
  for(const shade of [false,true]) {
    named(hero,'Shade').visible=shade
    named(hero,'Traveler').visible=!shade
    animator.reset()
    for(const mode of ['ground','rope','air','climb','slide','boat','win'] as const) {
      animator.move(mode,1,1,mode==='air'?7:0)
      for(let i=0;i<20;i++) animator.tick(.02)
      hero.updateMatrixWorld(true)
      hero.traverse(part=>{
        assert.ok(part.matrixWorld.elements.every(Number.isFinite),part.name)
        if(part instanceof SkinnedMesh) assert.ok(part.skeleton.bones.length)
      })
    }
  }
})

test('All local model libraries contain the pieces required by level builders',async()=>{
  const grove=await load('meadow')
  for(const name of ['Orchard','Daisy','Board']) named(grove,name)
  const worlds=await load('worlds')
  for(const name of ['Imp','Wisp','Finish','Island','Speedboat','Palm','Treasure','Potion',
    'Stump','Cable','Cumulus','Cloud','Basalt','NightPad','SteppingStone']) named(worlds,name)
  const finish=named(worlds,'Finish')
  assert.ok(finish.children.some(node=>node instanceof Mesh && node.material.name==='Banner'))
})
