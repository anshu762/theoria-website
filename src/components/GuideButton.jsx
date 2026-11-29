import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Keep the same filename you placed in /public
const GUIDE_URL = `${import.meta.env.BASE_URL}Theoria_Guidebook01.pdf`
// Optional: where emails are sent
const LEAD_URL = import.meta.env.VITE_GUIDE_LEAD_URL
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// The popup opens when the marker with this id (placed in Home.jsx just above
// <UniqueThings />) reaches this fraction of the viewport height (0 = top, 1 = bottom)
const TRIGGER_ID = 'guide-trigger'
const TRIGGER_AT = 0.65

// Opens once per page load, never again when coming back to Home inside the site
let shownThisLoad = false

const Check = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

export default function GuideButton() {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const panelRef = useRef(null)
  const inputRef = useRef(null)
  const returnFocusRef = useRef(null)

  const uid = useId()
  const titleId = `${uid}-title`
  const descId = `${uid}-desc`
  const errId = `${uid}-err`

  // Open automatically when the visitor scrolls down to the Unique section
  useEffect(() => {
    if (shownThisLoad) return
    let ticking = false

    const stop = () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
    const check = () => {
      ticking = false
      if (shownThisLoad) return
      const el = document.getElementById(TRIGGER_ID)
      if (!el) return
      if (el.getBoundingClientRect().top <= window.innerHeight * TRIGGER_AT) {
        shownThisLoad = true
        stop()
        returnFocusRef.current = document.activeElement
        setOpen(true)
      }
    }
    function onScroll() {
      if (ticking) return
      ticking = true
      requestAnimationFrame(check)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return stop
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    const el = returnFocusRef.current
    if (el && document.contains(el) && typeof el.focus === 'function') {
      el.focus({ preventScroll: true })
    }
  }, [])

  // Esc to close, focus the panel, lock page scroll on small screens only
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', onKey)

    const small = window.matchMedia('(max-width: 640px)').matches
    const prevOverflow = document.body.style.overflow
    if (small) document.body.style.overflow = 'hidden'

    // focus the panel (not the input) so phones don't pop the keyboard up by themselves
    const t = setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 60)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      clearTimeout(t)
    }
  }, [open, close])

  // after success, move focus to the panel so keyboard users aren't lost
  useEffect(() => {
    if (done) panelRef.current?.focus({ preventScroll: true })
  }, [done])

  const onPanelKeyDown = (e) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const els = panelRef.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])')
    if (!els.length) return
    const first = els[0]
    const last = els[els.length - 1]
    const active = document.activeElement
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && active === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const onSubmit = (e) => {
    e.preventDefault()
    const value = email.trim()
    if (!EMAIL_RE.test(value)) {
      setError('Please enter a valid email address.')
      inputRef.current?.focus()
      return
    }
    setError('')

    // Open the PDF synchronously inside the click so popup blockers allow it
    const win = window.open(GUIDE_URL, '_blank')
    if (win) win.opener = null

    // Send the email in the background; it never blocks the download
    if (LEAD_URL) {
      fetch(LEAD_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: value,
          source: 'home-guidebook',
          createdAt: new Date().toISOString(),
        }),
        keepalive: true,
      }).catch(() => {})
    }

    setDone(true)
  }

  if (!open) return null

  return createPortal(
    <div className="guide-layer">
      <div className="guide-backdrop" onClick={close} />

      <div
        ref={panelRef}
        className="guide-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        onKeyDown={onPanelKeyDown}
      >
        <button type="button" className="guide-close" onClick={close} aria-label="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
            <line x1="6" y1="6" x2="18" y2="18" />
            <line x1="18" y1="6" x2="6" y2="18" />
          </svg>
        </button>

        <h3 id={titleId} className="guide-title">
          How Can You Conduct World-Class Research in High School?
        </h3>
        <p id={descId} className="guide-lead">
          Discover advanced research methodologies, how to develop original research ideas,
          and pathways to publication and international recognition.
        </p>

        {done ? (
          <div className="guide-done" role="status">
            <span className="guide-done-ico"><Check /></span>
            <div>
              <strong>Your guide is opening.</strong>
              <p>
                Didn’t open?{' '}
                <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer">Open the guidebook</a>
              </p>
            </div>
          </div>
        ) : (
          <form className="guide-form" onSubmit={onSubmit} noValidate>
            <label htmlFor={`${uid}-email`} className="guide-label">Your email</label>
            <input
              ref={inputRef}
              id={`${uid}-email`}
              className={`guide-input${error ? ' is-error' : ''}`}
              type="email"
              name="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (error) setError('') }}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={error ? errId : undefined}
            />
            {error && <p id={errId} className="guide-error" role="alert">{error}</p>}

            <button type="submit" className="guide-submit">
              Download Your Research Guidebook <span aria-hidden="true">→</span>
            </button>
          </form>
        )}

        <p className="guide-edition">Complimentary · 2027 Edition</p>
      </div>
    </div>,
    document.body
  )
}