import { useEffect, useRef, useState } from 'react'
import { TESTIMONIALS } from '../data/content'
import { Icon } from './Icon'
import { prefersReducedMotion } from '../lib/motion'

export function Testimonials() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (paused || prefersReducedMotion()) return
    timer.current = window.setInterval(() => {
      setIndex((current) => (current + 1) % TESTIMONIALS.length)
    }, 9000)
    return () => {
      if (timer.current) window.clearInterval(timer.current)
    }
  }, [paused])

  const item = TESTIMONIALS[index]

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="testimonial" aria-live="polite">
        <span className="testimonial__mark" aria-hidden="true">
          “
        </span>
        <blockquote className="testimonial__quote">{item.quote}</blockquote>
        <div className="testimonial__author">
          <span className="testimonial__name">{item.name}</span>
          <span className="testimonial__stay">
            {item.location} · {item.stay}
          </span>
        </div>
        <div className="testimonial__controls">
          <button
            type="button"
            className="testimonial__arrow"
            aria-label="Previous guest impression"
            onClick={() =>
              setIndex((current) => (current - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
            }
          >
            <Icon name="arrowLeft" size={16} />
          </button>
          <div className="testimonial__dots">
            {TESTIMONIALS.map((testimonial, dotIndex) => (
              <button
                key={testimonial.name}
                type="button"
                className="testimonial__dot"
                aria-label={`Show guest impression ${dotIndex + 1}`}
                aria-current={dotIndex === index ? 'true' : undefined}
                onClick={() => setIndex(dotIndex)}
              />
            ))}
          </div>
          <button
            type="button"
            className="testimonial__arrow"
            aria-label="Next guest impression"
            onClick={() => setIndex((current) => (current + 1) % TESTIMONIALS.length)}
          >
            <Icon name="arrowRight" size={16} />
          </button>
        </div>
      </div>
      <p className="testimonial-note">
        Guest impressions shown as demonstration content for this website.
      </p>
    </div>
  )
}
