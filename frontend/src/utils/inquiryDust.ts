// The two dark hero scenes use different lighting. Keep the same swatches
// for WebGL and Canvas so a device fallback preserves the active scene.
const palettes = {
  cinema:  { shadow:'#514648', mid:'#a49386', light:'#f7f2eb', accent:'#d92638', highlight:'#d4af6a' },
  glass:   { shadow:'#34383e', mid:'#929da5', light:'#eaece9', accent:'#7b1427', highlight:'#ffffff' },
  portrait:{ shadow:'#40414a', mid:'#b4b5bd', light:'#ebe7df', accent:'#d92638', highlight:'#ffffff' },
} as const
export type SnapScene = keyof typeof palettes
type Palette = typeof palettes[SnapScene]

// The clipping edge and the grains share a release time in seconds.
// Each horizontal slice gets a different contour, from curls down to grit.
const defaultSweep = 2.05
const defaultDuration = 3.55
const slices = 192
function edge(y: number) {
  return .09 + .34*y + .034*Math.sin(y*19) + .021*Math.sin(y*43)
    + .012*Math.cos(y*101) + .009*Math.sin(y*291) + .005*Math.cos(y*535)
}

function erode(card: HTMLElement, seconds: number, sweep: number) {
  const border = ['0 0']
  for (let i=0; i<=slices; i++) {
    const y = i/slices
    const x = 1 + (edge(y) - seconds/sweep)/.56
    border.push(`${Math.max(0,Math.min(100,x*100)).toFixed(2)}% ${(y*100).toFixed(2)}%`)
  }
  border.push('0 100%')
  card.style.clipPath = 'polygon(' + border.join(',') + ')'
}

// Trace the visible form details for brighter grains along glyphs and edges.
// Only static labels are traced. Never copy the visitor's input values.
function detailMap(card: HTMLElement, box: DOMRect) {
  const map = document.createElement('canvas')
  map.width = Math.ceil(box.width)
  map.height = Math.ceil(box.height)
  const ctx = map.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#999'
  ctx.textBaseline = 'middle'
  for (const field of card.querySelectorAll('input,textarea,select,button,[data-dust-outline]')) {
    const rect = field.getBoundingClientRect()
    const radius = field.hasAttribute('data-dust-outline') ? Math.min(rect.width, rect.height) / 2 : 12
    ctx.beginPath()
    ctx.roundRect(rect.left-box.left,rect.top-box.top,rect.width,rect.height,radius)
    ctx.stroke()
  }
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  while (walker.nextNode()) {
    const node = walker.currentNode
    const parent = node.parentElement
    if (!parent || parent.closest('input,textarea,select,option,script,style') || !node.textContent?.trim()) continue
    const style = getComputedStyle(parent)
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    for (const word of node.textContent.matchAll(/\S+/g)) {
      const offset = word.index!
      range.setStart(node,offset)
      range.setEnd(node,offset+word[0].length)
      const rect = range.getBoundingClientRect()
      if (rect.width) ctx.fillText(word[0],rect.left-box.left,rect.top-box.top+rect.height/2,rect.width)
    }
  }
  return map
}

const vertex = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 box;
uniform vec2 screen, grid;
uniform float seconds, sweep, ratio, dark, density, cornerRadius;
uniform sampler2D details;
uniform bool themed;
uniform vec3 shadowTone, midTone, lightTone, accentTone, highlightTone;
out vec4 tint;
out float turn;

uint hash(uint n) {
  n ^= n >> 16u;
  n *= 0x7feb352du;
  n ^= n >> 15u;
  n *= 0x846ca68bu;
  return n ^ (n >> 16u);
}
float random(uint n) { return float(hash(n)) / 4294967296.; }

