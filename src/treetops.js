import * as T from 'three'
import { makeAdventure } from './adventure.js'

export function makeTreetops(context) {
  const world = new T.Group()
  context.scene.add(world)
  world.visible = false
  const sides = [false,true].map(back=>makeSide(context,world,back))
  const stages = {}
  let side = 0
  let flip = 0
  function start(atHoney=false,stage='forest') {
    world.visible = true
    flip = 0
    sides[side].world.visible=false
    if(stage!=='forest') {
      if(!stages[stage]) stages[stage]=sides.push(makeSide(context,world,true,stage))-1
      side=stages[stage]
      sides[side].start()
      return
    }
    side=0
    sides[0].start(atHoney)
  }
  function update(dt,dx,ds,yaw) {
    if(flip>0) {
      flip = Math.min(1,flip+dt/1.4)
      if(flip>=.5 && !side) {
        sides[0].world.visible=false
        side=1
        sides[1].start()
      }
      sides[side].update(0,0,0,yaw)
      context.camera.rotateZ(Math.PI*(T.MathUtils.smoothstep(flip,0,1)-side))
      context.warning.textContent='Miodowy obrót!'
      if(flip===1) flip=0
      return false
    }
    const result=sides[side].update(dt,dx,ds,yaw)
    if(!result) return false
    if(side===1) return 'sea'
    if(side>1) return result
    flip=.001
    return false
  }
  return {world,start,update,get side(){ return sides[side].name },boat(){ sides[side].boat?.() },jump(){ if(!flip) sides[side].jump() }}
}

