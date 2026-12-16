import { element } from './dom.ts'

const screen = element('#loading')
const retry = element('#retry')
const message = element('#loading strong')
retry.onclick = () => location.reload()
function offerRetry(text:string) {
  message.textContent=text
  retry.hidden=false
}
const slow=setTimeout(()=>offerRetry('Ładowanie trwa dłużej niż zwykle.'),12000)
function failed() {
  clearTimeout(slow)
  offerRetry('Nie udało się uruchomić gry.')
}
screen.addEventListener('stopped',()=>{
  clearTimeout(slow)
  screen.hidden=message.hidden=false
  offerRetry('Gra została przerwana.')
})
screen.addEventListener('ready',()=>{
  clearTimeout(slow)
  retry.hidden=message.hidden=screen.hidden=true
},{once:true})
const basket = element('#catcher')
const star = element('#falling')
let x = 50, y = 20, target = 42, score = 0, last = performance.now()
const held = new Set<string>()
const down = (e:KeyboardEvent) => held.add(e.code)
const up = (e:KeyboardEvent) => held.delete(e.code)
window.addEventListener('keydown',down)
window.addEventListener('keyup',up)
window.addEventListener('blur',()=>held.clear())
function frame(now:number) {
  if(screen.hidden) {
    held.clear()
    score=0
    last=now
    requestAnimationFrame(frame)
    return
  }
  const dt = Math.min(.1,(now-last)/1000)
  last = now
  const right = held.has('ArrowRight') || held.has('KeyD')
  const left = held.has('ArrowLeft') || held.has('KeyA')
  x = Math.max(4,Math.min(96,x+dt*70*(Number(right)-Number(left))))
  y += dt*60
  if(y>84) {
    if(Math.abs(x-target)*innerWidth<4500) element('#loading p').textContent='★ '+(++score)
    target = 10+Math.random()*80
    y = 10
  }
  basket.style.left = x+'%'
  star.style.left = target+'%'
  star.style.top = y+'%'
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// Keep the fallback playable while the WebGL bundle and its assets load.
import('./main.ts').catch(error=>{
  console.error(error)
  failed()
})
