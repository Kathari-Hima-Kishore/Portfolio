'use client'

import { memo } from 'react'
import { motion } from 'framer-motion'

interface CubeButtonProps {
    text: string
    onClick: () => void
    className?: string
}

/**
 * Shared action button. Uses the site-wide "ghost sweep" hover (purple swipe),
 * matching the hero's GitHub / Resume buttons so every button looks the same.
 */
export const CubeButton = memo(function CubeButton({ text, onClick, className }: CubeButtonProps) {
    return (
        <motion.button
            onClick={onClick}
            className={`ghost-sweep ghost-sweep-classic px-6 py-3 text-sm uppercase tracking-widest font-bold ${className || ''}`}
            whileTap={{ scale: 0.97 }}
        >
            <span className="txt">{text}</span>
        </motion.button>
    )
})
