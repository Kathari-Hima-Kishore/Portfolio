'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Tiny performance read-out, visible only with `?perf` in the URL
 * (e.g. https://kathari-hima-kishore.tech/?perf).
 *
 * It reports the numbers that actually decide whether the 3D scene feels
 * smooth — real FPS, the WebGL renderer string, and how often the main
 * thread blocks — so a local run and the Vercel deployment can be compared
 * instead of guessed at. Invisible otherwise: no timer, no DOM.
 */

interface PerfHudProps {
  /** True while the 3D scene is on screen — shown in the HUD, not acted on. */
  sceneActive?: boolean
}

export function PerfHud({ sceneActive = false }: PerfHudProps) {
  const [enabled, setEnabled] = useState(false)
  const [fps, setFps] = useState(0)
  const [worstFrame, setWorstFrame] = useState(0)
  const [longestTask, setLongestTask] = useState(0)
  const [renderer, setRenderer] = useState('')
  const sceneActiveRef = useRef(sceneActive)
  sceneActiveRef.current = sceneActive

  // Opt in with ?perf only.
  useEffect(() => {
    setEnabled(new URLSearchParams(window.location.search).has('perf'))
  }, [])

  useEffect(() => {
    if (!enabled) return

    // Unmasked renderer string — tells us which GPU/ANGLE path is in use.
    try {
      const canvas = document.createElement('canvas')
      const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null
      const dbg = gl?.getExtension('WEBGL_debug_renderer_info')
      if (gl && dbg) setRenderer(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)).slice(0, 46))
    } catch {
      setRenderer('unknown')
    }

    let frames = 0
    let last = performance.now()
    let prev = last
    let worstGap = 0
    let raf = 0
    const loop = (now: number) => {
      frames++
      // Gap since the previous frame: a33ms gap means a dropped frame, which
      // is what "hovering around 30 FPS" actually looks like.
      worstGap = Math.max(worstGap, now - prev)
      prev = now
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)))
        setWorstFrame(Math.round(worstGap))
        frames = 0
        worstGap = 0
        last = now
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    let worst = 0
    let observer: PerformanceObserver | null = null
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) worst = Math.max(worst, entry.duration)
      })
      observer.observe({ entryTypes: ['longtask'] })
    } catch {
      observer = null
    }

    const report = window.setInterval(() => {
      setLongestTask(Math.round(worst))
      worst = 0
    }, 1000)

    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      window.clearInterval(report)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div
      style={{
        position: 'fixed',
        left: 8,
        bottom: 8,
        zIndex: 99999,
        padding: '6px 8px',
        background: 'rgba(0,0,0,0.85)',
        border: '1px solid #a29bfe',
        color: '#f0f0f2',
        font: '11px/1.5 ui-monospace, monospace',
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
      }}
    >
      <div style={{ color: fps < 40 ? '#ff6b6b' : '#7CFC9A' }}>
        FPS {fps} · worst frame {worstFrame}ms
      </div>
      <div>scene {sceneActive ? 'ON' : 'off'}</div>
      <div>worst task {longestTask}ms</div>
      <div style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }}>{renderer}</div>
    </div>
  )
}