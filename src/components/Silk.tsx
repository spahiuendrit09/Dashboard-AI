import { useEffect, useRef } from 'react'

interface SilkProps {
  speed?: number
  scale?: number
  color?: string
  noiseIntensity?: number
  rotation?: number
  interactive?: boolean
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
  if (!Number.isFinite(num)) return [0.32, 0.15, 1.0]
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

float noise(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = v_uv;
  vec2 centered = uv - 0.5;
  float c = cos(u_rot);
  float s = sin(u_rot);
  uv = mat2(c, -s, s, c) * centered * u_scale + 0.5;

  uv += (u_mouse - 0.5) * 0.12;

  float t = u_time * 0.14;
  float n = noise(gl_FragCoord.xy * 0.6) * 0.03 * u_noise;

  float wave = 0.0;
  wave += sin(uv.x * 4.5 + t + sin(uv.y * 3.1 - t * 0.8)) * 0.45;
  wave += cos(uv.y * 5.2 - t * 1.1 + sin(uv.x * 2.8 + t * 0.5)) * 0.35;
  wave = 0.5 + 0.5 * sin(wave * 2.4 + uv.x * 2.0 - uv.y * 1.5);

  float rim = pow(clamp(wave, 0.0, 1.0), 1.8);
  vec3 deep = u_color * 0.14 + vec3(0.02, 0.015, 0.06);
  vec3 mid = u_color * 0.62 + vec3(0.08, 0.06, 0.18);
  vec3 hi = mix(u_color, vec3(0.75, 0.86, 1.0), 0.35);

  vec3 col = mix(deep, mid, smoothstep(0.1, 0.72, wave));
  col = mix(col, hi, rim * 0.48);
  col += n - 0.015 * u_noise;
  gl_FragColor = vec4(col, 1.0);
}
`

export default function Silk({
  speed = 3,
  scale = 1,
  color = '#5227ff',
  noiseIntensity = 1.2,
  rotation = 0,
  interactive = false,
}: SilkProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const mouseRef = useRef<[number, number]>([0.5, 0.5])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: false, powerPreference: 'low-power' })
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

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = Math.max(1, Math.floor(window.innerWidth * dpr * 0.7))
      const h = Math.max(1, Math.floor(window.innerHeight * dpr * 0.7))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
    }
    resize()
    window.addEventListener('resize', resize)

    const onMove = (e: PointerEvent) => {
      if (!interactive) return
      mouseRef.current = [e.clientX / Math.max(1, window.innerWidth), 1 - e.clientY / Math.max(1, window.innerHeight)]
    }
    if (interactive) window.addEventListener('pointermove', onMove, { passive: true })

    const [r, g, b] = hexToRgb(color)
    let raf = 0
    const start = performance.now()
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches

    const render = (now: number) => {
      if (document.hidden) {
        raf = window.requestAnimationFrame(render)
        return
      }
      const elapsed = ((now - start) / 1000) * speed
      gl.uniform1f(uTime, reduce ? 0 : elapsed)
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform2f(uMouse, mouseRef.current[0], mouseRef.current[1])
      gl.uniform3f(uColor, r, g, b)
      gl.uniform1f(uScale, scale)
      gl.uniform1f(uNoise, noiseIntensity)
      gl.uniform1f(uRot, rotation)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (!reduce) raf = window.requestAnimationFrame(render)
    }
    raf = window.requestAnimationFrame(render)

    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      if (interactive) window.removeEventListener('pointermove', onMove)
      gl.deleteBuffer(buf)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteProgram(prog)
    }
  }, [color, interactive, noiseIntensity, rotation, scale, speed])

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      aria-hidden="true"
    />
  )
}
