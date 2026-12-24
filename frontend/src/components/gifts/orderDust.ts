// Sample the printed words and coloured surfaces at their rendered positions.
// Never read field values or turn the contents of the order form into an image.
function inkMap(panel: HTMLElement, box: DOMRect) {
  const map = document.createElement('canvas')
  map.width = Math.ceil(box.width)
  map.height = Math.ceil(box.height)
  const ink = map.getContext('2d')
  if (!ink) return
  ink.translate(-box.left, -box.top)
  for (const surface of panel.querySelectorAll('.go-summary, .go-submit')) {
    const rect = surface.getBoundingClientRect()
    ink.fillStyle = getComputedStyle(surface).backgroundColor
    ink.fillRect(rect.left, rect.top, rect.width, rect.height)
  }
  const words = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  ink.textBaseline = 'middle'
  while (words.nextNode()) {
    const node = words.currentNode
    const parent = node.parentElement
    if (!parent || parent.closest('input, textarea') || !node.nodeValue?.trim()) continue
    const style = getComputedStyle(parent)
    ink.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ')
    ink.fillStyle = style.color
    for (const word of node.nodeValue.matchAll(/\S+/g)) {
      const start = word.index!
      range.setStart(node, start)
      range.setEnd(node, start + word[0].length)
      const rect = range.getBoundingClientRect()
      ink.fillText(word[0], rect.left, rect.top + rect.height / 2, rect.width)
    }
  }
  try {
    return ink.getImageData(0, 0, map.width, map.height)
  } catch {
    // Some privacy settings disable canvas readback. Use the paper palette.
    return
  }
}

export function dissolveGift(panel: HTMLElement, done: () => void) {
  // Escape may be pressed while the card is still tilting into place.
  panel.getAnimations().forEach(animation => animation.finish())
  const box = panel.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx || !box.width || !box.height) return
  const inks = inkMap(panel, box)
  const rim = 200
  const ratio = Math.min(window.devicePixelRatio || 1, 1.25)
  const width = box.width + rim + 40
  const height = box.height + rim + 40
  canvas.width = Math.ceil(width * ratio)
  canvas.height = Math.ceil(height * ratio)
  ctx.scale(ratio, ratio)
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, {
    position: 'absolute', left: '-40px', top: -rim + 'px',
    width: width + 'px', height: height + 'px', maxWidth: 'none', pointerEvents: 'none',
  })

  const random = Math.random
  const sweep = 710
  const paper = ['#fffbef', '#fffbef', '#fce0c3', '#ffc468', '#ffd0cd', '#dd5679']
  const count = Math.min(12600, Math.round(box.width * box.height / 25))
  const grains = Array.from({ length: count }, () => {
    const x = random() * box.width
    const y = random() * box.height
    const i = inks ? 4 * (Math.floor(y) * inks.width + Math.floor(x)) : 0
    const colour = inks && inks.data[i + 3] > 80
      ? `rgb(${inks.data[i]} ${inks.data[i + 1]} ${inks.data[i + 2]})`
      : paper[Math.floor(random() * paper.length)]
    // CSS "to bottom left" puts the top-left and bottom-right corners at 50%.
    const diagonal = (1 - x / box.width + y / box.height) / 2
    return {
      x: x + 40, y: y + rim, colour,
      start: (diagonal + .08) / 1.16 * sweep + (random() - .5) * 48,
      size: 1 + random() ** 2 * 4.8, life: 285 + random() * 165,
      dx: 30 + random() * 145, dy: 20 + random() * 155,
      curl: (random() - .5) * 75,
    }
  })

  const dialog = panel.parentElement!
  dialog.append(canvas)
  dialog.classList.add('go-dissolving')
  panel.inert = true
  const began = performance.now()
  let frame = 0
  const tick = (now: number) => {
    const elapsed = now - began
    if (elapsed >= 1120) {
      done()
      return
    }
    const edge = elapsed / sweep * 116 - 8
    const mask = `linear-gradient(to bottom left, transparent ${edge - 7}%, black ${edge + 7}%)`
    panel.style.maskImage = panel.style.webkitMaskImage = mask
    ctx.clearRect(0, 0, width, height)
    for (const g of grains) {
      const age = (elapsed - g.start) / g.life
      if (age < 0 || age > 1) continue
      const drift = age * (.6 + .4 * age)
      const curl = g.curl * age * (1 - age) * 3
      const size = g.size * (1 - age * .7)
      ctx.globalAlpha = Math.min(1, age * 15) * (1 - age ** 1.6)
      ctx.fillStyle = g.colour
      ctx.fillRect(g.x + g.dx * drift + curl, g.y - g.dy * age + curl, size, size)
    }
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    canvas.remove()
  }
}
