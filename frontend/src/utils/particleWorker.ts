import { Matrix4 } from 'three'
import { createMorphStructureTextures } from './particleStructures'

// Transfer the four unique arrays only once, even though the emblem repeats.
self.onmessage = ({data}: MessageEvent<{size:number, matrix:number[], mobile:boolean}>) => {
  const shapes = createMorphStructureTextures(data.size, new Matrix4().fromArray(data.matrix), data.mobile)
  const arrays = shapes.map(s => s.texture.image.data as unknown as Float32Array)
  self.postMessage(arrays, { transfer: [...new Set(arrays.map(a => a.buffer as ArrayBuffer))] })
}
