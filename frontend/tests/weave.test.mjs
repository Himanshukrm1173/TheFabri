// Run with node --experimental-strip-types --test tests/weave.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { weave } from '../src/utils/weave.ts'

for (const [columns, rows] of [[52, 6], [100, 10]]) {
  test(`cloth stays bounded at ${columns} × ${rows}`, () => {
    const { points, step } = weave(columns, rows)
    let depth = 0
    for (let i = 0; i < 720; i++) {
      step(.5 + .5*Math.sin(i/25), .3*Math.sin(i/13), Math.sin(i/40), i*.006)
      for (let j = 0; j < points.length; j += 3) {
        const x = points[j], y = points[j+1], z = points[j+2]
        assert.ok(Math.abs(x) <= 5.1 && Math.abs(y) < 1.1 && Math.abs(z) < 1)
        const col = (j/3) % (columns+1)
        if (col === 0) assert.equal(x, -5)
        if (col === columns) assert.equal(x, 5)
        depth = Math.max(depth, Math.abs(z))
      }
    }
    assert.ok(depth > .2)
  })
}

test('a pull changes the surface near the pointer and relaxes when released', () => {
  const baseline = weave(52, 6)
  const changed = weave(52, 6)
  const centerY = (53*3+26)*3+1
  for (let i = 0; i < 180; i++) {
    baseline.step(.5, 0, 0, 0)
    changed.step(.5, i < 30 ? .3 : 0, 0, 0)
    const difference = changed.points[centerY] - baseline.points[centerY]
    if (i === 29) assert.ok(difference > .1)
    if (i === 179) assert.ok(Math.abs(difference) < .01)
  }
})
