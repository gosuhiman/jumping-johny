import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js'
import { makeAnimator } from './animation.ts'

// Players opt in separately in windows of the same browser profile.
export function makeTeam(scene,preview,jump) {
  const label=document.querySelector('#team')
  const id=Math.random().toString(36).slice(2)
  const peers=new Map()
  const controls=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter']
  function held(key) {
    for(const peer of peers.values()) if(peer.keys.has(key)) return true
    return false
  }
  let channel,last=0,shield=0,ready=0,stage
  function remove(peer) {
    scene.remove(peer.body)
    peers.delete(peer.id)
  }
  function leave() {
    channel?.postMessage({id,leave:true})
    channel?.close()
    channel=null
    for(const peer of peers.values()) remove(peer)
    shield=ready=0
  }
  function toggle() {
    if(channel) return leave()
    channel=new BroadcastChannel('jumping-johny-team')
    channel.onmessage=({data})=>{
      let peer=peers.get(data.id)
      if(data.leave) {
        if(peer) remove(peer)
        return
      }
      if(data.key) {
        if(!peer || data.to!==id || !controls.includes(data.key)) return
        if(data.key==='Enter') {
          if(data.down) jump()
        } else {
          peer.keys[data.down?'add':'delete'](data.key)
        }
        return
      }
      if(data.help) {
        if(peer && data.stage===stage) shield=performance.now()+4000
        return
      }
      if(!Number.isInteger(data.index) || !preview.children[data.index] || !Array.isArray(data.position)) return
      if(!peer || peer.index!==data.index) {
        if(peer) remove(peer)
        const body=cloneRig(preview.children[data.index])
        scene.add(body)
        peer={body,id:data.id,index:data.index,actor:makeAnimator(body),keys:new Set()}
        peers.set(data.id,peer)
      }
      peer.stage=data.stage
      peer.last=performance.now()
      peer.body.position.fromArray(data.position)
      peer.body.rotation.y=data.angle
      if(data.pose) peer.actor.tick(0,data.pose)
      peer.body.visible=stage===peer.stage
    }
  }
  function relay(key,down) {
    if(!channel || !controls.includes(key)) return false
    const to=peers.keys().next().value
    if(!to) return false
    channel.postMessage({id,to,key,down})
    return true
  }
  window.addEventListener('blur',()=>controls.forEach(key=>relay(key,false)))
  window.addEventListener('pagehide',leave)
  function update(hero,index,current,pose) {
    stage=current
    label.hidden=!hero.visible
    if(!channel) {
      label.textContent='G · Gra w dwóch oknach'
      return
    }
    const now=performance.now()
    for(const peer of peers.values()) {
      if(now-peer.last>3500) remove(peer)
      peer.body.visible=peer.stage===stage
    }
    if(now-last>40) {
      last=now
      channel.postMessage({id,stage,index,position:hero.position.toArray(),angle:hero.rotation.y,pose})
    }
    label.textContent=shield>now?'Pomoc! Bezpieczne platformy i ochrona przed kwasem':
      !peers.size?'Naciśnij G w drugim oknie gry · G wyłącza połączenie':
      'Graczy: '+(peers.size+1)+' · Strzałki i Enter dla drugiej osoby · H pomaga · G rozłącza'
  }
  function help() {
    if(!channel || !peers.size || performance.now()<ready) return
    ready=performance.now()+6000
    channel.postMessage({id,stage,help:true})
  }
  return {toggle,update,leave,relay,held,help,protected:()=>performance.now()<shield}
}