void main(){
  uint id = uint(gl_VertexID);
  vec2 uv = (vec2(id % uint(grid.x), id / uint(grid.x)) +
    vec2(random(id*7u),random(id*7u+1u)))/grid;
  float y = uv.y;
  float edge = .09+.34*y+.034*sin(y*19.)+.021*sin(y*43.)
    +.012*cos(y*101.)+.009*sin(y*291.)+.005*cos(y*535.);
  float grain = random(id*7u+2u);
  float age = seconds - sweep*(edge+.56*(1.-uv.x)) + .09*(grain-.4);
  float seed = random(id*7u+3u);
  float life = .94+.56*seed;
  vec2 start = uv*box.zw;
  vec2 corner = max(abs(start-box.zw*.5)-box.zw*.5+cornerRadius,vec2(0.));
  gl_Position = vec4(2.,2.,0.,1.);
  gl_PointSize = 1.;
  if(age<0. || age>life || (cornerRadius>0. && dot(corner,corner)>cornerRadius*cornerRadius)) return;

  float ink = textureLod(details,uv,0.).a;
  float layer = random(id*7u+4u);
  float angle = random(id*7u+5u)*6.283185;
  float hue = random(id*7u+6u);
  float t = age/life;
  // Neighbouring grains lift together. Smaller grains separate later as
  // they catch the current, while heavier flecks settle out underneath.
  float stream = sin(start.y*.032+start.x*.011+age*2.1)
               + .52*cos(start.x*.027-start.y*.013-age*2.7);
  vec2 wind = vec2(78.+68.*layer, -48.-60.*seed);
  vec2 eddy = vec2(cos(angle+age*2.+stream), sin(angle+age*2.+stream));
  vec2 displacement = wind*age*(.42+.45*age)
    + age*(vec2(26.,36.)*stream + eddy*(5.+42.*grain*t))
    + vec2(0.,age*age*(layer*56.-17.));
  vec2 pos = box.xy+start+displacement*min(1.,box.z/520.);
  gl_Position = vec4(pos/screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  float flake = smoothstep(.90,1.,layer);
  gl_PointSize = max(1.,ratio*(.87+grain*.88+flake*.74)*(1.-.48*t));
  turn = angle+age*(.8+seed*2.);

  vec3 surface = mix(vec3(.96,.94,.89),vec3(.105,.10,.12),dark);
  vec3 lettering = mix(vec3(.17,.14,.13),vec3(.96,.92,.84),dark);
  vec3 ash = mix(vec3(.23,.21,.20),vec3(.81,.75,.65),hue);
  if (themed) {
    // Keep the printed edges legible as the surface picks up the scene light.
    lettering = mix(shadowTone,lightTone,dark);
    ash = hue < .5 ? mix(shadowTone,midTone,hue*2.)
                   : mix(midTone,lightTone,(hue-.5)*2.);
    if (layer < .09) ash = accentTone;
    else if (layer > .86) ash = highlightTone;
  }
  vec3 color = mix(mix(surface,lettering,ink),ash,smoothstep(.0,.38,age));
  float alpha = smoothstep(0.,.035,age)*(1.-smoothstep(.26,1.,t));
  tint = vec4(color,alpha*min(.98,density*(.67+ink*.25+flake*.14)));
}`

const fragment = `#version 300 es
precision highp float;
in vec4 tint;
in float turn;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord-.5;
  float c = cos(turn), s = sin(turn);
  p = mat2(c,-s,s,c)*p;
  float d = abs(p.x)*.71+abs(p.y);
  color = vec4(tint.rgb,tint.a*(1.-smoothstep(.20,.56,d)));
}`

// Generate positions from the vertex index. There are no per-grain JS
// objects, simulation buffers or per-frame uploads.
function gpu(canvas: HTMLCanvasElement, card: HTMLElement, box: DOMRect, dark: boolean, ratio: number, sweep: number, cornerRadius: number, palette?: Palette) {
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false})
  if (!gl) return
  const program = gl.createProgram()!
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const uniform = (name:string) => gl.getUniformLocation(program,name)
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,detailMap(card,box))
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.uniform4f(uniform('box'),box.left,box.top,box.width,box.height)
  gl.uniform2f(uniform('screen'),innerWidth,innerHeight)
  gl.uniform1f(uniform('sweep'),sweep)
  gl.uniform1f(uniform('cornerRadius'),cornerRadius)
  gl.uniform1f(uniform('ratio'),ratio)
  gl.uniform1f(uniform('dark'),dark?1:0)
  gl.uniform1i(uniform('themed'),palette ? 1 : 0)
  if (palette) {
    for (const [name,hex] of Object.entries(palette)) {
      const rgb = parseInt(hex.slice(1),16)
      gl.uniform3f(uniform(name+'Tone'),(rgb>>16)/255,((rgb>>8)&255)/255,(rgb&255)/255)
    }
  }
  const time = uniform('seconds')
  const grid = uniform('grid')
  const density = uniform('density')
  const area = box.width*box.height
  // Keep the grid stable so particles never jump between frames.
  const count = Math.min(innerWidth<768 ? 190000 : 460000, Math.ceil(area*1.2))
  const cols = Math.ceil(Math.sqrt(count*box.width/box.height))
  const rows = Math.max(1,Math.floor(count/cols))
  gl.uniform2f(grid,cols,rows)
  gl.uniform1f(density,Math.min(1.65,1.55*area/count))
  return {
    draw(seconds:number) {
      gl.uniform1f(time,seconds)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.POINTS,0,cols*rows)
    },
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

function software(canvas: HTMLCanvasElement, box: DOMRect, dark: boolean, ratio:number, sweep:number, palette?: Palette) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(ratio,ratio)
  const colors = dark ? ['#645f5b','#84786e','#a49986','#b5a892','#f4f3ef'] : ['#dacfc1','#afa397','#b6a18f','#796d63','#554e49']
  const tones = palette && [
    palette.shadow,palette.mid,palette.light,palette.mid,palette.shadow,palette.light,
    palette.mid,palette.accent,palette.highlight,palette.mid,palette.highlight,palette.light,
  ]
  const grains = Array.from({length:innerWidth<768 ? 19500 : 36000},()=>{
    const x=Math.random(), y=Math.random()
    return {x:box.left+x*box.width,y:box.top+y*box.height,born:sweep*(edge(y)+.56*(1-x)),
      vx:45+Math.random()*84,vy:-104+Math.random()*110,size:.8+Math.random()*1.4,life:.94+Math.random()*.56}
  })
  return {
    draw(seconds:number) {
      ctx.clearRect(0,0,innerWidth,innerHeight)
      grains.forEach((g,i)=>{
        const a=seconds-g.born
        if(a<0 || a>g.life) return
        const t=a/g.life
        ctx.globalAlpha=.9*Math.min(1,a*28)*(1-t*t*(3-2*t))
        ctx.fillStyle=tones ? tones[i%tones.length] : colors[i%10<6 ? 0 : i%5]
        const stream = Math.sin(a*2.1+g.y*.032+g.x*.011)
        const drift = a*(.42+.45*a)
        const size = g.size*(1-.45*t)
        ctx.fillRect(g.x+drift*g.vx+a*26*stream,g.y+drift*g.vy+a*36*stream,size,size)
      })
    },
    dispose() { ctx.clearRect(0,0,innerWidth,innerHeight) }
  }
}

export interface DissolveOptions {
  scene?: SnapScene;
  sweep?: number;
  duration?: number;
  cornerRadius?: number;
  dismissOnResize?: boolean;
}

export function dissolve(card:HTMLElement, layer:HTMLElement, dark:boolean, finish:()=>void, options?:DissolveOptions) {
  const palette = options?.scene && palettes[options.scene]
  const sweep = options?.sweep ?? defaultSweep
  const duration = options?.duration ?? defaultDuration
  const cornerRadius = options?.cornerRadius ?? 24
  const dismissOnResize = options?.dismissOnResize ?? true
  const box = card.getBoundingClientRect()
  if (!box.width || !box.height) return
  const ratio = Math.min(devicePixelRatio||1,innerWidth<768 ? 1.5 : 2)
  const makeCanvas = () => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(innerWidth*ratio)
    canvas.height = Math.round(innerHeight*ratio)
    canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:50'
    canvas.setAttribute('aria-hidden','true')
    return canvas
  }
  let canvas = makeCanvas()
  let renderer
  try { renderer = gpu(canvas,card,box,dark,ratio,sweep,cornerRadius,palette) } catch { /* use canvas fallback */ }
  if (!renderer) {
    canvas = makeCanvas()
    renderer = software(canvas,box,dark,ratio,sweep,palette)
  }
  if (!renderer) return
  const dust = renderer
  layer.append(canvas)
  let frame = 0
  const start = performance.now()
  const draw = (now:number) => {
    const seconds = Math.max(0,(now-start)/1000)
    if (seconds>=duration) { finish(); return }
    erode(card,seconds,sweep)
    dust.draw(seconds)
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  if (dismissOnResize) window.addEventListener('resize',finish)
  return () => {
    if (dismissOnResize) window.removeEventListener('resize',finish)
    cancelAnimationFrame(frame)
    dust.dispose()
    canvas.remove()
  }
}
