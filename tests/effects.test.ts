import test from 'node:test'
import assert from 'node:assert/strict'
import { Camera, Group, Scene, Vector3 } from 'three'
import { makeEffects } from '../src/effects.ts'

test('A defeated enemy stops colliding immediately while its echo animates',()=>{
  const scene=new Scene()
  const effects=makeEffects(scene,new Camera(),new Group())
  const deck=new Group(),ghost=new Group()
  deck.position.x=4
  deck.add(ghost)
  effects.pop(ghost,0xffffff)
  assert.equal(ghost.visible,false)
  const echo=scene.children[0]
  assert.equal(echo.position.x,4)
  effects.tick(.09)
  assert.ok(echo.scale.y<1)
  assert.equal(ghost.scale.y,1)
  effects.tick(1)
  assert.equal(scene.children.length,0)
})

test('Guards fly apart independently of a collected treasure pile',()=>{
  const scene=new Scene()
  const effects=makeEffects(scene,new Camera(),new Group())
  const pile=new Group()
  scene.add(pile)
  pile.position.x=5
  for(const side of [-1,1]) {
    const guard=new Group()
    guard.name='guard'
    pile.add(guard)
    effects.pop(guard,0xffad43,side*1.35)
  }
  pile.visible=false
  effects.tick(.2)
  const echoes=scene.children.filter(child=>child.name==='guard')
  assert.equal(echoes.length,2)
  assert.ok(echoes.every(child=>child.visible))
  assert.ok(echoes[0].position.x<4 && echoes[1].position.x>6)
  effects.tick(.6)
  assert.equal(scene.children.length,1)
})

test('Rewards follow a teleport and level changes clear every effect',()=>{
  const scene=new Scene(),hero=new Group()
  const effects=makeEffects(scene,new Camera(),hero)
  effects.treasure(new Vector3())
  effects.tick(.2)
  hero.position.x=24
  effects.tick(.4)
  assert.equal(scene.children.length,5)
  for(const token of scene.children) assert.ok(Math.abs(token.position.x-24)<2)
  effects.confetti()
  effects.clear()
  effects.tick(.1)
  assert.equal(scene.children.length,0)
})
