/** The lit part of the moon around 0,0. `p`: 0 new, .5 full; seen from Vietnam, waxing light is on the right. */
export function moon(p: number, r: number) {
  const k = Math.cos(p * 2 * Math.PI) * r, wax = p < .5
  const out = `M0 ${-r}A${r} ${r} 0 0 ${wax ? 1 : 0} 0 ${r}`
  return `${out}A${Math.abs(k).toFixed(2)} ${r} 0 0 ${(k > 0) === wax ? 0 : 1} 0 ${-r}Z`
}
