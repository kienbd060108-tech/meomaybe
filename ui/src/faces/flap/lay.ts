export interface Flap { ch: string; word: number }
/** Sets text on a grid of flaps: whole words per row, blanks up to the full width. Precomposed letters, one per flap. */
export function lay(text: string, cols: number, fill = false, rows = 1, end = false): Flap[][] {
  const out: Flap[][] = []
  let word = -1
  for (const para of text.normalize('NFC').toUpperCase().split('\n')) {
    let row: Flap[] = []
    for (const part of para.split(/\s+/).filter(Boolean)) {
      word++
      const cells = [...part].map(ch => ({ ch, word }))
      if (row.length && row.length + 1 + cells.length > cols) { out.push(row); row = [] }
      if (row.length) row.push({ ch: ' ', word })
      while (row.length + cells.length > cols) { row.push(...cells.splice(0, cols - row.length)); out.push(row); row = [] }
      row.push(...cells)
    }
    out.push(row)
  }
  while (out.length < rows) out.push([])
  const n = fill ? cols : Math.max(1, ...out.map(r => r.length))
  return out.map(r => { const pad = Array.from({ length: n - r.length }, () => ({ ch: ' ', word: -1 })); return end ? [...pad, ...r] : [...r, ...pad] })
}
