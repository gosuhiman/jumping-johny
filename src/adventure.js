import * as T from 'three'

export function makeAdventure({scene,box,oval,shape,hero,legs,shadow,camera,info,warning,award},world,stage) {
  const sea=stage==='sea'
  const group=()=>{
    const object=new T.Group()
    world.add(object)
    return object
  }
  const water=box(world,sea?0x009dc8:0x68ce12,0,-5.3,-36,240,.6,250)
  const ripples=[]
  for(let i=0;i<130;i++) {
    const x=35*Math.sin(i*81)
    const z=8-i*.81
    ripples.push(oval(world,sea?0x89faff:0xd9ff35,x,-5,z,sea?1.1:.34,.09,.16))
  }
  const cabin=group()
  const roof=group()
  const chest=group()
  const boat=group()
  const bottle=group()
  const mark=group()
  const islandX=sea?16:-24
  const islandD=sea?32:8
  const ground=-4.25
  for(const part of [cabin,roof,chest]) part.position.set(islandX,ground,-islandD)
  for(let row=0;row<5;row++) {
    for(let i=-2;i<=2;i++) {
      const color=[0x747890,0x9598ab,0x515e75][(i+row+2)%3]
      box(cabin,color,i*.8,row*.52+.26,-2,.79,.51,.5,.08)
      for(const side of [-1,1]) {
        box(cabin,color,side*1.95,row*.52+.26,i*.8,.5,.51,.79,.08)
        if(i===2 || (i===1 && row===4)) box(cabin,color,side*i*.82,row*.52+.26,2,.8,.51,.5,.08)
      }
    }
  }
  for(let i=0;i<4;i++) box(roof,sea?0xd64536:0x664bb0,0,2.7+i*.35,0,5-i, .4,5-i,.1)
  box(chest,0x853713,0,.4,0,1.35,.8,.85,.1)
  box(chest,0xffbb19,0,.84,0,1.45,.24,.92,.07)
  box(chest,0xffea65,0,.5,.46,.3,.38,.1)
  oval(chest,0xffcf00,0,1.4,0,.29,.29,.09).material.emissive.set(0xff9a00)
  if(sea) {
    shape(world,new T.CylinderGeometry(6,7,1.5,48),0xffd789,islandX,ground-.75,-islandD)
    for(const side of [-1,1]) {
      const px=islandX+side*3.7
      box(world,0x964b1d,px,ground+2,-34,.44,4,.44)
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3
        oval(world,0x219647,px+Math.cos(a),ground+4,-34+Math.sin(a),1.6,.24,.5).rotation.y=-a
      }
      oval(boat,0xff4729,side*.67,.32,0,.26,.33,1.6)
      box(boat,0xffffff,side*.66,.53,0,.31,.13,2.3,.06)
    }
    oval(boat,0xffffff,0,.16,0,.88,.36,1.78)
    oval(boat,0xffbd22,0,.45,-1,.74,.24,.84)
    box(boat,0x22334b,0,.41,1.55,.47,.89,.53,.1)
    oval(bottle,0x9b21ff,0,0,0,.36,.4,.36).material.emissive.set(0xb900ff)
    box(bottle,0x8dfcff,0,.37,0,.32,.36,.32,.06)
    box(bottle,0xffad33,0,.6,0,.35,.15,.35)
    bottle.position.set(-8,.1,-26)
    for(let i=0;i<4;i++) oval(world,0x84faff,-5.7-i*.38,1.39-i*.19,-26,.09,.09,.09)
  } else {
    box(world,0x745a95,islandX,ground-.3,-islandD+1,6,.6,8)
    for(const side of [-1,1]) {
      box(mark,0xfffce0,3,-4.88,0,.44,.12,3.2).rotation.y=side*.785
    }
  }
  const attacks=sea?[]:[5,10].map((period,i)=>{
    const color=i?0xff2054:0x00ff36
    const ring=shape(world,new T.TorusGeometry(1.05,.1,8,36),color,0,0,0)
    ring.rotation.x=Math.PI/2
    const burst=oval(world,color,0,0,0,i?.35:1,i?14:4,i?.35:1)
    for(const part of [ring,burst]) part.material.emissive.set(color)
    return {period,ring,burst,next:period,laser:i===1}
  })
  let mode,home,clock,hint,hasBottle,returning,launch
  function reset(retry) {
    scene.background.set(sea?0x77dfff:0x413465)
    scene.fog.color.set(sea?0xc1f7ff:0xafa94b)
    mode=hint=''
    clock=0
    launch=null
    returning=boat.visible=false
    roof.visible=sea
    if(!retry) {
      chest.visible=true
      hasBottle=false
    }
    mark.visible=!sea && chest.visible
    bottle.visible=sea && !hasBottle
    for(const a of attacks) {
      a.next=a.period
      a.ring.visible=a.burst.visible=false
    }
  }
  function hazard(dt,x,d,y,standing) {
    clock+=dt
    hint=''
    water.position.y=-5.3+.04*Math.sin(clock*3)
    ripples.forEach((p,i)=>p.position.y=-5+.1*Math.sin(clock*3+i))
    if(sea) {
      bottle.position.y=.12+.14*Math.sin(clock*4)
      if(standing && Math.hypot(x+8,d-26)<1) {
        hasBottle=true
        bottle.visible=false
      }
      if(hasBottle) hint='O · Motorówka'
      else if(d>22 && d<29) hint='Za krzakami coś błyszczy…'
      return false
    }
    if(mark.visible && launch && y<=-4.65 && Math.hypot(x-3,d)<1.35) {
      home=launch
      hero.position.set(islandX,ground,-islandD+4)
      mode='room'
      return false
    }
    if(standing) launch=null
    for(const a of attacks) {
      const left=a.next-clock
      if(left<=2 && !a.ring.visible) {
        a.ring.visible=true
        a.ring.position.set(x,(standing?.h??y)+.14,-d)
      }
      if(left<=0) {
        const p=a.ring.position
        a.ring.visible=false
        a.burst.position.set(p.x,p.y+(a.laser?14:-2),p.z)
        a.burst.visible=true
        a.next+=a.period
        if(Math.hypot(x-p.x,d+p.z)<1.15) return true
      } else {
        a.burst.visible=left>a.period-.38
        if(a.ring.visible) hint=(a.laser?'Laser! ':'Kwas! ')+Math.ceil(left)+' s'
      }
    }
    return false
  }
  function travel(dt,dx,ds,yaw) {
    if(returning) {
      returning=boat.visible=false
      mode=''
      roof.visible=sea
      return home
    }
    const p=hero.position
    const speed=(mode==='boat'?10:4.8)*dt/Math.max(1,Math.hypot(dx,ds))
    const x=p.x+dx*speed-islandX
    const z=p.z-ds*speed+islandD
    const radius=Math.hypot(x,z)
    if(mode==='boat') {
      p.x=T.MathUtils.clamp(x+islandX,5,39)
      p.z=T.MathUtils.clamp(z-islandD,-60,-5)
      boat.position.set(p.x,-5,p.z)
      boat.rotation.y=yaw
      p.y=-4.5
      if(radius<=6) mode='island'
    }
    if(mode!=='boat') {
      const inside=sea?radius<6:Math.abs(x)<2.8 && z<4.8 && z>-2.8
      const wall=(Math.abs(x)<2.42 && Math.abs(z)<2.4) &&
        (Math.abs(x)>1.42 || z< -1.42 || (z>1.55 && Math.abs(x)>.68))
      if(inside && !wall) p.set(x+islandX,ground,z-islandD)
      roof.visible=sea && radius>3.5 && z>0
      if(chest.visible && Math.hypot(p.x-islandX,p.z+islandD)<1) {
        award()
        chest.visible=mark.visible=false
        if(!sea) returning=true
      }
    }
    shadow.visible=false
    hero.rotation.set(0,mode==='boat'?yaw:Math.atan2(-dx,ds),0)
    legs[0].rotation.x=legs[1].rotation.x=0
    camera.position.set(p.x+6*Math.sin(yaw),p.y+6,p.z+6*Math.cos(yaw))
    camera.lookAt(p.x,p.y+.4,p.z)
    info.textContent=mode==='boat'?'Motorówka':sea?'Wyspa':'Tajna komnata'
    warning.textContent=sea?(chest.visible?'Wejście od plaży · O wraca na trasę':'Skarb +5! O · Powrót'):'Podejdź do skarbu!'
  }
  return {
    reset,hazard,travel,
    get hint(){ return hint },
    get away(){ return !!mode },
    takeoff(x,d,y,standing){ launch={x,d,y,standing} },
    boat(x,d,y,standing) {
      if(!hasBottle) return
      if(mode) {
        returning=true
        return
      }
      home={x,d,y,standing}
      mode='boat'
      boat.visible=true
      hero.position.set(6,-4.5,-21)
    }
  }
}
