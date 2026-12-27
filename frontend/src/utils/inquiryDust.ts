// The clipping edge and the grains share a release time in seconds.
// Each horizontal slice gets a different contour, from curls down to grit.
const defaultSweep = 2.35
const defaultDuration = 4.15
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
  float life = .62+1.14*seed;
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
  float curl = sin(start.y*.038+start.x*.015+age*3.) + .55*cos(start.x*.042-age*4.);
  vec2 drift = vec2(83.+155.*layer, -38.-112.*seed);
  vec2 eddy = vec2(cos(angle+age*2.+curl),sin(angle+age*2.+curl));
  vec2 displacement = drift*age*(.46+.54*age)
    + age*(vec2(28.*curl,50.*curl) + eddy*(12.+grain*85.))
    + vec2(0.,age*age*(layer*73.-24.));
  vec2 pos = box.xy+start+displacement*min(1.,box.z/520.);
  gl_Position = vec4(pos/screen*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  float flake = smoothstep(.966,1.,layer);
  gl_PointSize = max(1.,ratio*(.58+grain*.79+flake*2.65)*(1.-.55*t));
  turn = angle+age*(1.+seed*5.);

  vec3 ash = mix(vec3(.55,.48,.42),vec3(.23,.215,.25),dark);
  vec3 paper = mix(vec3(.10,.08,.09),vec3(.98,.95,.88),dark);
  vec3 gold = mix(vec3(.61,.42,.17),vec3(.91,.72,.41),dark);
  vec3 red = mix(vec3(.47,.04,.13),vec3(.91,.10,.20),dark);
  vec3 base = mix(ash,paper,ink);
  vec3 accent = hue<.13 ? red : (hue<.23 ? gold : (hue<.29 ? paper : ash));
  vec3 color = mix(base,accent,smoothstep(.0,.23,age));
  float alpha = smoothstep(0.,.045,age)*(1.-smoothstep(.16,1.,t));
  tint = vec4(color,alpha*min(.98,density*(.42+ink*.5+flake*.28)));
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
  color = vec4(tint.rgb,tint.a*(1.-smoothstep(.27,.58,d)));
}`

// Generate positions from the vertex index. There are no per-grain JS
// objects, simulation buffers or per-frame uploads.
function gpu(canvas: HTMLCanvasElement, card: HTMLElement, box: DOMRect, dark: boolean, ratio: number, sweep: number, cornerRadius: number) {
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
  const time = uniform('seconds')
  const grid = uniform('grid')
  const density = uniform('density')
  const area = box.width*box.height
  let count = Math.min(innerWidth<768 ? 240000 : 1048576, Math.ceil(area*3))
  let last = 0, slow = 0
  return {
    draw(seconds:number) {
      if (seconds-last>.045 && last>0 && ++slow>=5 && count>125000) {
        count = Math.floor(count*.6)
        slow = 0
      }
      last = seconds
      const cols = Math.ceil(Math.sqrt(count*box.width/box.height))
      const rows = Math.floor(count/cols)
      gl.uniform2f(grid,cols,rows)
      gl.uniform1f(density,Math.min(1.85,1.6*area/count))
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

function software(canvas: HTMLCanvasElement, box: DOMRect, dark: boolean, ratio:number, sweep:number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(ratio,ratio)
  const colors = dark ? ['#39363c','#62585b','#d92638','#d4af6a','#f4f3ef'] : ['#dacfc1','#afa397','#7b1427','#a27a37','#252127']
  const grains = Array.from({length:18000},()=>{
    const x=Math.random(), y=Math.random()
    return {x:box.left+x*box.width,y:box.top+y*box.height,born:sweep*(edge(y)+.56*(1-x)),
      vx:40+Math.random()*210,vy:-155+Math.random()*195,size:1+Math.random()*2,life:.65+Math.random()*1.08}
  })
  return {
    draw(seconds:number) {
      ctx.clearRect(0,0,innerWidth,innerHeight)
      grains.forEach((g,i)=>{
        const a=seconds-g.born
        if(a<0 || a>g.life) return
        ctx.globalAlpha=.86*(1-a/g.life)
        ctx.fillStyle=colors[i%10<6 ? 0 : i%5]
        ctx.fillRect(g.x+a*g.vx,g.y+a*(g.vy+32*Math.sin(a*3+g.y*.05)),g.size,g.size)
      })
    },
    dispose() { ctx.clearRect(0,0,innerWidth,innerHeight) }
  }
}

export interface DissolveOptions {
  sweep?: number;
  duration?: number;
  cornerRadius?: number;
  dismissOnResize?: boolean;
}

export function dissolve(card:HTMLElement, layer:HTMLElement, dark:boolean, finish:()=>void, options?:DissolveOptions) {
  const sweep = options?.sweep ?? defaultSweep
  const duration = options?.duration ?? defaultDuration
  const cornerRadius = options?.cornerRadius ?? 24
  const dismissOnResize = options?.dismissOnResize ?? true
  const box = card.getBoundingClientRect()
  const ratio = Math.min(devicePixelRatio||1,innerWidth<768 ? 1.5 : 2)
  const makeCanvas = () => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(innerWidth*ratio)
    canvas.height = Math.round(innerHeight*ratio)
    canvas.style.cssText = 'width:100%;height:100%;display:block'
    return canvas
  }
  let canvas = makeCanvas()
  let renderer
  try { renderer = gpu(canvas,card,box,dark,ratio,sweep,cornerRadius) } catch { /* use canvas fallback */ }
  if (!renderer) {
    canvas = makeCanvas()
    renderer = software(canvas,box,dark,ratio,sweep)
  }
  if (!renderer) { finish(); return }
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
