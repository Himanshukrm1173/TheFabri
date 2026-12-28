import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate as settle} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
import {trainFrames,splitFrames} from '../src/utils/trainFrames.ts'

test('portrait scrubbing draws original frame numbers, reuses downloads and releases bitmaps', async t => {
  const original=globalThis.createImageBitmap
  t.after(()=>{if(original)globalThis.createImageBitmap=original;else delete globalThis.createImageBitmap})
  const urls=[], frames=[]
  let count=0
  const ids=new Map()
  for(let i=0;i<8;i++){
    const bytes=readFileSync(new URL('../public/studio/rail/f'+i+'.bin',import.meta.url))
    splitFrames(Uint8Array.from(bytes).buffer).forEach((blob,j)=>ids.set(blob.size,i*12+j))
  }
  t.mock.method(globalThis,'fetch',async url=>{
    urls.push(url)
    return {ok:true,arrayBuffer:async()=>Uint8Array.from(readFileSync(new URL('../public'+url,import.meta.url))).buffer}
  })
  globalThis.createImageBitmap=async blob=>{count++;return {id:ids.get(blob.size),close(){count--}}}
  const canvas={style:{},getContext:()=>({
    drawImage(image,x,y){frames.push(image.id)}
  })}
  let ready=0
  const player=trainFrames(canvas,()=>assert.fail('unexpected fallback'),()=>{
    assert.equal(canvas.style.visibility,'visible')
    assert.equal(frames.length,1)
    ready++
  })
  assert.equal(ready,0)
  const forward=Array.from({length:94},(_,i)=>93-i)
  const order=forward.concat(forward.slice(0,-1).reverse())
  for(const id of order){
    const position=(id+.25)/120
    player.draw(position)
    await settle()
    player.draw(position)
    assert.ok(count<=16)
  }
  assert.equal(ready,1)
  assert.deepEqual(frames,order)
  assert.equal(urls.length,8)
  player.dispose()
  assert.equal(count,0)
  assert.equal(canvas.style.visibility,'hidden')
})

test('an unavailable frame sheet switches to the video exactly once',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:false}))
  let failures=0
  const player=trainFrames({style:{},getContext:()=>({})},()=>failures++)
  await settle()
  player.draw(.3)
  assert.equal(failures,1)
})
