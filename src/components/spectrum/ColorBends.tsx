'use client'

import { useEffect, useRef } from 'react'
import './ColorBends.css'

const MAX_COLORS = 8

const frag = `
#define MAX_COLORS ${MAX_COLORS}

uniform vec2 uCanvas;
uniform float uTime;
uniform float uSpeed;
uniform vec2 uRot;
uniform int uColorCount;
uniform vec3 uColors[MAX_COLORS];
uniform int uTransparent;
uniform float uScale;
uniform float uFrequency;
uniform float uWarpStrength;
uniform vec2 uPointer; // in NDC [-1,1]
uniform float uMouseInfluence;
uniform float uParallax;
uniform float uNoise;
varying vec2 vUv;

void main() {
  float t = uTime * uSpeed;
  vec2 p = vUv * 2.0 - 1.0;
  p += uPointer * uParallax * 0.08;
  vec2 rp = vec2(p.x * uRot.x - p.y * uRot.y, p.x * uRot.y + p.y * uRot.x);
  vec2 q = vec2(rp.x * (uCanvas.x / uCanvas.y), rp.y);
  q /= max(uScale, 0.0001);
  q /= 0.5 + 0.15 * dot(q, q);
  q += 0.15 * cos(t);
  vec2 toward = (uPointer - rp);
  q += toward * uMouseInfluence * 0.15;
  
  vec3 col = vec3(0.0);
  float a = 1.0;
  
  if (uColorCount > 0) {
    vec2 s = q;
    vec3 sumCol = vec3(0.0);
    float totalWeight = 0.0;
    
    for (int i = 0; i < MAX_COLORS; ++i) {
      if (i >= uColorCount) break;
      
      // Create smooth gradient offset for each color
      float offset = float(i) * 0.02;
      vec2 sOffset = s - vec2(offset, offset * 0.7);
      
      // Generate smooth wave pattern
      vec2 r = sin(1.2 * (sOffset.yx * uFrequency) + 1.8 * cos(sOffset * uFrequency));
      
      // Calculate base magnitude with smoother falloff
      float baseMag = length(r + sin(4.0 * r.y * uFrequency - 2.5 * t + float(i) * 0.5) / 5.0);
      
      // Apply warp with smoother blending
      float kBelow = clamp(uWarpStrength, 0.0, 1.0);
      float kMix = pow(kBelow, 0.4);
      float gain = 1.0 + max(uWarpStrength - 1.0, 0.0) * 0.5;
      
      vec2 disp = (r - sOffset) * kBelow;
      vec2 warped = sOffset + disp * gain;
      float warpMag = length(warped + sin(4.0 * warped.y * uFrequency - 2.5 * t + float(i) * 0.5) / 5.0);
      
      float m = mix(baseMag, warpMag, kMix);
      
      // Smoother weight calculation with better blending
      float w = 1.0 - exp(-4.0 / exp(5.0 * m));
      w = pow(w, 0.85); // Soften the intensity
      
      // Add color with smooth blending
      sumCol += uColors[i] * w;
      totalWeight += w;
    }
    
    // Normalize and smooth the final color
    if (totalWeight > 0.001) {
      col = sumCol / totalWeight;
    }
    col = pow(col, vec3(0.95)); // Slight gamma correction for softer look
    col = clamp(col, 0.0, 1.0);
    a = uTransparent > 0 ? min(totalWeight * 1.2, 1.0) : 1.0;
  } else {
    // Fallback to RGB spectrum
    vec2 s = q;
    for (int k = 0; k < 3; ++k) {
      s -= 0.01;
      vec2 r = sin(1.2 * (s.yx * uFrequency) + 1.8 * cos(s * uFrequency));
      float m0 = length(r + sin(4.0 * r.y * uFrequency - 2.5 * t + float(k) * 0.5) / 5.0);
      float kBelow = clamp(uWarpStrength, 0.0, 1.0);
      float kMix = pow(kBelow, 0.4);
      float gain = 1.0 + max(uWarpStrength - 1.0, 0.0) * 0.5;
      vec2 disp = (r - s) * kBelow;
      vec2 warped = s + disp * gain;
      float m1 = length(warped + sin(4.0 * warped.y * uFrequency - 2.5 * t + float(k) * 0.5) / 5.0);
      float m = mix(m0, m1, kMix);
      float w = 1.0 - exp(-4.0 / exp(5.0 * m));
      col[k] = pow(w, 0.85);
    }
    a = uTransparent > 0 ? max(max(col.r, col.g), col.b) : 1.0;
  }

  // Subtle noise for texture
  if (uNoise > 0.0001) {
    float n = fract(sin(dot(gl_FragCoord.xy + vec2(uTime * 0.5), vec2(12.9898, 78.233))) * 43758.5453123);
    col += (n - 0.5) * uNoise * 0.6; // Reduced noise intensity
    col = clamp(col, 0.0, 1.0);
  }

  vec3 rgb = (uTransparent > 0) ? col * a : col;
  gl_FragColor = vec4(rgb, a);
}
`

