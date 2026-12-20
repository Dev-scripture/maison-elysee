import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/motion'

export function PageTransition({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const timer = window.setTimeout(() => {
        const target = document.querySelector(hash)
        if (target) target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
      }, 160)
      return () => window.clearTimeout(timer)
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    return undefined
  }, [pathname, hash])

  useLayoutEffect(() => {
    if (!ref.current || prefersReducedMotion()) return
    const animation = gsap.fromTo(
      ref.current,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out', clearProps: 'transform' },
    )
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 260)
    return () => {
      animation.kill()
      window.clearTimeout(timer)
    }
  }, [pathname])

  return (
    <div ref={ref} className="page-transition">
      {children}
    </div>
  )
}
