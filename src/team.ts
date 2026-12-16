import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import { makeAnimator } from './animation.ts'

import { SkinnedMesh, type Object3D } from 'three'
import { element } from './dom.ts'
import type { Pose } from './animation.ts'
import { controls, maxPeers, validPacket, type Area } from './teamProtocol.ts'

type Peer={
  id:string, body:Object3D, actor:ReturnType<typeof makeAnimator>, index:number,
  last:number, stage:Area, keys:Set<string>, helpAt:number
}

// Players opt in separately in windows of the same browser profile.
export function makeTeam(scene:Object3D,preview:Object3D,jump:()=>void) {
  const label=element('#team')
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
  const peers=new Map<string,Peer>()
  function held(key:string) {
    for(const peer of peers.values()) if(peer.stage===stage && peer.keys.has(key)) return true
    return false
  }
  let channel:BroadcastChannel|null=null,last=-Infinity,shield=0,ready=0,stage:Area|undefined
  function remove(peer:Peer) {
    peer.body.traverse(node=>{ if(node instanceof SkinnedMesh) node.skeleton.dispose() })
    scene.remove(peer.body)
    peers.delete(peer.id)
  }
  function leave() {
    channel?.postMessage({id,kind:'leave'})
    channel?.close()
    channel=null
    for(const peer of peers.values()) remove(peer)
    shield=ready=0
  }
  let unavailable=false
  function toggle() {
    if(channel) return leave()
    try {
      channel=new BroadcastChannel('jumping-johny-team-v2')
    } catch {
      unavailable=true
      return
    }
    channel.onmessage=({data}:MessageEvent<unknown>)=>{
      if(!validPacket(data,id,preview.children.length)) return
      let peer=peers.get(data.id)
      if(data.kind==='leave') {
        if(peer) remove(peer)
        return
      }
      const now=performance.now()
      if(data.kind!=='pose') {
        if(!peer || stage!==data.stage || peer.stage!==stage || now-peer.last>3500) return
        if(data.kind==='help') {
          if(now>=peer.helpAt) {
            shield=now+4000
            peer.helpAt=now+6000
          }
        } else if(data.down) {
          if(data.key==='Enter' && !peer.keys.has(data.key)) jump()
          peer.keys.add(data.key)
        } else peer.keys.delete(data.key)
        return
      }
      if(!peer && peers.size>=maxPeers) return
      if(peer && peer.stage===data.stage && now-peer.last<16) return
      if(!peer || peer.index!==data.index) {
        if(peer) remove(peer)
        const body=cloneRig(preview.children[data.index])
        scene.add(body)
        peer={body,stage:data.stage,last:now,helpAt:0,id:data.id,index:data.index,actor:makeAnimator(body),keys:new Set()}
        peers.set(data.id,peer)
      }
      if(peer.stage!==data.stage) peer.keys.clear()
      peer.stage=data.stage
      peer.last=performance.now()
      peer.body.position.fromArray(data.position)
      peer.body.rotation.y=data.angle
      if(data.pose) peer.actor.tick(0,data.pose)
      peer.body.visible=stage===peer.stage
    }
  }
  function relay(key:string,down:boolean) {
    if(!channel || !controls.includes(key)) return false
    const to=Array.from(peers.values()).find(p=>p.stage===stage)?.id
    if(!to) return false
    channel.postMessage({id,kind:'key',stage,to,key,down})
    return true
  }
  window.addEventListener('blur',()=>controls.forEach(key=>relay(key,false)))
  window.addEventListener('pagehide',leave)
  function suspend() {
    controls.forEach(key=>relay(key,false))
    for(const peer of peers.values()) peer.keys.clear()
    last=-Infinity
    stage=undefined
    shield=0
  }
  function update(hero:Object3D,index:number,current:Area,pose:Pose) {
    if(stage!==current) suspend()
    stage=current
    label.hidden=!hero.visible
    if(!channel) {
      label.textContent=unavailable?'Połączenie niedostępne':'G · Gra w dwóch oknach'
      return
    }
    const now=performance.now()
    for(const peer of peers.values()) {
      if(now-peer.last>3500) remove(peer)
      peer.body.visible=peer.stage===stage
    }
    if(now-last>40) {
      last=now
      channel.postMessage({id,kind:'pose',stage,index,position:hero.position.toArray(),angle:hero.rotation.y,pose})
    }
    label.textContent=shield>now?'Pomoc! Bezpieczne platformy i ochrona przed kwasem':
      !peers.size?'Naciśnij G w drugim oknie gry · G wyłącza połączenie':
      'Graczy: '+(peers.size+1)+' · Strzałki i Enter dla drugiej osoby · H pomaga · G rozłącza'
  }
  function help() {
    if(!channel || !Array.from(peers.values()).some(p=>p.stage===stage) || performance.now()<ready) return
    ready=performance.now()+6000
    channel.postMessage({id,stage,kind:'help'})
  }
  return {toggle,update,suspend,leave,relay,held,help,protected:()=>performance.now()<shield}
}
