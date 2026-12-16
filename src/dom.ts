export function element<T extends HTMLElement=HTMLElement>(selector:string) {
  const node=document.querySelector<T>(selector)
  if(!node) throw new Error('Brak elementu '+selector)
  return node
}
