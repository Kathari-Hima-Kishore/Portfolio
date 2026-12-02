"use client";

import React, { useEffect } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface LenisProps {
    children: React.ReactNode;
    isInsideModal?: boolean;
}

function SmoothScroll({ children, isInsideModal = false }: LenisProps) {
    const lenis = useLenis();

    // Sync Lenis scroll events to GSAP ScrollTrigger so ScrollTrigger
    // always reads the same scroll position that Lenis is displaying.
    // Without this, ScrollTrigger sees a stale native scroll position and
    // re-fires its callbacks from the beginning when jumping to a section.
    useEffect(() => {
        if (!lenis) return;
        // Keep the exact callback reference: `gsap.ticker.remove(fn)` only
        // removes the function instance that was added, so passing a fresh
        // arrow here would leave the old ticker running and stack another
        // lenis.raf call on every re-run.
        const raf = (time: number) => lenis.raf(time * 1000);
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);
        return () => {
            lenis.off("scroll", ScrollTrigger.update);
            gsap.ticker.remove(raf);
            gsap.ticker.lagSmoothing(64);
        };
    }, [lenis]);

    return (
        <ReactLenis
            root
            options={{
                // 2s of easing per jump kept the page animating for seconds
                // after the last scroll input (measured: ~25 FPS for ~6s after
                // stepping back through sections, even with the 3D scene off).
                // 1.1 still reads as smooth but settles far sooner.
                duration: 1.1,
                prevent: (node) => {
                    if (isInsideModal) return true;
                    const modalOpen = node.classList.contains("modall");
                    return modalOpen;
                },
            }}
        >
            {children}
        </ReactLenis>
    );
}

export default SmoothScroll;
