// A narrow cloth in local 3D coordinates. Integrate at a fixed rate so that
// pointer forces and damping are independent of the display refresh rate.
export function weave(columns: number, rows: number) {
  const stride = columns + 1
  const points = new Float32Array(stride * (rows + 1) * 3)
  const past = points.slice()
  const links: number[] = []
  const dx = 10 / columns, dy = .57 / rows
  function link(a: number, b: number, length: number, rigidity: number) {
    links.push(a, b, length, rigidity)
  }
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      const i = (y * stride + x) * 3
      points[i] = x * dx - 5
      points[i+1] = y * dy - .285
      if (x) link(i, i-3, dx, .88)
      if (y) link(i, i-stride*3, dy, .82)
      if (x && y) {
        link(i, i-3-stride*3, Math.hypot(dx,dy), .38)
        link(i-3, i-stride*3, Math.hypot(dx,dy), .38)
      }
      if (x > 1) link(i, i-6, dx*2, .29)
      if (y > 1) link(i, i-stride*6, dy*2, .24)
    }
  }
  past.set(points)
  const constraints = new Float32Array(links)
  let elapsed = 0
  function step(pointer: number, lift: number, travel: number, scroll: number) {
    elapsed += 1/60
    const t = elapsed + scroll
    for (let x = 0; x <= columns; x++) {
      const u = x/columns
      const base = 10*u-5
      const wave = Math.sin(11*u+t*.82)
      const twist = 13*u + t*.54 + .55*Math.sin(8*u-t*.79)
      const pull = Math.exp(-48*(u-pointer)**2)*lift
      const wind = .19*wave+.08*Math.sin(19*u-t)+travel*.11
      for (let y = 0; y <= rows; y++) {
        const i = (y*stride+x)*3
        const across = y*dy-.285
        const height = wind + Math.cos(twist)*across + pull
        const depth = Math.sin(twist)*across + .21*Math.cos(8*u-t*.57)
        if (x === 0 || x === columns) {
          points[i+1] = height
          points[i+2] = depth
          continue
        }
        const px = points[i], py = points[i+1], pz = points[i+2]
        points[i] += (px-past[i])*.91 + (base-px)*.08
        points[i+1] += (py-past[i+1])*.88 + (height-py)*.072 - .0014
        points[i+2] += (pz-past[i+2])*.91 + (depth-pz)*.08
        past[i] = px
        past[i+1] = py
        past[i+2] = pz
      }
    }
    // Structural, diagonal shear and two-hop bend constraints.
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < constraints.length; i += 4) {
        const a = constraints[i], b = constraints[i+1]
        const x = points[b]-points[a], y = points[b+1]-points[a+1], z = points[b+2]-points[a+2]
        const len = Math.sqrt(x*x+y*y+z*z) || .0001
        const correction = .5*constraints[i+3]*(1-constraints[i+2]/len)
        if (a % (stride*3) !== 0 && a % (stride*3) !== columns*3) {
          points[a] += x*correction
          points[a+1] += y*correction
          points[a+2] += z*correction
        }
        if (b % (stride*3) !== 0 && b % (stride*3) !== columns*3) {
          points[b] -= x*correction
          points[b+1] -= y*correction
          points[b+2] -= z*correction
        }
      }
    }
  }
  return { points, step }
}
