import type { Object3D } from 'three'
import { MathUtils } from 'three'

const { clamp, damp, lerp, smoothstep }=MathUtils
const tau=2*Math.PI
const thigh=.155, shin=.14

function bind(model:Object3D,prefix:string) {
  function find(name:string) {
    const part=model.getObjectByName(name)
    if(!part) throw new Error('Brak części modelu '+name)
    return part
  }
  const bone=(name:string)=>find(prefix+name)
  const limbs=['L','R'].map((side,i)=>({
    sign:i?1:-1,
    hip:bone('Leg'+side), knee:bone('Knee'+side), foot:bone('Ankle'+side),
    shoulder:bone('Arm'+side), elbow:bone('Elbow'+side), hand:bone('Wrist'+side),
    eye:find((prefix?'Glow':'Eye')+side)
  }))
  const body=find(prefix?'Shade':'Traveler')
  const rig={body,hips:bone('Hips'),spine:bone('Spine'),neck:bone('Neck'),limbs}
  if(!prefix) {
    const pack=bone('Satchel')
    return {...rig,pack,packHeight:pack.position.y,braids:bone('Braids'),dress:bone('Dress')}
  }
  return {...rig,cape:find('Mantle'),
    mid:find('CapeMid'),hem:find('CapeHem')}
}

// The planted foot moves backwards in local space at the speed of the ground.
// During recovery the heel rises first, then the knee leads the foot forwards.
function footPath(phase:number) {
  const t=phase>.5?phase-1:phase
  if(Math.abs(t)<=.08) return {reach:2*t,lift:0,pitch:0}
  const u=(phase-.08)/.84
  const swing=Math.sin(Math.PI*u)
  return {
    reach:.16*Math.cos(Math.PI*u)+.14*Math.sin(tau*u),
    lift:swing*(.163+.048*Math.sin(tau*u)),
    pitch:swing*(-.32-.49*Math.cos(Math.PI*u))
  }
}

