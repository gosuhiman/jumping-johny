import * as T from 'three'

const tau=2*Math.PI
const {smoothstep}=T.MathUtils
const colors=[0xffd12a,0xff496a,0x47eeff,0xa37aff,0x77f581,0xfff8cd]
const paper=new T.BoxGeometry(.091,.18,.018)
const coin=new T.CylinderGeometry(.15,.15,.055,24)
coin.rotateX(Math.PI/2)
const outline=new T.Shape()
for(let i=0;i<8;i++) {
  const r=i%2?.28:1
  outline[i?'lineTo':'moveTo'](Math.sin(i*tau/8)*r,Math.cos(i*tau/8)*r)
}
outline.closePath()
const glint=new T.ShapeGeometry(outline)
const paints=new Map<number,T.MeshBasicMaterial>()
function piece(geometry:T.BufferGeometry,color:number) {
  if(!paints.has(color)) paints.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}))
  return new T.Mesh(geometry,paints.get(color))
}

// Short-lived visuals own no game state. Both pause and level changes use the game clock.
export function makeEffects(scene:T.Scene,camera:T.Camera,hero:T.Object3D) {
  const active=new Set<{object:T.Object3D,age:number,duration:number,draw:(t:number)=>void}>()
  function play(object:T.Object3D,duration:number,draw:(t:number)=>void) {
    scene.add(object)
    active.add({object,age:0,duration,draw})
    draw(0)
  }
  function tick(dt:number) {
    for(const fx of active) {
      fx.age+=dt
      if(fx.age>=fx.duration) {
        fx.object.removeFromParent()
        active.delete(fx)
      } else fx.draw(fx.age/fx.duration)
    }
  }
  function clear() {
    for(const fx of active) fx.object.removeFromParent()
    active.clear()
  }
  function sparkle(origin:T.Vector3,color:number,radius=1,delay=0) {
    for(let i=0;i<12;i++) {
      const spark=piece(glint,i%3?color:0xffffff)
      const angle=i*tau/12
      const length=radius*(i%2?.69:1)
      play(spark,.58+delay,time=>{
        const t=Math.max(0,(time*(.58+delay)-delay)/.58)
        const r=length*(1-(1-t)**3)
        spark.position.copy(origin)
        spark.position.x+=Math.cos(angle)*r
        spark.position.z+=Math.sin(angle)*r
        spark.position.y+=r*(.3+.38*(i%3))-.53*t*t
        spark.scale.setScalar(.155*Math.sin(Math.PI*t))
        spark.quaternion.copy(camera.quaternion)
        spark.rotateZ(t*Math.PI)
      })
    }
  }
  function pop(body:T.Object3D,color:number,drift=0) {
    // Remove the collision immediately. Animate a copy in world space even on moving decks.
    body.updateWorldMatrix(true,false)
    const echo=body.clone()
    body.matrixWorld.decompose(echo.position,echo.quaternion,echo.scale)
    body.visible=false
    const origin=echo.position.clone(),angle=echo.rotation.y,scale=echo.scale.clone()
    play(echo,.52,t=>{
      const squash=Math.sin(Math.PI*Math.min(1,t/.35))
      const rise=smoothstep(t,.19,1)
      // Move sideways on contact so the player doesn't hide the whole animation.
      echo.position.x=origin.x+drift*(1-(1-t)**3)
      echo.position.y=origin.y-.18*squash+1.12*rise
      echo.rotation.y=angle+tau*rise
      echo.scale.copy(scale).multiplyScalar(1-rise)
      echo.scale.y*=1-.69*squash+.5*rise
      echo.scale.x*=1+.45*squash
    })
    sparkle(origin.clone().setX(origin.x+drift*.65),color,1.22,.12)
  }
  function treasure(origin:T.Vector3) {
    sparkle(origin,0xffe536,1.46)
    const launch=origin.clone()
    const collector=hero.position.clone()
    for(let i=0;i<5;i++) {
      const token=piece(coin,0xffa309)
      const face=piece(coin,0xffe65e)
      face.scale.set(.79,.79,1.1)
      token.add(face)
      const angle=i*tau/5
      play(token,.86+i*.045,time=>{
        const t=Math.max(0,time*(1+i*.05)-i*.05)
        const arc=4*t*(1-t)
        const home=smoothstep(t,.27,1)
        // The secret room sends the player back to the course on pickup.
        if(collector.distanceToSquared(hero.position)>64) {
          launch.sub(collector).add(hero.position)
          collector.copy(hero.position)
        }
        token.position.copy(launch).lerp(hero.position,home)
        token.position.x+=Math.cos(angle)*arc
        token.position.z+=Math.sin(angle)*arc
        token.position.y+=1.02*home+(1.45+.22*(i%3))*arc
        token.quaternion.copy(camera.quaternion)
        token.rotateY(angle+tau*t*2)
        token.scale.setScalar(1-smoothstep(t,.82,1))
      })
    }
  }
  function confetti() {
    const origin=hero.position.clone()
    sparkle(origin,0xffe536,1.55)
    for(let i=0;i<56;i++) {
      const strip=piece(paper,colors[i%colors.length])
      const side=i%2?1:-1
      const vx=side*(Math.random()*5-3.4)
      const vz=Math.random()*3-1.5
      const vy=7+Math.random()*3
      play(strip,1.08,t=>{
        strip.position.copy(origin)
        strip.position.x+=side*1.35+vx*t
        strip.position.y+=t*(vy-7.5*t)
        strip.position.z+=vz*t
        strip.rotation.set(i+t*13,t*8,i+t*11)
        strip.scale.setScalar(1-smoothstep(t,.71,1))
      })
    }
  }
  return {tick,clear,pop,sparkle,treasure,confetti}
}
