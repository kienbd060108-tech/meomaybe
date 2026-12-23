const KEEP = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'UL', 'OL', 'LI', 'DIV', 'P', 'BR', 'IMG', 'INPUT'])
/** Only plain formatting, tick boxes and our own saved pictures survive: a set someone else made may carry a note too. */
export function clean(html: string, picture: (src: string) => string | null): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  for (const el of [...doc.body.querySelectorAll('*')].reverse()) {
    if (!KEEP.has(el.tagName)) { if (['SCRIPT', 'STYLE', 'TEMPLATE', 'IFRAME', 'OBJECT', 'SVG', 'svg'].includes(el.tagName)) el.remove(); else el.replaceWith(...el.childNodes); continue }
    const src = el.tagName === 'IMG' ? picture(el.getAttribute('src') ?? '') : null, tick = el.tagName === 'INPUT', on = el.hasAttribute('checked')
    if (el.tagName === 'IMG' && !src) { el.remove(); continue }
    for (const a of [...el.attributes]) el.removeAttribute(a.name)
    if (src) el.setAttribute('src', src)
    if (tick) { el.setAttribute('type', 'checkbox'); if (on) el.setAttribute('checked', '') }
  }
  return doc.body.innerHTML
}