// Solve the two bone chain in the sagittal plane, then level the sole.
function plant(reach:number,drop:number,pitch:number) {
  const distance=clamp(Math.hypot(reach,drop),.059,thigh+shin)
  const bend=Math.acos(clamp((distance*distance-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))
  const angle=Math.atan2(reach,drop)+Math.atan2(shin*Math.sin(bend),thigh+shin*Math.cos(bend))
  return {hip:angle,knee:-bend,foot:pitch-angle+bend}
}

type Rig=ReturnType<typeof bind>
type Limb=Rig['limbs'][number]
// Project the tilted sole ellipsoid onto the vertical axis in ankle space.
// The rounded heel can touch first while the landing pose blends in.
function soleDepth(pitch:number,shade:boolean) {
  const c=Math.cos(pitch),s=Math.sin(pitch)
  return shade
    ? .09*c-.061*s+Math.hypot(.045*c,.228*s)
    : .085*c-.055*s+Math.hypot(.052*c,.223*s)
}

function limbPose(rig:Rig,part:Limb,state:Pose) {
  const {phase,run,time,air,rope,climb,slide,boat,win,lead,up,fall,land,turn}=state
  const sign=part.sign
  const t=(phase+(sign>0?.5:0))%1
  const path=footPath(t)
  const swing=Math.sin(tau*t)
  const step=Math.sin(time*13)*sign
  const front=lead===sign
  const lift=run*path.lift
  const pitch=run*path.pitch
  const drop=rig.hips.position.y-soleDepth(pitch,'cape' in rig)-lift
  const planted=plant(-run*path.reach,Math.max(.05,drop),pitch)
  let {hip,knee,foot}=planted
  let arm=-.13-.36*run+.85*swing*run+.055*Math.sin(2.4*time+sign)
  let flex=.21+run*(.73+.24*swing)
  let spread=.29+.13*run+.044*Math.cos(time*2.7+sign)
  let wrist=.08+.21*run*swing

  // Keep different lead and trailing legs from take-off through the apex.
  const tuck=1-up-fall
  hip=lerp(hip,front?1.21+.53*tuck-.85*fall:-.44+.46*fall,air)
  knee=lerp(knee,front?-1.11-.48*tuck+.72*fall:-.96-.42*up+.42*fall,air)
  foot=lerp(foot,front?-.19-.31*tuck:.46-.19*fall,air)
  arm=lerp(arm,(front?-.99:1.26+.54*up)*(1-.84*fall),air)
  flex=lerp(flex,(front?.32:.71)-.22*fall,air)
  spread=lerp(spread,.59+.72*fall+.17*(1-up),air)
  arm-=.55*land
  spread+=.36*land

  spread=lerp(spread,1.42+.1*step-sign*state.lean,rope)
  arm=lerp(arm,.18+.12*swing,rope)
  flex=lerp(flex,.12,rope)
  wrist=lerp(wrist,-.23,rope)

  arm=lerp(arm,1.65+.74*step,climb)
  flex=lerp(flex,.62-.43*step,climb)
  spread=lerp(spread,.48,climb)
  hip=lerp(hip,1.12-.57*step,climb)
  knee=lerp(knee,-.91+.44*step,climb)
  foot=lerp(foot,-.24,climb)

  hip=lerp(hip,1.34+.1*sign,slide)
  knee=lerp(knee,-.25,slide)
  foot=lerp(foot,-.37,slide)
  arm=lerp(arm,-.46,slide)
  spread=lerp(spread,1.22+.16*step,slide)
  flex=lerp(flex,.26,slide)

  arm=lerp(arm,.74+.1*sign*turn,boat)
  flex=lerp(flex,.85,boat)
  spread=lerp(spread,.18,boat)
  arm=lerp(arm,2.53+.22*step,win)
  spread=lerp(spread,.93+.17*step,win)
  flex=lerp(flex,.38+.22*step,win)
  wrist=lerp(wrist,.31*step,win)

  part.hip.rotation.set(hip,0,sign*air*.15)
  part.knee.rotation.x=knee
  part.foot.rotation.x=foot
  part.shoulder.rotation.set(arm,0,sign*spread)
  part.elbow.rotation.x=flex
  part.hand.rotation.set(wrist,0,sign*.08)
  const blink=(time+sign*.003)%3.73
  part.eye.scale.y=1-.93*Math.sin(Math.PI*Math.min(1,blink/.15))
  return thigh*Math.cos(hip)+shin*Math.cos(hip+knee)+soleDepth(hip+knee+foot,'cape' in rig)
}

function pose(rig:Rig,state:Pose) {
  const {time,phase,turn,lean,run,air,rope,climb,slide,boat,win,land,up,fall}=state
  const breath=Math.sin(time*2.85)
  const swing=Math.sin(tau*phase)
  const stride=run*(1-air)*(1-climb)*(1-slide)*(1-boat)
  const bounce=-Math.cos(2*tau*phase)
  const twist=-swing*stride
  const balance=lean+.14*turn+.065*twist+rope*.09*Math.sin(time*4)+win*.07*Math.sin(time*9)
  const bend=-.24*stride-.34*land-.16*boat+.22*slide+air*(.11-.27*up)-.06*win
  const lift=.006*breath+.012*Math.sin(time*6)*boat
  rig.hips.position.y=.417+lift+.064*bounce*stride-.109*land-.071*boat-.163*slide
  rig.hips.position.x=.022*Math.cos(tau*phase)*stride+.047*Math.sin(time*13)*climb
  rig.hips.rotation.y=.097*twist
  rig.spine.rotation.set(bend,-.29*twist+.068*Math.sin(time*13)*climb+.029*breath,balance)
  rig.spine.position.y=.05+.01*breath+.019*air-.019*land
  rig.neck.rotation.set(-bend*.65+.16*up*air-.15*fall*air+.23*climb+.033*breath,
    .153*twist+.26*turn+.082*Math.sin(time*1.72)*(1-run),-.54*balance+.032*Math.sin(time*1.4))
  let clearance=0
  for(const limb of rig.limbs) clearance=Math.max(clearance,limbPose(rig,limb,state))
  if(state.supported) rig.hips.position.y=Math.max(rig.hips.position.y,clearance)
  if('cape' in rig) {
    const wind=.24*stride+.39*air+.13*boat
    rig.cape.rotation.set(-.04-wind+.032*Math.sin(time*4),-.19*turn,-.05*twist)
    rig.mid.rotation.set(-.12-wind*.57+.12*Math.sin(time*6-.7),-.2*turn,.08*Math.sin(time*4))
    rig.hem.rotation.set(.16*Math.sin(time*7-1.6)-.31*fall*air+.19*land,.11*Math.sin(time*4),-.22*turn)
  } else {
    rig.pack.rotation.x=-.042-.083*stride*(1+bounce)-.14*air
    rig.pack.position.y=rig.packHeight+.018*stride*Math.sin(2*tau*phase-.6)-.026*land
    rig.dress.scale.set(1+.06*stride,1-.28*air-.22*stride-.41*slide-.27*land,1+.32*air+.18*stride)
    rig.dress.rotation.x=.16*slide+.06*stride
    rig.braids.rotation.x=-.05-.19*stride-.26*air+.062*Math.sin(time*6)
    rig.braids.rotation.z=-.12*turn-.067*twist
  }
}

const layers=['rope','climb','slide','boat','win'] as const
type Mode=typeof layers[number] | 'ground' | 'air'
const rest={phase:0,run:0,turn:0,lean:0,air:0,lead:1,fall:0,up:0,land:0,velocity:0,
  rope:0,climb:0,slide:0,boat:0,win:0,supported:true}
export type Pose=typeof rest & {time:number}

export function makeAnimator(model:Object3D,offset=0) {
  const traveler=bind(model,'')
  const shade=bind(model,'Shade')
  const state={time:1+offset,...rest}
  let mode:Mode='ground',wasFlying=false
  let pace=0,velocity=0,targetLean=0,facing=0,impact=0,age=0

  function reset(angle=0) {
    model.rotation.set(0,angle,0)
    facing=angle
    mode='ground'
    pace=velocity=targetLean=impact=age=0
    wasFlying=false
    Object.assign(state,rest)
  }
  reset(model.rotation.y)
  function move(next:Mode,dx=0,ds=0,vy=0,lean=0,heading?:number) {
    mode=next
    velocity=vy
    targetLean=lean
    pace=Math.min(1,Math.hypot(dx,ds))
    if(heading!==undefined) facing=heading
    else if(pace>.001) facing=Math.atan2(-dx,ds)
  }
  function tick(dt:number,remoteState?:Pose) {
    const rig=shade.body.visible?shade:traveler
    if(remoteState) return pose(rig,remoteState)
    state.time+=dt
    const walking=mode==='ground' || mode==='rope'
    state.supported=walking || mode==='win'
    const flying=mode==='air'
    if(flying && !wasFlying) state.lead=state.phase<.5?1:-1
    if(walking && wasFlying) {
      impact=clamp(-state.velocity/8,.26,1)
      age=0
    }
    wasFlying=flying
    age+=dt
    state.land=impact*Math.sin(Math.PI*Math.min(1,age/.216))**2
    state.velocity=velocity
    if(flying) {
      state.up=smoothstep(velocity,0,7)
      state.fall=smoothstep(-velocity,0,6)
    }
    state.air=damp(state.air,Number(flying),flying?24:31,dt)
    state.run=damp(state.run,walking?pace:0,walking && pace?17:22,dt)
    if(walking) state.phase=(state.phase+2.4*dt*Math.max(pace,state.run))%1
    for(const layer of layers) state[layer]=damp(state[layer],Number(layer===mode),16,dt)
    const delta=Math.atan2(Math.sin(facing-model.rotation.y),Math.cos(facing-model.rotation.y))
    state.turn=damp(state.turn,clamp(delta,-1,1),12,dt)
    state.lean=damp(state.lean,targetLean,12,dt)
    model.rotation.y+=clamp(delta,-dt*17,dt*17)
    pose(rig,state)
  }
  return {move,tick,reset,state}
}
