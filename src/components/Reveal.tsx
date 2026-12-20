import { useLayoutEffect, useRef, type ElementType, type ReactNode } from 'react'
import { gsap, prefersReducedMotion } from '../lib/motion'

interface RevealProps {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  duration?: number
  start?: string
  clip?: boolean
  as?: 'div' | 'section' | 'article' | 'figure' | 'li' | 'header' | 'footer'
}

export function Reveal({
  children,
  className,
  delay = 0,
  y = 30,
  duration = 1.05,
  start = 'top 88%',
  clip = false,
  as = 'div',
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || prefersReducedMotion()) return

    const context = gsap.context(() => {
      const media = clip ? element.querySelector('.media') : null
      if (media) {
        gsap.set(element, { opacity: 1, y: 0 })
        gsap.fromTo(
          media,
          { clipPath: 'inset(0 0 100% 0)', scale: 1.045 },
          {
            clipPath: 'inset(0 0 0% 0)',
            scale: 1,
            duration: duration * 1.15,
            delay,
            ease: 'power3.inOut',
            scrollTrigger: { trigger: element, start, once: true },
          },
        )
        return
      }

      gsap.fromTo(
        element,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration,
          delay,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: element,
            start,
            once: true,
          },
        },
      )
    }, element)

    return () => context.revert()
  }, [clip, delay, duration, start, y])

  const Tag = as as ElementType
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  )
}

interface StaggerProps {
  children: ReactNode
  className?: string
  selector?: string
  delay?: number
  y?: number
}

export function Stagger({
  children,
  className,
  selector = ':scope > *',
  delay = 0,
  y = 26,
}: StaggerProps) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element || prefersReducedMotion()) return
    const items = element.querySelectorAll(selector)
    if (!items.length) return

    const context = gsap.context(() => {
      gsap.fromTo(
        items,
        { opacity: 0, y },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          delay,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 86%', once: true },
        },
      )
    }, element)

    return () => context.revert()
  }, [delay, selector, y])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
