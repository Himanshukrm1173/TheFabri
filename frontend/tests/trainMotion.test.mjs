import test from 'node:test'
import assert from 'node:assert/strict'
import { trainTime, easeFrame } from '../src/utils/trainMotion.ts'

test('train scrubs in both directions on the 121 actual frames', () => {
  const duration = 121/24
  const times = Array.from({length:1001},(_,i)=>trainTime(i/1000,duration))
  assert.equal(new Set(times).size,121)
  assert.ok(times[0]>=0 && times.at(-1)<duration)
  assert.deepEqual(times, [...times].sort((a,b)=>a-b))
  assert.equal(trainTime(-.02,duration),times[0])
  assert.equal(trainTime(1.1,duration),times.at(-1))
})

test('train easing is consistent across refresh rates and settles exactly', () => {
  function run(hz,seconds) {
    let t=.78
    for(let i=0;i<hz*seconds;i++) t=easeFrame(t,0,.12,1000/hz)
    return t
  }
  for(const hz of [30,60,90,120]) {
    assert.ok(Math.abs(run(hz,.2)-run(60,.2))<1e-6)
    assert.equal(run(hz,2),0)
  }
})
