import test from 'node:test'
import assert from 'node:assert/strict'
import { validPacket } from '../src/teamProtocol.ts'
import type { Pose } from '../src/animation.ts'

const id='a'.repeat(32), self='b'.repeat(32)
const pose:Pose={
  time:2,phase:0,run:0,turn:0,lean:0,air:0,lead:1,fall:0,up:0,land:0,velocity:0,
  rope:0,climb:0,slide:0,boat:0,win:0,supported:true
}
const state={kind:'pose',stage:'meadow',id,pose,index:3,position:[0,-4,12],angle:.34}
const valid=(packet:unknown)=>validPacket(packet,self,4)
test('Only complete finite poses on known maps reach the remote rig',()=>{
  assert.ok(valid(state))
  assert.ok(valid({...state,stage:'forest-back'}))
  for(const sample of [null,undefined,[],{},false,1,'',new Map()]) assert.ok(!valid(sample))
  for(const patch of [
    {id:self},{id:null},{stage:'constructor'},{stage:'unknown'},{index:4},{index:1.2},
    {angle:Infinity},{position:[1,,2]},{position:[0,0,NaN]},{position:[1,2]},
    {position:[1e20,0,0]},{pose:null},{pose:{}},{pose:{...pose,run:3}},
    {pose:{...pose,supported:1}},{pose:{...pose,velocity:-Infinity}}
  ]) assert.ok(!valid({...state,...patch}))
})

test('Remote controls are limited to movement and jump for this recipient',()=>{
  const key={kind:'key',id,stage:'sea',to:self,key:'ArrowRight',down:false}
  assert.ok(valid(key))
  assert.ok(valid({...key,key:'Enter',down:true}))
  for(const patch of [{key:'KeyT'},{key:'KeyB'},{down:1},{to:id},{kind:'other'}]) {
    assert.ok(!valid({...key,...patch}))
  }
  assert.ok(valid({kind:'leave',id}))
  assert.ok(valid({kind:'help',id,stage:'acid'}))
  assert.ok(!valid({kind:'help',id}))
})
