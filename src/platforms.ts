export interface Surface {
  a:number
  b:number
  h:number
  width:number
  x?:number
  thickness?:number
  platform?:{visible:boolean,position:{x:number}}
  rope?:boolean
  round?:boolean
}

export const jumpSpeed=8
export function stride(dt:number,dx:number,ds:number,speed=4.8) {
  return speed*dt/Math.max(1,Math.hypot(dx,ds))
}

export function fall(y:number,vy:number,dt:number) {
  vy-=22*dt
  return {y:y+vy*dt,vy}
}

// Feet can catch a ledge. Below it, keep the wider body clear of the rim.
const footRadius=.17
const bodyRadius=.42
const height=1.88

function contact(p:Surface,x:number,d:number) {
  const dx=x-(p.platform?.position.x ?? p.x ?? 0)
  const dz=d-(p.a+p.b)/2
  const w=p.width/2
  if(p.round) {
    const r=Math.hypot(dx,dz)
    return {gap:r-w,nx:r?dx/r:1,nz:r?dz/r:0}
  }
  const a=Math.abs(dx)-w
  const b=Math.abs(dz)-(p.b-p.a)/2
  if(a>0 && b>0) {
    const r=Math.hypot(a,b)
    return {gap:r,nx:Math.sign(dx)*a/r,nz:Math.sign(dz)*b/r}
  }
  return a>b ? {gap:a,nx:Math.sign(dx)||1,nz:0} : {gap:b,nx:0,nz:Math.sign(dz)||1}
}

export function resolvePlatforms<P extends Surface>(surfaces:readonly P[],x:number,d:number,oldY:number,y:number,vy:number) {
  let floor:P|null=null
  for(const p of surfaces) {
    if(p.platform?.visible===false || p.rope || y>=p.h) continue
    const bottom=p.h-(p.thickness??.56)
    if(y+height<=bottom) continue
    const {gap,nx,nz}=contact(p,x,d)
    if(gap>=bodyRadius || (oldY>=p.h && gap<=footRadius)) continue
    if(oldY+height<=bottom && vy>0) {
      y=bottom-height
      vy=0
    } else {
      x+=nx*(bodyRadius-gap)
      d+=nz*(bodyRadius-gap)
    }
  }
  if(vy<=0) for(const p of surfaces) {
    if(p.platform?.visible===false || oldY<p.h || y>p.h) continue
    const {gap}=contact(p,x,d)
    if(gap>(p.rope?0:footRadius)) continue
    if(!floor || p.h>floor.h || (p.h===floor.h && gap<=0)) floor=p
  }
  return {x,d,y:floor?floor.h:y,vy:floor?0:vy,floor}
}
