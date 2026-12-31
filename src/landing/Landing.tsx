import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import html from './landing.html?raw'
import './landing.css'
import { initLanding } from './landing'

/** Landing page IARTY Tools. Markup di landing.html, logika animasi di landing.ts. */
export default function Landing() {
  const rootRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => initLanding(), [])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest('a')
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href || !href.startsWith('/') || anchor.target === '_blank') return
      e.preventDefault()
      navigate(href)
    }
    el.addEventListener('click', onClick)
    return () => el.removeEventListener('click', onClick)
  }, [navigate])

  return <div ref={rootRef} className="landing-root" dangerouslySetInnerHTML={{ __html: html }} />
}
