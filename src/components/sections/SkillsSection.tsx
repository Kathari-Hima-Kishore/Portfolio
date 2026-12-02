'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { memo, useEffect, useRef, useState } from 'react'
import { DesktopFrontendIcon, DesktopBackendIcon, DesktopCloudIcon } from '@/components/ui/SkillIcons'
import { CubeButton } from '@/components/ui/CubeButton'
import { OrbitalSkills } from '@/components/ui/OrbitalSkills'
import { useDeviceType } from '@/lib/device'

interface SkillsSectionProps {
  isMobile?: boolean
  isTabletLandscape?: boolean
  isTabletPortrait?: boolean
}

export const SkillsSection = memo(function SkillsSection({ isMobile = false, isTabletLandscape = false, isTabletPortrait = false }: SkillsSectionProps) {
    const [showSkillsList, setShowSkillsList] = useState(false)
    const [animateIcons, setAnimateIcons] = useState(false)
    const sectionRef = useRef<HTMLElement>(null)
    const { deviceType } = useDeviceType()
    
    // Tablet (any orientation) and mobile always use the simplified layout
    const isTablet = deviceType === 'tablet'
    const useMobileLayout = isMobile || isTablet

    // Desktop keeps the 3D scene as the section's content; the list stays
    // behind the "View List" toggle.

    // Mobile: trigger icon animation when section enters viewport
    useEffect(() => {
        if (!useMobileLayout) return
        const el = sectionRef.current
        if (!el) return

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setAnimateIcons(true)
                    observer.disconnect()
                }
            },
            { threshold: 0.2 }
        )

        observer.observe(el)
        return () => observer.disconnect()
    }, [useMobileLayout])

    // Desktop: trigger icon animation each time the list opens
    useEffect(() => {
        if (!useMobileLayout && showSkillsList) {
            setAnimateIcons(true)
        } else if (!useMobileLayout && !showSkillsList) {
            setAnimateIcons(false)
        }
    }, [showSkillsList, useMobileLayout])

    return (
        <section ref={sectionRef} id="phase-2" className={`min-h-screen w-full relative flex ${useMobileLayout ? 'flex-col items-center justify-start p-4 pt-24' : 'items-center justify-center p-4'}`}>

            {/* Heading */}
            <div className={`absolute z-30 pointer-events-auto ${useMobileLayout ? 'top-8 left-4' : 'top-10 left-6 md:top-16 md:left-16'}`}>
                <motion.h2
                    className={`font-black text-white/80 drop-shadow-2xl tracking-tighter ${isTabletLandscape ? 'text-6xl' : isTabletPortrait ? 'text-5xl' : useMobileLayout ? 'text-3xl' : 'text-5xl'}`}
                    initial={useMobileLayout ? { opacity: 0, y: -20 } : false}
                    animate={useMobileLayout ? { opacity: 1, y: 0 } : undefined}
                    transition={{ duration: 0.6 }}
                >
                    Skills &amp; Tools
                </motion.h2>
            </div>

            {/* Mobile/Tablet: Orbital Constellation */}
            {useMobileLayout ? (
                <div className="w-full flex items-center justify-center mt-[70px]">
                    <OrbitalSkills
                        animateIcons={animateIcons}
                        size={isTabletPortrait ? 'small' : isTabletLandscape ? 'compact' : 'default'}
                    />
                </div>
            ) : (
                <>
                    {/* Desktop: Toggle Button - Absolute Bottom Right */}
                    <div className={`absolute z-30 pointer-events-auto ${useMobileLayout ? 'bottom-6 right-4' : 'bottom-10 right-6 md:bottom-16 md:right-16'}`}>
                        <CubeButton
                            text={showSkillsList ? "Collapse" : "View List"}
                            onClick={() => setShowSkillsList(!showSkillsList)}
                        />
                    </div>

                    {/* Centered List Content */}
                    <div className="w-full flex justify-center items-center z-20 pointer-events-none">
                        <AnimatePresence>
                            {showSkillsList && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9, backdropFilter: "blur(0px)" }}
                                    animate={{ opacity: 1, scale: 1, backdropFilter: "blur(12px)" }}
                                    exit={{ opacity: 0, scale: 0.9, backdropFilter: "blur(0px)" }}
                                    className={`w-full bg-surface/80 border border-white/10 rounded-3xl pointer-events-auto shadow-2xl backdrop-blur-xl ${useMobileLayout ? 'p-4 max-w-full' : 'p-6 md:p-12 max-w-6xl'}`}
                                >
                                    <div className={`grid gap-6 ${useMobileLayout ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
                                        {/* Frontend */}
                                        <div className="brutal-card p-6 rounded-2xl group">
                                            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4 text-blue-400 text-2xl group-hover:scale-110 transition-transform"><DesktopFrontendIcon animate={animateIcons} loop /></div>
                                            <h4 className="text-xl font-bold text-white mb-3">Frontend</h4>
                                            <ul className="space-y-2 text-white/60 text-sm">
                                                <li>HTML &amp; CSS</li>
                                                <li>JavaScript</li>
                                                <li>React.js</li>
                                                <li>Spline</li>
                                            </ul>
                                        </div>

                                        {/* Backend */}
                                        <div className="brutal-card p-6 rounded-2xl group">
                                            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mb-4 text-green-400 text-2xl group-hover:scale-110 transition-transform"><DesktopBackendIcon animate={animateIcons} loop /></div>
                                            <h4 className="text-xl font-bold text-white mb-3">Backend &amp; Database</h4>
                                            <ul className="space-y-2 text-white/60 text-sm">
                                                <li>Python</li>
                                                <li>Node.js</li>
                                                <li>SQL</li>
                                            </ul>
                                        </div>

                                        {/* Cloud */}
                                        <div className="brutal-card-accent p-6 rounded-2xl group">
                                            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mb-4 text-purple-400 text-2xl group-hover:scale-110 transition-transform"><DesktopCloudIcon animate={animateIcons} loop /></div>
                                            <h4 className="text-xl font-bold text-white mb-3">Cloud Stack</h4>
                                            <ul className="space-y-2 text-white/60 text-sm">
                                                <li>Microsoft Azure</li>
                                                <li>AWS</li>
                                                <li>Google Firebase</li>
                                                <li>Docker</li>
                                            </ul>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </>
            )}
        </section>
    )
})
