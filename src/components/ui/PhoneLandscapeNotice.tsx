'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useDeviceType } from '@/lib/device'

/**
 * Phone landscape gate.
 *
 * On a PHONE held sideways the portfolio is blocked with a full-screen overlay
 * asking the user to rotate to portrait. Tablets are deliberately excluded —
 * tablet landscape is a supported layout — by keying off the viewport's SHORT
 * side (< 600px = phone), which also works when a device is mis-classified by
 * UA sniffing.
 */
export function PhoneLandscapeNotice() {
  const { isReady, isMobile, orientation, viewportWidth, viewportHeight } = useDeviceType()

  const shortSide = Math.min(viewportWidth || 0, viewportHeight || 0)
  const isPhone = isMobile && shortSide > 0 && shortSide < 600
  const show = isReady && isPhone && orientation === 'landscape'

  // While the gate is up, nothing behind it should scroll.
  useEffect(() => {
    if (!show) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [show])

  if (!show) return null

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="rotate-title"
      className="fixed inset-0 z-[10000] bg-bg text-text flex items-center justify-center p-6"
    >
      <div className="max-w-sm w-full text-center">
        {/* Phone tumbling from landscape back to portrait */}
        <div className="mx-auto mb-8 w-24 h-24 flex items-center justify-center border-brutal border-text rounded-3xl bg-surface"
          style={{ boxShadow: '5px 5px 0px #a29bfe' }}
        >
          <motion.svg
            viewBox="0 0 24 24"
            className="w-12 h-12 text-accent"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ rotate: [90, 0, 0, 90] }}
            transition={{ duration: 3, times: [0, 0.3, 0.7, 1], repeat: Infinity, repeatDelay: 0.5 }}
          >
            <rect x="7" y="2" width="10" height="20" rx="2.5" />
            <line x1="10" y1="18.5" x2="14" y2="18.5" />
            <line x1="6" y1="6.5" x2="6" y2="8" />
          </motion.svg>
        </div>

        <span className="text-accent tracking-[0.25em] uppercase text-[11px] font-black">
          Portrait mode required
        </span>
        <h2 id="rotate-title" className="font-black text-3xl mt-3 mb-4">
          Rotate your device
        </h2>
        <p className="text-white/60 text-sm leading-relaxed">
          This portfolio is designed for portrait mode. Please turn your phone
          upright to continue.
        </p>

        <div className="mt-8 flex items-center justify-center gap-2 text-white/40 text-xs uppercase tracking-widest">
          <span className="w-8 h-px bg-white/20" />
          Turn to portrait
          <span className="w-8 h-px bg-white/20" />
        </div>
      </div>
    </div>
  )
}