import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, shortcut, beamX, type LevelId } from '../src/levels.ts'
import { fall, stride, jumpSpeed, resolvePlatforms } from '../src/platforms.ts'

const deck={a:-2,b:2,width:4,h:0,thickness:.44}
test('Every registered level is reachable and has a unique shortcut',()=>{
  const visited=new Set()
  for(let id:LevelId|null='meadow';id;id=levels[id].next) {
    assert.ok(!visited.has(id))
    visited.add(id)
    assert.equal(shortcut(levels[id].shortcut,true),id)
    assert.equal(shortcut(levels[id].shortcut,false),levels[id].public?id:undefined)
  }
  assert.equal(visited.size,Object.keys(levels).length)
  assert.equal(levels.forest.next,'sea')
  assert.equal(shortcut('KeyT',false),'sea')
})

test('All movement directions have the same maximum speed',()=>{
  assert.ok(Math.abs(stride(.04,1,1)*Math.SQRT2-stride(.04,0,1))<1e-8)
})

test('A jump clears the first gap at different frame rates',()=>{
  const next={...deck,a:3.4,b:9,width:2}
  for(const dt of [.01,.02,.04]) {
    let d=1.6,y=0,vy=jumpSpeed,floor=null
    for(let i=0;i<100 && !floor;i++) {
      const p=fall(y,vy,dt)
      ;({d,y,vy,floor}=resolvePlatforms([deck,next],0,d+stride(dt,0,1),y,p.y,p.vy))
    }
    assert.equal(floor,next)
    assert.equal(y,0)
  }
})

test('Feet catch the edge, a falling body stays outside, a head hits the underside',()=>{
  assert.equal(resolvePlatforms([deck],2.1,0,.1,-.1,-2).floor,deck)
  const side=resolvePlatforms([deck],1.96,0,-.2,-.3,-1)
  assert.equal(side.floor,null)
  assert.ok(side.x>2.4)
  const ceiling=resolvePlatforms([deck],0,0,-2.4,-2.25,7)
  assert.equal(ceiling.vy,0)
  assert.ok(ceiling.y<=-2.31)
})

test('Round corners, moving decks and blinking visibility use current geometry',()=>{
  assert.equal(resolvePlatforms([{...deck,round:true}],1.8,1.8,.1,-.1,-2).floor,null)
  const platform={visible:true,position:{x:beamX('drift',0,1)}}
  const moving={...deck,platform,h:.1}
  const land=()=>resolvePlatforms([deck,moving],2.5,0,.15,-.1,-4).floor
  assert.equal(land(),moving)
  platform.visible=false
  assert.equal(land(),null)
  platform.visible=true
  platform.position.x=-.5
  assert.equal(land(),null)
})