const vert = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`

interface ColorBendsProps {
  className?: string
  style?: React.CSSProperties
  rotation?: number
  speed?: number
  colors?: string[]
  transparent?: boolean
  autoRotate?: number
  scale?: number
  frequency?: number
  warpStrength?: number
  mouseInfluence?: number
  parallax?: number
  noise?: number
}

export default function ColorBends({
  className,
  style,
  rotation = 0,
  speed = 0.2,
  colors = [],
  transparent = true,
  autoRotate = 0,
  scale = 1,
  frequency = 1,
  warpStrength = 1,
  mouseInfluence = 1,
  parallax = 0.5,
  noise = 0.1
}: ColorBendsProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<any>(null)
  const rafRef = useRef<number | null>(null)
  const materialRef = useRef<any>(null)
  const resizeObserverRef = useRef<ResizeObserver | null>(null)
  const rotationRef = useRef(rotation)
  const autoRotateRef = useRef(autoRotate)
  const pointerTargetRef = useRef<any>({ x: 0, y: 0 })
  const pointerCurrentRef = useRef<any>({ x: 0, y: 0 })
  const pointerSmoothRef = useRef(8)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
                 (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    
    // Check WebGL support before initializing
    let webglSupported = false
    try {
      const canvas = document.createElement('canvas')
      const gl = canvas.getContext('webgl') || canvas.getContext('webgl2') || canvas.getContext('experimental-webgl')
      webglSupported = !!gl
    } catch (e) {
      console.warn('WebGL check failed:', e)
      webglSupported = false
    }

    // Fallback gradient if WebGL not supported
    const applyFallback = () => {
      container.style.background = `linear-gradient(135deg, ${colors[0] || '#ff6b9d'}, ${colors[1] || '#c084fc'}, ${colors[2] || '#60a5fa'})`
      container.style.backgroundSize = '200% 200%'
      container.style.animation = 'gradient 15s ease infinite'
    }

    if (!webglSupported) {
      console.warn('WebGL not supported, using fallback gradient background')
      applyFallback()
      return
    }

    // Dynamic import Three.js with timeout for Safari
    let cleanup: (() => void) | null = null
    
    const initThree = async () => {
      let THREE: any = null
      try {
        THREE = await Promise.race([
          import('three'),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Three.js import timeout')), 3000))
        ]) as any
      } catch (error) {
        console.warn('Three.js import failed, using fallback:', error)
        applyFallback()
        return
      }

      if (!THREE) {
        applyFallback()
        return
      }

      let renderer: any = null
      let scene: any = null
      let camera: any = null
      let geometry: any = null
      let material: any = null
      
      try {
        scene = new THREE.Scene()
        camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
        geometry = new THREE.PlaneGeometry(2, 2)
        const uColorsArray = Array.from({ length: MAX_COLORS }, () => new THREE.Vector3(0, 0, 0))

        material = new THREE.ShaderMaterial({
          vertexShader: vert,
          fragmentShader: frag,
          uniforms: {
            uCanvas: { value: new THREE.Vector2(1, 1) },
            uTime: { value: 0 },
            uSpeed: { value: speed },
            uRot: { value: new THREE.Vector2(1, 0) },
            uColorCount: { value: 0 },
            uColors: { value: uColorsArray },
            uTransparent: { value: transparent ? 1 : 0 },
            uScale: { value: scale },
            uFrequency: { value: frequency },
            uWarpStrength: { value: warpStrength },
            uPointer: { value: new THREE.Vector2(0, 0) },
            uMouseInfluence: { value: mouseInfluence },
            uParallax: { value: parallax },
            uNoise: { value: noise }
          },
          premultipliedAlpha: true,
          transparent: true
        })

        materialRef.current = material

        const mesh = new THREE.Mesh(geometry, material)
        scene.add(mesh)

        // Use lower power preference on iOS for better compatibility
        renderer = new THREE.WebGLRenderer({
          antialias: false,
          powerPreference: isIOS ? 'default' : 'high-performance',
          alpha: true,
          failIfMajorPerformanceCaveat: false
        })

        rendererRef.current = renderer
        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.setPixelRatio(typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, isIOS ? 1 : 2) : 1)
        renderer.setClearColor(0x000000, transparent ? 0 : 1)
        renderer.domElement.style.width = '100%'
        renderer.domElement.style.height = '100%'
        renderer.domElement.style.display = 'block'

        container.appendChild(renderer.domElement)

        const clock = new THREE.Clock()

        const handleResize = () => {
          if (!renderer || !material) return
          const w = container.clientWidth || 1
          const h = container.clientHeight || 1
          try {
            renderer.setSize(w, h, false)
            material.uniforms.uCanvas.value.set(w, h)
          } catch (error) {
            console.error('Resize error:', error)
          }
        }

        handleResize()

        if (typeof window !== 'undefined') {
          if ('ResizeObserver' in window) {
            const ro = new ResizeObserver(handleResize)
            ro.observe(container)
            resizeObserverRef.current = ro
          } else {
            (window as Window).addEventListener('resize', handleResize)
          }
        }

        const loop = () => {
          if (!renderer || !material) return
          
          try {
            const dt = clock.getDelta()
            const elapsed = clock.elapsedTime
            material.uniforms.uTime.value = elapsed

            const deg = (rotationRef.current % 360) + autoRotateRef.current * elapsed
            const rad = (deg * Math.PI) / 180
            const c = Math.cos(rad)
            const s = Math.sin(rad)
            material.uniforms.uRot.value.set(c, s)

            const cur = pointerCurrentRef.current
            const tgt = pointerTargetRef.current
            const amt = Math.min(1, dt * pointerSmoothRef.current)
            cur.x += (tgt.x - cur.x) * amt
            cur.y += (tgt.y - cur.y) * amt
            material.uniforms.uPointer.value.set(cur.x, cur.y)

            renderer.render(scene, camera)
            rafRef.current = requestAnimationFrame(loop)
          } catch (error) {
            console.error('Render loop error:', error)
            // Fallback to gradient on error
            if (renderer?.domElement && renderer.domElement.parentElement === container) {
              container.removeChild(renderer.domElement)
            }
            applyFallback()
          }
        }

        rafRef.current = requestAnimationFrame(loop)

        // Handle WebGL context loss
        const handleContextLost = (event: Event) => {
          event.preventDefault()
          console.warn('WebGL context lost, using fallback')
          if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current)
            rafRef.current = null
          }
          applyFallback()
        }

        const handleContextRestored = () => {
          console.log('WebGL context restored')
        }

        if (renderer.domElement) {
          renderer.domElement.addEventListener('webglcontextlost', handleContextLost)
          renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored)
        }

        cleanup = () => {
          if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
          if (resizeObserverRef.current) resizeObserverRef.current.disconnect()
          else if (typeof window !== 'undefined') window.removeEventListener('resize', handleResize)
          if (renderer?.domElement) {
            renderer.domElement.removeEventListener('webglcontextlost', handleContextLost)
            renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored)
          }
          if (geometry) geometry.dispose()
          if (material) material.dispose()
          if (renderer) {
            renderer.dispose()
            if (renderer.domElement && renderer.domElement.parentElement === container) {
              container.removeChild(renderer.domElement)
            }
          }
        }
      } catch (error) {
        console.error('Three.js initialization failed:', error)
        applyFallback()
      }
    }

    // Start initialization
    initThree()

    return () => {
      if (cleanup) cleanup()
    }
  }, [frequency, mouseInfluence, noise, parallax, scale, speed, transparent, warpStrength, colors])

  useEffect(() => {
    const material = materialRef.current
    const renderer = rendererRef.current
    if (!material) return

    rotationRef.current = rotation
    autoRotateRef.current = autoRotate
    material.uniforms.uSpeed.value = speed
    material.uniforms.uScale.value = scale
    material.uniforms.uFrequency.value = frequency
    material.uniforms.uWarpStrength.value = warpStrength
    material.uniforms.uMouseInfluence.value = mouseInfluence
    material.uniforms.uParallax.value = parallax
    material.uniforms.uNoise.value = noise

    const toVec3 = (hex: string) => {
      const h = hex.replace('#', '').trim()
      const v =
        h.length === 3
          ? [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
          : [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
      return { x: v[0] / 255, y: v[1] / 255, z: v[2] / 255 }
    }

    if (material.uniforms && material.uniforms.uColors && material.uniforms.uColors.value) {
      const arr = (colors || []).filter(Boolean).slice(0, MAX_COLORS).map(toVec3)
      for (let i = 0; i < MAX_COLORS; i++) {
        const vec = material.uniforms.uColors.value[i]
        if (i < arr.length && vec) {
          vec.x = arr[i].x
          vec.y = arr[i].y
          vec.z = arr[i].z
        } else if (vec) {
          vec.x = 0
          vec.y = 0
          vec.z = 0
        }
      }
      material.uniforms.uColorCount.value = arr.length
    }
    material.uniforms.uTransparent.value = transparent ? 1 : 0
    if (renderer) renderer.setClearColor(0x000000, transparent ? 0 : 1)
  }, [
    rotation,
    autoRotate,
    speed,
    scale,
    frequency,
    warpStrength,
    mouseInfluence,
    parallax,
    noise,
    colors,
    transparent
  ])

  useEffect(() => {
    const material = materialRef.current
    const container = containerRef.current
    if (!material || !container) return

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1
      const y = -(((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1)
      pointerTargetRef.current = { x, y }
    }

    container.addEventListener('pointermove', handlePointerMove)
    return () => {
      container.removeEventListener('pointermove', handlePointerMove)
    }
  }, [])

  return <div ref={containerRef} className={`color-bends-container ${className || ''}`} style={style} />
}
