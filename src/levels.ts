type CourseId = 'meadow' | 'lava' | 'sky' | 'purple'
type StageId = 'forest' | 'sea' | 'acid'
type LevelId = CourseId | StageId
type Level = {
  title: string
  shortcut: string
  public: boolean
  next: LevelId | null
}
type Course = Level & {
  background: number
  fog: number
  thickness: number
  motion: 'still' | 'swing' | 'drift'
  exit: 'direct' | 'slide'
}

// Keys are stable save / multiplayer identifiers, independent of display order.
export const courses: Record<CourseId,Course> = {
  meadow: {title:'1 · Łąka · Belki', shortcut:'KeyR', public:true, next:'lava',
    background:0x89dcff, fog:0xadeaff, thickness:.44, motion:'still', exit:'direct'},
  lava: {title:'2 · Lawa · Belki', shortcut:'KeyC', public:false, next:'sky',
    background:0x69223b, fog:0xee5340, thickness:.44, motion:'swing', exit:'direct'},
  sky: {title:'3 · Niebo · Chmurki', shortcut:'KeyP', public:false, next:'purple',
    background:0x579cf6, fog:0xffdaee, thickness:1, motion:'drift', exit:'slide'},
  purple: {title:'4 · Kraina macek', shortcut:'KeyY', public:false, next:'forest',
    background:0x4c157e, fog:0xbb66e9, thickness:.66, motion:'drift', exit:'direct'}
}

export const stages: Record<StageId,Level & {blinking:number, beat:number, width:number}> = {
  forest: {title:'Upu-upu', shortcut:'KeyF', public:false, next:'sea', blinking:0, beat:1, width:4},
  sea: {title:'Morze', shortcut:'KeyT', public:true, next:'acid', blinking:4, beat:.83, width:2.6},
  acid: {title:'Kwas', shortcut:'KeyK', public:false, next:null, blinking:6, beat:.71, width:2}
}

export const levels={...courses,...stages}

// Each playable level has a location in the overhead archipelago.
export const islands: Record<LevelId,[x:number,z:number,color:number,label:string]> = {
  meadow:[-10,3.1,0x91ce42,'Łąka'],
  lava:[-3.6,4.6,0xff661e,'Lawa'],
  sky:[3.2,3.5,0xbfeaff,'Niebo'],
  purple:[9.6,1,0x8140bc,'Kraina Macek'],
  forest:[5.6,-5.1,0x58ae55,stages.forest.title],
  sea:[-1.6,-3.6,0xffd489,stages.sea.title],
  acid:[-8.6,-4.6,0x96ed23,stages.acid.title]
}

export function shortcut(code:string,preview:boolean) {
  return (Object.keys(levels) as LevelId[]).find(id=>
    levels[id].shortcut===code && (levels[id].public || preview))
}

export function beamX(motion:Course['motion'],time:number,index:number) {
  if(motion==='still') return 0
  if(motion==='drift') return .78*Math.sin(time*1.4+index*1.35)
  return (.55+.045*index)*Math.sin(time*1.25+index*.85)
}
