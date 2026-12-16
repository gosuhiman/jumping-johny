const fade=.18
const journey=3.25

// Swap scenes only under a fully opaque curtain. Keep playing time separate.
export function makeTransitions() {
  let active=false,showMap=false,age=0
  let enter:(()=>void)|undefined
  let depart:(()=>void)|undefined
  let opacity=0
  function start(change:()=>void,travel?:()=>void) {
    if(active) return
    active=true
    age=0
    enter=change
    depart=travel
  }
  function tick(dt:number) {
    if(!active) return
    age+=dt
    if(age<fade) {
      opacity=age/fade
    } else if(depart && !showMap) {
      age=fade
      opacity=1
      showMap=true
      depart()
    } else if(showMap && age<fade+journey) {
      opacity=Math.max(0,1-Math.min(age-fade,fade+journey-age)/fade)
    } else if(enter) {
      opacity=1
      showMap=false
      depart=undefined
      age=fade
      const swap=enter
      enter=undefined
      swap()
    } else {
      opacity=Math.max(0,2-age/fade)
      if(!opacity) active=false
    }
  }
  return {
    start,tick,
    get active(){ return active },
    get onMap(){ return showMap },
    get mapTime(){ return age-fade },
    get opacity(){ return opacity*opacity*(3-2*opacity) }
  }
}
