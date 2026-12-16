// Simulate the same amount of time for movement, contacts and attacks.
// Drop long stalls and keep individual steps small enough for platform edges.
export function advanceFrame(seconds:number,update:(dt:number)=>void) {
  const duration=Math.max(0,Math.min(.1,seconds))
  const steps=Math.max(1,Math.ceil(duration*50))
  for(let i=0;i<steps;i++) update(duration/steps)
}
