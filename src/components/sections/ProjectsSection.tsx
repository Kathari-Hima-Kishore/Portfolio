'use client'

import { motion } from 'framer-motion'
import { memo } from 'react'
import { FaGithub } from 'react-icons/fa'


interface ProjectsSectionProps {
  isMobile?: boolean
  isTabletLandscape?: boolean
  isTabletPortrait?: boolean
}

const CAPSTONE = {
  label: 'Capstone Project',
  title: 'Kruz MCP',
  description:
    'A browser automation MCP server that lets AI agents control live websites — click, type, navigate, and handle real workflows.',
  features: [
    {
      title: 'AI browser control',
      text: 'Exposes browser actions through MCP for real web tasks.',
    },
    {
      title: 'Human-in-the-loop',
      text: 'Pauses for logins, CAPTCHAs, or 2FA, then resumes automatically.',
    },
  ],
  tech: ['Puppeteer', 'MCP', 'Node.js', 'Browser Automation'],
  url: 'https://github.com/Kathari-Hima-Kishore/Kruz',
} as const

export const ProjectsSection = memo(function ProjectsSection({ isMobile = false, isTabletLandscape = false, isTabletPortrait = false }: ProjectsSectionProps) {
    const sectionVariants = {
        hidden: { opacity: 0, y: isMobile ? 30 : 50 },
        visible: { opacity: 1, y: 0, transition: { duration: isMobile ? 0.5 : 0.8, ease: "easeOut" as const } }
    }

    // Brutalist poster — oversized stacked display type over a faint
    // engineering grid, with feature callouts, tech pills and the repo CTA.
    // The same composition is used on every viewport; only the type scale,
    // card padding and feature columns adapt to the screen.
    const displaySize = isTabletLandscape
        ? 'text-7xl lg:text-8xl'
        : isTabletPortrait
            ? 'text-7xl'
            : isMobile
                ? 'text-6xl'
                : 'text-7xl xl:text-8xl'

    const isPhone = isMobile && !isTabletLandscape && !isTabletPortrait

    return (
        <section id="phase-5" className={`min-h-screen flex items-center justify-center ${isMobile ? 'p-2' : 'p-8'}`}>
            <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: isMobile ? 0.3 : 0.5 }}
                variants={sectionVariants}
                className={`w-full pointer-events-auto ${isTabletLandscape ? 'max-w-5xl' : 'max-w-4xl'}`}
            >
                <h2 className={`font-black text-white leading-tight mb-8 ${isPhone ? 'text-3xl' : 'text-5xl'}`}>
                    {CAPSTONE.label}
                </h2>
                <div
                    className={`relative overflow-hidden border border-white bg-surface ${
                        isMobile ? 'rounded-2xl p-5' : 'rounded-3xl p-8'
                    }`}
                >
                    <div
                        className="absolute inset-0 opacity-[0.06]"
                        style={{
                            backgroundImage:
                                'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
                            backgroundSize: isMobile ? '22px 22px' : '28px 28px',
                        }}
                    />
                    <div className={`relative leading-[0.8] ${displaySize}`}>
                        <div className="font-black text-white">KRUZ</div>
                        <div className="font-black text-accent">MCP</div>
                    </div>
                    <p
                        className={`relative text-white/60 mt-5 ${isMobile ? 'text-sm' : 'text-base'} ${
                            isTabletLandscape ? 'max-w-2xl' : 'max-w-lg'
                        }`}
                    >
                        {CAPSTONE.description}
                    </p>
                    <div
                        className={`relative mt-6 grid gap-4 ${
                            isMobile ? 'grid-cols-1 gap-3' : 'grid-cols-2'
                        }`}
                    >
                        {CAPSTONE.features.map((f) => (
                            <div key={f.title} className="border-l-2 border-white/60 pl-3">
                                <div className="text-white font-semibold text-sm">{f.title}</div>
                                <div className="text-white/50 text-xs mt-1">{f.text}</div>
                            </div>
                        ))}
                    </div>
                    <div className="relative flex flex-wrap items-center gap-3 mt-6">
                        {CAPSTONE.tech.map((t) => (
                            <span
                                key={t}
                                className="px-2.5 py-1 border border-white/60 rounded-full text-[11px] text-white/60"
                            >
                                {t}
                            </span>
                        ))}
                    </div>
                    <div className="relative mt-6">
                        <a
                            href={CAPSTONE.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`ghost-sweep ghost-sweep-classic ${
                                isMobile ? 'px-4 py-2 text-xs' : 'px-5 py-2.5 text-sm'
                            }`}
                        >
                            <FaGithub size={14} /> <span className="txt">GitHub</span>
                        </a>
                    </div>
                </div>
            </motion.div>
        </section>
    )
})