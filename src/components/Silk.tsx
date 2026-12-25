import { useEffect, useRef } from 'react'

interface SilkProps {
  speed?: number
  scale?: number
  color?: string
  noiseIntensity?: number
  rotation?: number
  interactive?: boolean
  theme?: 'oled' | 'crystal'
  staticOnly?: boolean
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
  if (!Number.isFinite(num)) return [0.06, 0.48, 0.54]
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255]
}

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform vec3 u_color;
uniform float u_scale;
uniform float u_noise;
uniform float u_rot;
uniform float u_crystal;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = (v_uv - 0.5) * vec2(aspect, 1.0);
  float c = cos(u_rot);
  float s = sin(u_rot);
  p = mat2(c, -s, s, c) * p * u_scale;
  p += (u_mouse - 0.5) * 0.14;

  float t = u_time * 0.16;

  // Domain-warped organic sculptural waves (rich contours for strong border refraction)
  vec2 q = p;
  q.x += 0.24 * sin(p.y * 2.6 + t * 0.9);
  q.y += 0.22 * cos(p.x * 2.4 - t * 0.7);

  float bandA = 0.5 + 0.5 * sin(q.x * 3.1 + q.y * 2.2 + t);
  float bandB = 0.5 + 0.5 * cos(q.x * 2.1 - q.y * 3.4 - t * 0.8);

  // Soft spatial color regions matching vibrant Emerald + Cobalt + Pearl + Charcoal sculptural fields
  float blobGreen = smoothstep(0.68, 0.08, length(q - vec2(-0.28 + 0.08 * sin(t * 0.6), -0.14 + 0.06 * cos(t * 0.5))));
  float blobBlue  = smoothstep(0.76, 0.10, length(q - vec2(0.26 + 0.07 * cos(t * 0.5), 0.12 - 0.07 * sin(t * 0.4))));
  float blobRose  = smoothstep(0.56, 0.08, length(q - vec2(-0.08 * cos(t * 0.4), 0.36)));
  float blobPearl = smoothstep(0.60, 0.12, length(q - vec2(0.08, -0.02))) * smoothstep(0.28, 0.86, bandA);

  vec3 baseDark   = mix(vec3(0.015, 0.022, 0.036), vec3(0.045, 0.105, 0.165), u_crystal);
  vec3 emeraldCol = mix(vec3(0.05, 0.56, 0.32), vec3(0.10, 0.78, 0.46), u_crystal);
  vec3 cobaltCol  = mix(vec3(0.05, 0.30, 0.78), vec3(0.10, 0.48, 0.96), u_crystal);
  vec3 pearlCol   = mix(vec3(0.52, 0.58, 0.68), vec3(0.84, 0.90, 0.97), u_crystal);
  vec3 roseCol    = mix(vec3(0.56, 0.12, 0.24), vec3(0.82, 0.22, 0.38), u_crystal);

  // Sharp sculptural ridge between bright fluid folds and obsidian/sapphire troughs
  float fold = smoothstep(0.24, 0.82, bandA * 0.62 + bandB * 0.38);
  vec3 col = mix(baseDark, baseDark * 1.65 + u_color * 0.28, fold);

  col = mix(col, emeraldCol, blobGreen * (0.58 + 0.36 * u_crystal));
  col = mix(col, cobaltCol,  blobBlue  * (0.60 + 0.34 * u_crystal));
  col = mix(col, roseCol,    blobRose  * (0.34 + 0.22 * u_crystal));
  col = mix(col, pearlCol,   blobPearl * (0.52 + 0.34 * u_crystal));

  // Crisp glossy wave ribbon across center so centered widgets visibly bend & disperse colors
  float ribbon = exp(-pow((q.y + 0.22 * sin(q.x * 3.0 + t * 0.7)) * 4.4, 2.0));
  vec3 ribbonCol = mix(emeraldCol, cobaltCol, smoothstep(-0.35, 0.35, q.x));
  col = mix(col, mix(ribbonCol, pearlCol, 0.32), ribbon * (0.55 + 0.25 * u_crystal));

  // Keep OLED black troughs deep while ensuring sculpted luminous bands cross card borders for clear refraction
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  float darkTrough = smoothstep(0.46, 0.10, bandA * bandB * 1.48);
  col = mix(col, vec3(0.015, 0.024, 0.040), darkTrough * (1.0 - u_crystal * 0.72) * (1.0 - lum * 0.42));

  float grain = (hash(gl_FragCoord.xy) - 0.5) * 0.014 * u_noise;
  col = clamp(col + grain, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`

export default function Silk({
  speed = 3,
  scale = 1,
  color = '#0b5b6b',
  noiseIntensity = 1.0,
  rotation = 0,
  interactive = false,
  theme = 'oled',
  staticOnly = false,
}: SilkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const mouseRef = useRef<[number, number]>([0.5, 0.5])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', {
      antialias: false,
      depth: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'low-power',
    })
    if (!gl) return

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh)
        return null
      }
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return

    const prog = gl.createProgram()
    if (!prog) return
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

    const locPos = gl.getAttribLocation(prog, 'a_pos')
    gl.enableVertexAttribArray(locPos)
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0)

    const uTime = gl.getUniformLocation(prog, 'u_time')
    const uRes = gl.getUniformLocation(prog, 'u_res')
    const uMouse = gl.getUniformLocation(prog, 'u_mouse')
    const uColor = gl.getUniformLocation(prog, 'u_color')
    const uScale = gl.getUniformLocation(prog, 'u_scale')
    const uNoise = gl.getUniformLocation(prog, 'u_noise')
    const uRot = gl.getUniformLocation(prog, 'u_rot')
    const uCrystal = gl.getUniformLocation(prog, 'u_crystal')

    const [r, g, b] = hexToRgb(color)
    const reduce = staticOnly || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const start = performance.now()

    const drawFrame = (now: number) => {
      const elapsed = reduce ? 1.8 : ((now - start) / 1000) * speed
      gl.uniform1f(uTime, elapsed)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform2f(uMouse, mouseRef.current[0], mouseRef.current[1])
      gl.uniform3f(uColor, r, g, b)
      gl.uniform1f(uScale, scale)
      gl.uniform1f(uNoise, noiseIntensity)
      gl.uniform1f(uRot, rotation)
      gl.uniform1f(uCrystal, theme === 'crystal' ? 1.0 : 0.0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = Math.max(1, Math.floor(window.innerWidth * dpr * 0.7))
      const h = Math.max(1, Math.floor(window.innerHeight * dpr * 0.7))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
        drawFrame(performance.now())
      }
    }
    resize()
    window.addEventListener('resize', resize)

    const onMove = (e: PointerEvent) => {
      if (!interactive || staticOnly) return
      mouseRef.current = [e.clientX / Math.max(1, window.innerWidth), 1 - e.clientY / Math.max(1, window.innerHeight)]
    }
    if (interactive && !staticOnly) window.addEventListener('pointermove', onMove, { passive: true })

    let raf = 0
    const render = (now: number) => {
      if (!document.hidden) {
        drawFrame(now)
      }
      if (!reduce) raf = window.requestAnimationFrame(render)
    }
    if (!reduce) raf = window.requestAnimationFrame(render)

    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      if (interactive && !staticOnly) window.removeEventListener('pointermove', onMove)
      gl.deleteBuffer(buf)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteProgram(prog)
    }
  }, [color, interactive, noiseIntensity, rotation, scale, speed, staticOnly, theme])

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      aria-hidden="true"
    />
  )
}