function makeSide(context,parent,back,stage='forest') {
  const {scene,box,oval,shape,hero,legs,shadow,camera,info,warning}=context
  const extra=stage!=='forest'
  const world = new T.Group()
  world.visible = false
  parent.add(world)
  const surfaces = []
  const boards = []
  const gold = 0xffc526
  const star = new T.Shape()
  for(let n=0;n<10;n++) {
    const a = n*Math.PI/5
    const r = n%2 ? .22 : .45
    star[n?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
  }
  star.closePath()
  const geometry = new T.ExtrudeGeometry(star,{depth:.08,bevelSize:.04,bevelThickness:.04})
  function deck(a,b,h,width=4,offset=0) {
    const platform = new T.Group()
    platform.position.x=offset
    world.add(platform)
    const mid = (a+b)/2
    box(platform,0x874125,0,h-.3,-mid,width,.54,b-a,.08)
    for(let i=0;i<6;i++) {
      box(platform,i%2 ? 0xf3a34d : 0xffbe6a,0,h-.07,-a-(i+.5)*(b-a)/6,width,.14,(b-a)/6,.03)
    }
    surfaces.push({a,b,h,width,platform})
    return platform
  }
  function plank(a,h,side) {
    const platform = deck(a,a+3,h,3.2)
    const token = shape(platform,geometry,gold,0,h+.95,-a-1.5)
    token.material.emissive.set(0xff8000)
    boards.push({platform,token,side,h,d:a+1.5})
    const housing = box(world,0x804830,side*4,h-1.98,-a-1.5,1.6,4,3.6,.12)
    surfaces.unshift({a:a-.3,b:a+3.3,h,width:1.6,platform:housing})
    box(world,0x39263b,side*3.18,h-.42,-a-1.5,.1,.76,3.2)
  }
  function rope(a,b,h) {
    surfaces.push({a,b,h,width:.58,rope:true})
    const line = shape(world,new T.CylinderGeometry(.13,.13,b-a,12),0xecac46,0,h-.13,-(a+b)/2)
    line.rotation.x = Math.PI/2
    for(let d=a;d<b;d+=.42) {
      shape(world,new T.TorusGeometry(.13,.025,5,12),0x935028,0,h-.13,-d)
    }
  }
  function stump(d,h) {
    surfaces.push({a:d-1.5,b:d+1.5,h,width:3,round:true})
    shape(world,new T.CylinderGeometry(1.5,1.8,5,14),0x854329,0,h-2.55,-d)
    shape(world,new T.CylinderGeometry(1.5,1.5,.1,24),0xffcf88,0,h-.05,-d)
    for(const r of [.42,.85,1.22]) {
      shape(world,new T.TorusGeometry(r,.024,6,24),0xae6038,0,h,-d).rotation.x=Math.PI/2
    }
  }
  deck(-6,-2,0)
  const startDeck = deck(-2,2,0)
  if(back) {
    stump(4.8,-.6)
    rope(6.3,10.6,-.6)
    plank(10.6,-1.2,-1)
    plank(15,-1.8,1)
    rope(18,20,-1.8)
  } else {
    plank(3.3,-.6,1)
    plank(7.6,-1.2,-1)
    stump(13.4,-1.8)
    rope(14.9,20,-1.8)
  }
  deck(20,24,-1.8)
  box(world,0x8c4c32,0,-1,-24.6,4,3,1.2)
  box(world,gold,0,-.7,-23.97,1.7,2.25,.12,.05)
  for(let n=-2;n<=2;n++) oval(world,0xff9200,n*.34,-.9,-23.88,.16,.55+.25*Math.cos(n*4),.09)
  deck(24,28,.4)
  deck(25,27,.4,3.8,-3.9)
  for(const [x,z,r] of [[-3.6,-25.1,.55],[-4.5,-25.2,.83],[-5.4,-25.3,.68],[-5.6,-26.6,.59]]) {
    oval(world,0x268853,x,.85,z,r,r,r*.75)
    oval(world,0x60be56,x+.1,1.15,z,r*.78,r*.78,r*.6)
  }
  if(back) {
    stump(30.8,-.2)
    plank(33.6,-.8,-1)
  } else {
    plank(29.3,-.2,1)
    stump(35.1,-.8)
  }
  rope(36.6,42,-.8)
  deck(42,extra?51:54,-.8,6)
  const blinking=[]
  let finish=52
  if(extra) {
    deck(25,27,-.6,2,-8)
    plank(52.5,-1.2,1)
    stump(58.5,-1.4)
    rope(60,64,-1.4)
    deck(64,67,-1.4)
    const count=stage==='sea'?4:6
    for(let i=0;i<count;i++) {
      const a=68+i*3.3
      const platform=deck(a,a+2.25,-1.4,stage==='sea'?2.6:2,i%2?.55:-.55)
      const light=box(platform,0x24ffee,0,-1.48,-a-1.125,1.8,.18,2,.05)
      blinking.push({platform,light})
    }
    finish=68+count*3.3+3
    deck(finish-3,finish+2,-1.4,5)
  }
  const key = new T.Group()
  world.add(key)
  key.position.set(0,.79,4.8)
  const glint=oval(key,0xfffc8c,0,.81,0,.08,.08,.08)
  glint.material.emissive.set(0xffde30)
  shape(key,new T.TorusGeometry(.32,.1,8,24),gold,0,.32,0)
  box(key,gold,0,-.24,0,.15,.65,.16)
  box(key,gold,.12,-.49,0,.36,.15,.16)
  const gate = new T.Group()
  world.add(gate)
  gate.visible=!back || extra
  if(gate.visible) for(const side of [-1,1]) box(world,0x753a26,side*2.85,1,-49,.42,4,1)
  for(let n=-5;n<=5;n++) box(gate,0x2a4664,n*.49,.97,-49,.24,3.54,.35,.08)
  box(gate,gold,0,1,-49,5.6,.25,.44)
  if(back) {
    box(world,0xffffff,0,extra?.1:.7,-finish,.1,3,.1)
    box(world,0xf13950,.7,extra?1.2:1.8,-finish,1.4,.85,.1)
  } else {
    oval(world,gold,0,-.8,-52,2.1,.18,1.55)
    for(let i=0;i<8;i++) oval(world,0xff9200,1.8*Math.cos(i),-.72,-52+1.25*Math.sin(i),.32,.1,.32)
  }
  const adventure=extra && makeAdventure(context,world,stage)
  if(!extra) box(world,0x80cc56,0,-34,-26,150,1,160)
  for(let n=0;!extra && n<90;n++) {
    const x = (n%2?1:-1)*(7+Math.random()*25)
    const z = 10-Math.random()*95
    const h = 12+Math.random()*16
    box(world,0x96572e,x,h/2-34,z,1.4,h,1.4)
    oval(world,n%3 ? 0x37b878 : 0x94d44b,x,h-34,z,4,5,4)
    if(n%4===0) oval(world,0xffffff,x,-5-Math.random()*10,z,5,1,3)
  }

  let x,d,y,vy,time,standing,climbing,unlocked,stars
  function start(atHoney=false,retry=false) {
    world.visible = true
    x=d=y=vy=time=stars=0
    standing=surfaces.find(p=>p.platform===startDeck)
    climbing=false
    unlocked=(back && !extra) || atHoney
    gate.position.y=unlocked ? 4 : 0
    key.visible=!unlocked
    if(atHoney) {
      d=50
      y=-.8
      standing=surfaces.find(p=>p.a===42)
    }
    for(const board of boards) board.token.visible=true
    scene.background.set(back ? 0xffb594 : 0x82dbff)
    scene.fog.color.set(back ? 0xffdfbc : 0xc5efff)
    if(extra) adventure.reset(retry)
  }
  function jump() {
    if(standing && !climbing && !adventure?.away) {
      if(extra) adventure.takeoff(x,d,y,standing)
      vy=8
      standing=null
    }
  }
  function update(dt,dx,ds,yaw) {
    if(adventure?.away) {
      const home=adventure.travel(dt,dx,ds,yaw)
      if(!home) return false
      ;({x,d,y,standing}=home)
      vy=0
      dt=0
    }
    time+=dt
    for(const [i,p] of blinking.entries()) {
      const beat=stage==='sea'?.83:.71
      const phase=(time/beat+i)%2
      p.platform.visible=phase<1 || context.team.protected()
      p.light.material.color.set(phase>.74?0xff455a:0x24ffee)
    }
    for(const [n,b] of boards.entries()) {
      const pos=b.platform.position
      const phase = time*1.65+2.6-n*1.5+(back?3.5:0)
      const next=b.side*3.65*T.MathUtils.smoothstep(Math.sin(phase),.15,.96)
      if(standing?.platform===b.platform) x+=next-pos.x
      pos.x=next
      b.token.rotation.y=time*2
      b.token.position.y=b.h+.95+.1*Math.sin(time*4)
    }
    const oldY=y
    if(!climbing) {
      x+=dx*dt*4.8
      const prev=d
      d+=ds*dt*4.8
      if(prev<24 && d>=23.65 && y<.4 && y>=-1.85 && Math.abs(x)<2) {
        d=23.65
        if(ds>0 && Math.abs(x)<.85) climbing=true
      }
      if(!unlocked) d=Math.min(d,48.45)
      vy-=22*dt
      y+=vy*dt
    }
    if(climbing) {
      y=Math.min(.4,oldY+dt*2.6)
      vy=0
      if(y>=.4) {
        d=24.35
        climbing=false
      }
    }
    const floor=surfaces.find(p=>{
      if(p.platform?.visible===false) return false
      if(d<p.a || d>p.b) return false
      if(p.round) return Math.hypot(x,d-(p.a+p.b)/2)<=1.5
      return Math.abs(x-(p.platform?.position.x||0))<=p.width/2
    })
    standing=null
    if(!climbing && floor && y<=floor.h && (oldY>=floor.h || vy===0)) {
      standing=floor
      y=floor.h
      vy=0
    }
    if(extra && adventure.hazard(dt,x,d,y,standing) && !context.team.protected()) return 'forest'
    if(adventure?.away) return false
    if(y < (extra?-5:-7)) {
      start(false,true)
      return false
    }
    for(const b of boards) {
      if(b.token.visible && Math.hypot(x-b.platform.position.x,d-b.d)<.95 && Math.abs(y-b.h)<1.55) {
        b.token.visible=false
        stars++
      }
    }
    key.rotation.y=time*2
    glint.scale.setScalar(.07+.05*Math.sin(time*5))
    if(!unlocked && standing && Math.hypot(x-key.position.x,d+key.position.z)<1) {
      unlocked=true
      key.visible=false
    }
    if(unlocked) gate.position.y=Math.min(4,gate.position.y+dt*5)
    shadow.visible=!!floor && y>=floor.h && !climbing
    shadow.position.set(x,(floor?.h||0)+.03,-d)
    hero.position.set(x,y,-d)
    hero.rotation.set(0,dx||ds ? Math.atan2(-dx,ds) : yaw,standing?.rope ? -x : 0)
    legs[0].rotation.x=climbing ? Math.sin(time*12) : standing ? Math.sin(d*3)*.5 : .6
    legs[1].rotation.x=-legs[0].rotation.x
    const h=y-Math.max(0,vy*(8-vy)/22)*.3
    camera.position.set(x+5.4*Math.sin(yaw),h+5.1,5.4*Math.cos(yaw)-d)
    camera.lookAt(x-2*Math.sin(yaw),h-.15,-d-2*Math.cos(yaw))
    const done=unlocked && !!standing && (back ? d>=finish-1 : Math.hypot(x/2.1,(d-52)/1.55)<=1)
    if(extra) {
      info.textContent=(done?'Brawo!':stage==='sea'?'Morze':'Kwas')+'  ★ '+stars+'/'+boards.length
      warning.textContent=adventure.hint || (d>40 && !unlocked?'Klucz został za startem!':
        d>62?'Skacz w rytm błysków!':d>19 && d<24?'Wspinaj się po miodzie!':'')
      return done && (stage==='sea'?'acid':true)
    }
    info.textContent=(done && back?'Brawo! Meta!':back?'Upu-upu · 2':'Upu-upu · 1')+'  ★ '+stars+'/3'
    warning.textContent=done?'':!back && unlocked && d<1?'Masz klucz!':standing?.rope?'Trzymaj równowagę!':
      d>19 && d<24?'Miód! Idź prosto na żółtą ścianę':
      d>40 ? (back?'Do flagi!':unlocked?'Wejdź na miód za bramą!':'Znajdź złoty klucz!'):''
    return done
  }
  return {world,start,jump,update,name:stage+back,boat(){ if(extra && standing) adventure.boat(x,d,y,standing) }}
}
