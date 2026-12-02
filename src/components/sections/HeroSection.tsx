'use client'

import { motion } from 'framer-motion'
import { memo } from 'react'
import { FaGithub } from 'react-icons/fa'
import { ResumeModal } from '@/components/ui/ResumeModal'

interface HeroSectionProps {
  isMobile?: boolean
}

export const HeroSection = memo(function HeroSection({ isMobile = false }: HeroSectionProps) {
    const sectionVariants = {
        hidden: { opacity: 0, x: isMobile ? -20 : -50 },
        visible: { opacity: 1, x: 0, transition: { duration: isMobile ? 0.5 : 0.8, ease: "easeOut" as const } }
    }

    return (
        <section id="phase-1" className={`min-h-screen flex items-center justify-center pb-20 ${isMobile ? 'px-4 py-8' : 'p-8'}`}>
            <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.5 }}
                variants={sectionVariants}
                className={`max-w-7xl w-full mx-auto ${isMobile ? 'text-center' : 'grid grid-cols-1 md:grid-cols-12 gap-12'}`}
            >
                <div className={`flex flex-col justify-center ${isMobile ? 'w-full items-center px-2' : 'items-start md:col-span-7'}`}>
                    <p className={`text-accent uppercase mb-6 font-medium text-center ${isMobile ? 'text-sm tracking-[0.25em]' : 'text-sm tracking-[0.3em]'}`}>Hello, I'm</p>
                    {/* Two lines on phone: "Kathari" over "Hima Kishore". */}
                    <h1 className={`font-black text-white leading-[0.9] mb-6 ${isMobile ? 'text-[clamp(2rem,10.5vw,5.5rem)]' : 'text-6xl md:text-8xl'}`}>
                        Kathari <br /> <span className="text-white">Hima Kishore</span>
                    </h1>
                    <h2 className={`text-accent-light font-light mb-8 ${isMobile ? 'text-xl sm:text-2xl' : 'text-2xl md:text-3xl'}`}>Aspiring Software Engineer</h2>
        

                    <div className={`flex gap-8 pointer-events-auto ${isMobile ? 'flex-row w-full max-w-sm mx-auto' : ''}`}>
                        <a href="https://github.com/Kathari-Hima-kishore" target="_blank" rel="noopener noreferrer"
                            className={`ghost-sweep ghost-sweep-classic px-6 py-3.5 text-sm ${isMobile ? 'flex-1 justify-center' : ''}`}>
                            <FaGithub /> <span className="txt">GitHub</span>
                        </a>
                        <ResumeModal isMobile={isMobile} />
                    </div>
                </div>
                {/* Right side is empty for the 3D object - hidden on mobile */}
                {!isMobile && <div className="hidden md:block md:col-span-5"></div>}
            </motion.div>
        </section>
    )
})
