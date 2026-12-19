import { useEffect, useRef } from 'react'

export interface SilkProps {
  speed?: number
  scale?: number
  color?: string
  sheenColor?: string
  noiseIntensity?: number
  rotation?: number
  sheen?: number
  depth?: number
  glow?: number
  mouseInteraction?: boolean
  clickRipple?: boolean
  intro?: boolean
  ripple?: number
  wave?: number
  variation?: number
  interactionStrength?: number
  fade?: number
  lightMode?: boolean
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim()
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const n = parseInt(full, 16)
  if (!Number.isFinite(n)) return [0.32, 0.15, 1.0]
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const VERT_SHADER = `
attribute vec2 a_position;
varying vec2 vUv;
void main() {
  vUv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const FRAG_SHADER = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uColor;
uniform vec3 uSheenColor;
uniform float uSpeed;
uniform float uScale;
uniform float uRotation;
uniform float uSheen;
uniform float uDepth;
uniform float uGlow;
uniform float uNoiseIntensity;
uniform float uWave;
uniform float uVariation;
uniform float uFade;
uniform float uLightMode;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform float uInteractionStrength;
uniform vec3 uRipple; // xy = pos, z = age (0..1)
uniform float uRippleAmount;
uniform float uIntro;

const float E = 2.71828182845904523536;

float noise(vec2 texCoord) {
  float G = E;
  vec2 r = (G * sin(G * texCoord));
  return fract(r.x * r.y * (1.0 + texCoord.x));
}

vec2 rotateUvs(vec2 uv, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  mat2 rot = mat2(c, -s, s, c);
  return rot * (uv - 0.5) + 0.5;
}

void main() {
  float rnd = noise(gl_FragCoord.xy);
  vec2 aspect = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);
  vec2 centered = (vUv - 0.5) * aspect + 0.5;

  vec2 uv = rotateUvs(centered * uScale, uRotation);

  // Subtle mouse warp
  if (uMouseActive > 0.01) {
    vec2 mUv = ((uMouse - 0.5) * aspect + 0.5) * uScale;
    vec2 diff = uv - mUv;
    float d = length(diff);
    float pull = exp(-d * 3.8) * 0.14 * uMouseActive * uInteractionStrength;
    uv += normalize(diff + 0.0001) * pull;
  }

  // Click ripple
  float rip = 0.0;
  if (uRipple.z > 0.0 && uRipple.z < 1.0) {
    vec2 rUv = ((uRipple.xy - 0.5) * aspect + 0.5) * uScale;
    float dist = length(uv - rUv);
    float waveFront = uRipple.z * 1.8;
    float ring = sin((dist - waveFront) * 28.0) * exp(-abs(dist - waveFront) * 9.0) * (1.0 - uRipple.z);
    rip = ring * 0.18 * uRippleAmount;
    uv += normalize(uv - rUv + 0.0001) * rip * 0.25;
  }

  vec2 tex = uv * uScale;
  float tOffset = uSpeed * uTime * 0.18;

  tex.y += 0.03 * uWave * sin(8.0 * tex.x - tOffset + uVariation);

  float pattern = 0.6 + 0.4 * sin(
    5.0 * (
      tex.x + tex.y +
      cos(3.0 * tex.x + 5.0 * tex.y) +
      0.02 * tOffset
    ) +
    sin(20.0 * (tex.x + tex.y - 0.1 * tOffset))
  );

  // Add second harmonic for silky depth
  float depthWave = 0.5 + 0.5 * sin(
    3.5 * tex.x - 2.6 * tex.y + tOffset * 0.7 +
    1.8 * cos(2.4 * tex.y + tOffset * 0.4)
  );
  float silk = mix(pattern, pattern * (0.65 + 0.55 * depthWave), uDepth);
  float sheenMask = pow(clamp(silk, 0.0, 1.0), 3.6) * uSheen;

  vec3 base = uColor * (0.28 + 0.85 * silk);
  vec3 col = base + uSheenColor * sheenMask * 0.42;

  // Soft atmospheric glow near upper center
  float g = exp(-length((vUv - vec2(0.45, 0.35)) * vec2(1.2, 1.5)) * 1.8);
  col += uColor * g * uGlow * 0.55;

  // Darken edges slightly for legibility of glass cards
  float vig = smoothstep(1.15, 0.2, length((vUv - 0.5) * vec2(1.15, 1.05)));
  col *= mix(0.52, 1.0, vig);

  // Apply click ripple highlight
  col += uSheenColor * max(0.0, rip) * 1.2;

  // Fine film grain to avoid banding
  col -= (rnd / 15.0) * uNoiseIntensity * 0.55;

  // Optional fade / lightMode
  col *= (1.0 - clamp(uFade, 0.0, 1.0));
  if (uLightMode > 0.5) {
    col = mix(vec3(0.95), col, 0.35);
  }

  // Smooth intro fade-in
  col *= clamp(uIntro, 0.0, 1.0);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

export default function Silk({
  speed = 4,
  scale = 1.1,
  color = '#5227FF',
  sheenColor = '#ffffff',
  noiseIntensity = 1.2,
  rotation = 0,
  sheen = 0.55,
  depth = 0.5,
  glow = 0.35,
  mouseInteraction = true,
  clickRipple = true,
  intro = true,
  ripple = 1,
  wave = 1,
  variation = 0,
  interactionStrength = 1,
  fade = 0,
  lightMode = false,
}: SilkProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const propsRef = useRef({
    speed,
    scale,
    color,
    sheenColor,
    noiseIntensity,
    rotation,
    sheen,
    depth,
    glow,
    mouseInteraction,
    clickRipple,
    intro,
    ripple,
    wave,
    variation,
    interactionStrength,
    fade,
    lightMode,
  })
  propsRef.current = {
    speed,
    scale,
    color,
    sheenColor,
    noiseIntensity,
    rotation,
    sheen,
    depth,
    glow,
    mouseInteraction,
    clickRipple,
    intro,
    ripple,
    wave,
    variation,
    interactionStrength,
    fade,
    lightMode,
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' })
    if (!gl) return

    const compile = (type: number, source: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, source)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh)
        return null
      }
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, VERT_SHADER)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SHADER)
    if (!vs || !fs) return

    const program = gl.createProgram()
    if (!program) return
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )
    const posLoc = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(posLoc)
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

    const u = {
      time: gl.getUniformLocation(program, 'uTime'),
      res: gl.getUniformLocation(program, 'uResolution'),
      color: gl.getUniformLocation(program, 'uColor'),
      sheenColor: gl.getUniformLocation(program, 'uSheenColor'),
      speed: gl.getUniformLocation(program, 'uSpeed'),
      scale: gl.getUniformLocation(program, 'uScale'),
      rotation: gl.getUniformLocation(program, 'uRotation'),
      sheen: gl.getUniformLocation(program, 'uSheen'),
      depth: gl.getUniformLocation(program, 'uDepth'),
      glow: gl.getUniformLocation(program, 'uGlow'),
      noiseIntensity: gl.getUniformLocation(program, 'uNoiseIntensity'),
      wave: gl.getUniformLocation(program, 'uWave'),
      variation: gl.getUniformLocation(program, 'uVariation'),
      fade: gl.getUniformLocation(program, 'uFade'),
      lightMode: gl.getUniformLocation(program, 'uLightMode'),
      mouse: gl.getUniformLocation(program, 'uMouse'),
      mouseActive: gl.getUniformLocation(program, 'uMouseActive'),
      interactionStrength: gl.getUniformLocation(program, 'uInteractionStrength'),
      ripple: gl.getUniformLocation(program, 'uRipple'),
      rippleAmount: gl.getUniformLocation(program, 'uRippleAmount'),
      intro: gl.getUniformLocation(program, 'uIntro'),
    }

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: 0, tActive: 0 }
    const ripState = { x: 0.5, y: 0.5, age: 2.0 }
    const startTime = performance.now()
    let introVal = propsRef.current.intro ? 0.0 : 1.0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr))
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
    }
    resize()

    const onMove = (e: PointerEvent) => {
      if (!propsRef.current.mouseInteraction) return
      mouse.tx = e.clientX / Math.max(1, window.innerWidth)
      mouse.ty = 1.0 - e.clientY / Math.max(1, window.innerHeight)
      mouse.tActive = 1
    }
    const onLeave = () => {
      mouse.tActive = 0
    }
    const onClick = (e: PointerEvent) => {
      if (!propsRef.current.clickRipple) return
      ripState.x = e.clientX / Math.max(1, window.innerWidth)
      ripState.y = 1.0 - e.clientY / Math.max(1, window.innerHeight)
      ripState.age = 0.0
    }

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onClick, { passive: true })

    let raf = 0
    let last = performance.now()
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const p = propsRef.current

      mouse.x += (mouse.tx - mouse.x) * 0.08
      mouse.y += (mouse.ty - mouse.y) * 0.08
      mouse.active += ((p.mouseInteraction ? mouse.tActive : 0) - mouse.active) * 0.06
      if (ripState.age < 1.0) ripState.age += dt * 0.65
      introVal = Math.min(1.0, introVal + (p.intro ? dt * 1.4 : 1.0))

      const [cr, cg, cb] = hexToRgb(p.color)
      const [sr, sg, sb] = hexToRgb(p.sheenColor)

      gl.uniform1f(u.time, (now - startTime) / 1000)
      gl.uniform2f(u.res, canvas.width, canvas.height)
      gl.uniform3f(u.color, cr, cg, cb)
      gl.uniform3f(u.sheenColor, sr, sg, sb)
      gl.uniform1f(u.speed, p.speed)
      gl.uniform1f(u.scale, p.scale)
      gl.uniform1f(u.rotation, p.rotation)
      gl.uniform1f(u.sheen, p.sheen)
      gl.uniform1f(u.depth, p.depth)
      gl.uniform1f(u.glow, p.glow)
      gl.uniform1f(u.noiseIntensity, p.noiseIntensity)
      gl.uniform1f(u.wave, p.wave)
      gl.uniform1f(u.variation, p.variation)
      gl.uniform1f(u.fade, p.fade)
      gl.uniform1f(u.lightMode, p.lightMode ? 1 : 0)
      gl.uniform2f(u.mouse, mouse.x, mouse.y)
      gl.uniform1f(u.mouseActive, mouse.active)
      gl.uniform1f(u.interactionStrength, p.interactionStrength)
      gl.uniform3f(u.ripple, ripState.x, ripState.y, ripState.age)
      gl.uniform1f(u.rippleAmount, p.ripple)
      gl.uniform1f(u.intro, introVal)

      gl.drawArrays(gl.TRIANGLES, 0, 6)
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onClick)
      gl.deleteBuffer(buf)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [])

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '100%' }}
        aria-hidden="true"
      />
    </div>
  )
}
