import test from 'node:test'
import assert from 'node:assert/strict'
import { makeTransitions } from '../src/transitions.ts'

test('Screen changes fade through full darkness without a travel scene',()=>{
  const fade=makeTransitions()
  let calls=0
  fade.start(()=>calls++)
  fade.tick(.09)
  assert.equal(fade.opacity,.5)
  assert.equal(calls,0)
  fade.tick(.09)
  assert.equal(fade.onMap,false)
  assert.equal(fade.opacity,1)
  assert.equal(calls,1)
  fade.tick(.19)
  assert.equal(fade.opacity,0)
  assert.equal(fade.active,false)
})

test('Travel is automatic, non-interruptible and lasts 3–4 seconds',()=>{
  const transition=makeTransitions()
  for(const fps of [20,30,60,144]) {
    const events:string[]=[]
    const record=(name:string)=>()=>{
      assert.equal(transition.opacity,1)
      events.push(name)
    }
    transition.start(record('play'),record('map'))
    let frames=0
    while(transition.active && frames<fps*5) {
      transition.tick(1/fps)
      if(transition.onMap) transition.start(record('interrupt'))
      frames++
    }
    assert.deepEqual(events,['map','play'])
    assert.ok(frames/fps>=3 && frames/fps<=4)
    assert.equal(transition.onMap,false)
    assert.equal(transition.opacity,0)
  }
})
