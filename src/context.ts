import type * as T from 'three'
import type { box, oval, shape, scene } from './render.ts'
import type { makeAnimator } from './animation.ts'
import type { makeTeam } from './team.ts'
import type { makeEffects } from './effects.ts'

export interface PlayerView {
  shape:typeof shape
  hero:T.Object3D
  actor:ReturnType<typeof makeAnimator>
  camera:T.PerspectiveCamera
  info:HTMLElement
}

export interface StageContext extends PlayerView {
  scene:typeof scene
  box:typeof box
  oval:typeof oval
  warning:HTMLElement
  team:Pick<ReturnType<typeof makeTeam>,'protected'>
  effects:Pick<ReturnType<typeof makeEffects>,'sparkle'>
  award:(pile:T.Object3D)=>void
  changeScreen:(change:()=>void)=>void
}
