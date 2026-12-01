import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Keep the same filename you placed in /public
const GUIDE_URL = `${import.meta.env.BASE_URL}Theoria_Guidebook01.pdf`
// Optional: where emails are sent
const LEAD_URL = import.meta.env.VITE_GUIDE_LEAD_URL
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// The popup opens automatically on Home when the marker with this id (placed in
// Home.jsx just above <UniqueThings />) reaches this fraction of the viewport height
const TRIGGER_ID = 'guide-trigger'
const TRIGGER_AT = 0.65

// After the popup was closed once, it opens ONE more time this many ms after the fixed button shows
const REOPEN_AFTER_MS = 30000

// Saved in the visitor's browser
//  dismissed  = they closed the popup once  -> no more auto-open, the fixed button shows
//  downloaded = they submitted their email  -> the fixed button is hidden for good
const KEY_DISMISSED = 'theoria_guide_dismissed'
const KEY_DOWNLOADED = 'theoria_guide_downloaded'
const KEY_REMINDED = 'theoria_guide_reminded'   // the one-time 30-second reminder was already used

const readFlag = (key) => {
  try { return window.localStorage.getItem(key) === '1' } catch { return false }
}
const writeFlag = (key) => {
  try { window.localStorage.setItem(key, '1') } catch { /* storage blocked: still works until reload */ }
}

const Check = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

export default function GuideButton() {
  const [open, setOpen] = useState(false)
  const [dismissed, setDismissed] = useState(() => readFlag(KEY_DISMISSED))
  const [downloaded, setDownloaded] = useState(() => readFlag(KEY_DOWNLOADED))
 const [reminded, setReminded] = useState(() => readFlag(KEY_REMINDED))
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const panelRef = useRef(null)
  const inputRef = useRef(null)
  const fabRef = useRef(null)
  const returnFocusRef = useRef(null)
  const openedFromFab = useRef(false)
  const wantFabFocus = useRef(false)

  const uid = useId()
  const titleId = `${uid}-title`
  const descId = `${uid}-desc`
  const errId = `${uid}-err`

  // Open automatically (only on Home) when the visitor scrolls down to the Unique section.
  // Never runs again once the popup was closed once, or the guide was downloaded.
  useEffect(() => {
    if (dismissed || downloaded) return
    let ticking = false

    const stop = () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
    const check = () => {
      ticking = false
      const el = document.getElementById(TRIGGER_ID)
      if (!el) return // not on Home
      if (el.getBoundingClientRect().top <= window.innerHeight * TRIGGER_AT) {
        stop()
        returnFocusRef.current = document.activeElement
        openedFromFab.current = false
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
  }, [dismissed, downloaded])

  // Keep other open tabs in sync (closing or downloading in one tab updates the rest)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY_DISMISSED && e.newValue === '1') setDismissed(true)
      if (e.key === KEY_DOWNLOADED && e.newValue === '1') setDownloaded(true)
      if (e.key === KEY_REMINDED && e.newValue === '1') setReminded(true)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

   // After the popup was closed once, the fixed button shows. 30 seconds later the popup
  // opens ONE more time (on whatever page the visitor is on). After that, only the
  // fixed button remains. Never runs again once used, or once the guide is downloaded.
  useEffect(() => {
    if (!dismissed || downloaded || reminded || open) return
    const t = setTimeout(() => {
      writeFlag(KEY_REMINDED)
      setReminded(true)
      returnFocusRef.current = document.activeElement
      openedFromFab.current = false
      setDone(false)
      setError('')
      setOpen(true)
    }, REOPEN_AFTER_MS)
    return () => clearTimeout(t)
  }, [dismissed, downloaded, reminded, open])


    // Reopen from the fixed button (the visitor already sees the popup again,
    // so the one-time 30-second reminder is not needed anymore)
    const openFromFab = () => {
        openedFromFab.current = true
        writeFlag(KEY_REMINDED)
        setReminded(true)
        setDone(false)
        setError('')
        setOpen(true)
    }

  const close = useCallback(() => {
    setOpen(false)
    // first close = the fixed button takes over from now on
    writeFlag(KEY_DISMISSED)
    setDismissed(true)

    if (openedFromFab.current) {
      wantFabFocus.current = true // the fixed button is re-created, focus it after render
    } else {
      const el = returnFocusRef.current
      if (el && document.contains(el) && typeof el.focus === 'function') {
        el.focus({ preventScroll: true })
      }
    }
    openedFromFab.current = false
  }, [])

  // After the popup closes, give keyboard focus back to the fixed button
  useEffect(() => {
    if (open || !wantFabFocus.current) return
    wantFabFocus.current = false
    fabRef.current?.focus({ preventScroll: true })
  })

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
          page: window.location.pathname,
          createdAt: new Date().toISOString(),
        }),
        keepalive: true,
      }).catch(() => {})
    }

    // Email given and guide opened: the fixed button is not needed anymore
    writeFlag(KEY_DOWNLOADED)
    setDownloaded(true)
    setDone(true)
  }

  const showFab = dismissed && !downloaded && !open

  return (
    <>
      {showFab &&
        createPortal(
          <button
            ref={fabRef}
            type="button"
            className="guide-fab"
            onClick={openFromFab}
            aria-haspopup="dialog"
            aria-label="Get the free Research Guidebook"
          >
            <span className="guide-fab-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
                <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
                <line x1="9" y1="8" x2="15" y2="8" />
              </svg>
            </span>
            <span className="guide-fab-text">
              <span className="guide-fab-label">Free Research Guidebook</span>
              <span className="guide-fab-kicker">Free · 2027 Edition</span>
            </span>
          </button>,
          document.body
        )}

      {open &&
        createPortal(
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
        )}
    </>
  )
}























// import { useCallback, useEffect, useId, useRef, useState } from 'react'
// import { createPortal } from 'react-dom'

// // Keep the same filename you placed in /public
// const GUIDE_URL = `${import.meta.env.BASE_URL}Theoria_Guidebook01.pdf`
// // Optional: where emails are sent
// const LEAD_URL = import.meta.env.VITE_GUIDE_LEAD_URL
// const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// // The popup opens when the marker with this id (placed in Home.jsx just above
// // <UniqueThings />) reaches this fraction of the viewport height (0 = top, 1 = bottom)
// const TRIGGER_ID = 'guide-trigger'
// const TRIGGER_AT = 0.65

// // Opens once per page load, never again when coming back to Home inside the site
// let shownThisLoad = false

// const Check = () => (
//   <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
//     <polyline points="20 6 9 17 4 12" />
//   </svg>
// )

// export default function GuideButton() {
//   const [open, setOpen] = useState(false)
//   const [email, setEmail] = useState('')
//   const [error, setError] = useState('')
//   const [done, setDone] = useState(false)

//   const panelRef = useRef(null)
//   const inputRef = useRef(null)
//   const returnFocusRef = useRef(null)

//   const uid = useId()
//   const titleId = `${uid}-title`
//   const descId = `${uid}-desc`
//   const errId = `${uid}-err`

//   // Open automatically when the visitor scrolls down to the Unique section
//   useEffect(() => {
//     if (shownThisLoad) return
//     let ticking = false

//     const stop = () => {
//       window.removeEventListener('scroll', onScroll)
//       window.removeEventListener('resize', onScroll)
//     }
//     const check = () => {
//       ticking = false
//       if (shownThisLoad) return
//       const el = document.getElementById(TRIGGER_ID)
//       if (!el) return
//       if (el.getBoundingClientRect().top <= window.innerHeight * TRIGGER_AT) {
//         shownThisLoad = true
//         stop()
//         returnFocusRef.current = document.activeElement
//         setOpen(true)
//       }
//     }
//     function onScroll() {
//       if (ticking) return
//       ticking = true
//       requestAnimationFrame(check)
//     }

//     window.addEventListener('scroll', onScroll, { passive: true })
//     window.addEventListener('resize', onScroll)
//     return stop
//   }, [])

//   const close = useCallback(() => {
//     setOpen(false)
//     const el = returnFocusRef.current
//     if (el && document.contains(el) && typeof el.focus === 'function') {
//       el.focus({ preventScroll: true })
//     }
//   }, [])

//   // Esc to close, focus the panel, lock page scroll on small screens only
//   useEffect(() => {
//     if (!open) return
//     const onKey = (e) => { if (e.key === 'Escape') close() }
//     document.addEventListener('keydown', onKey)

//     const small = window.matchMedia('(max-width: 640px)').matches
//     const prevOverflow = document.body.style.overflow
//     if (small) document.body.style.overflow = 'hidden'

//     // focus the panel (not the input) so phones don't pop the keyboard up by themselves
//     const t = setTimeout(() => panelRef.current?.focus({ preventScroll: true }), 60)
//     return () => {
//       document.removeEventListener('keydown', onKey)
//       document.body.style.overflow = prevOverflow
//       clearTimeout(t)
//     }
//   }, [open, close])

//   // after success, move focus to the panel so keyboard users aren't lost
//   useEffect(() => {
//     if (done) panelRef.current?.focus({ preventScroll: true })
//   }, [done])

//   const onPanelKeyDown = (e) => {
//     if (e.key !== 'Tab' || !panelRef.current) return
//     const els = panelRef.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled])')
//     if (!els.length) return
//     const first = els[0]
//     const last = els[els.length - 1]
//     const active = document.activeElement
//     if (e.shiftKey && (active === first || active === panelRef.current)) {
//       e.preventDefault()
//       last.focus()
//     } else if (!e.shiftKey && active === last) {
//       e.preventDefault()
//       first.focus()
//     }
//   }

//   const onSubmit = (e) => {
//     e.preventDefault()
//     const value = email.trim()
//     if (!EMAIL_RE.test(value)) {
//       setError('Please enter a valid email address.')
//       inputRef.current?.focus()
//       return
//     }
//     setError('')

//     // Open the PDF synchronously inside the click so popup blockers allow it
//     const win = window.open(GUIDE_URL, '_blank')
//     if (win) win.opener = null

//     // Send the email in the background; it never blocks the download
//     if (LEAD_URL) {
//       fetch(LEAD_URL, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
//         body: JSON.stringify({
//           email: value,
//           source: 'home-guidebook',
//           createdAt: new Date().toISOString(),
//         }),
//         keepalive: true,
//       }).catch(() => {})
//     }

//     setDone(true)
//   }

//   if (!open) return null

//   return createPortal(
//     <div className="guide-layer">
//       <div className="guide-backdrop" onClick={close} />

//       <div
//         ref={panelRef}
//         className="guide-panel"
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby={titleId}
//         aria-describedby={descId}
//         tabIndex={-1}
//         onKeyDown={onPanelKeyDown}
//       >
//         <button type="button" className="guide-close" onClick={close} aria-label="Close">
//           <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
//             <line x1="6" y1="6" x2="18" y2="18" />
//             <line x1="18" y1="6" x2="6" y2="18" />
//           </svg>
//         </button>

//         <h3 id={titleId} className="guide-title">
//           How Can You Conduct World-Class Research in High School?
//         </h3>
//         <p id={descId} className="guide-lead">
//           Discover advanced research methodologies, how to develop original research ideas,
//           and pathways to publication and international recognition.
//         </p>

//         {done ? (
//           <div className="guide-done" role="status">
//             <span className="guide-done-ico"><Check /></span>
//             <div>
//               <strong>Your guide is opening.</strong>
//               <p>
//                 Didn’t open?{' '}
//                 <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer">Open the guidebook</a>
//               </p>
//             </div>
//           </div>
//         ) : (
//           <form className="guide-form" onSubmit={onSubmit} noValidate>
//             <label htmlFor={`${uid}-email`} className="guide-label">Your email</label>
//             <input
//               ref={inputRef}
//               id={`${uid}-email`}
//               className={`guide-input${error ? ' is-error' : ''}`}
//               type="email"
//               name="email"
//               inputMode="email"
//               autoComplete="email"
//               placeholder="you@example.com"
//               value={email}
//               onChange={(e) => { setEmail(e.target.value); if (error) setError('') }}
//               aria-invalid={error ? 'true' : 'false'}
//               aria-describedby={error ? errId : undefined}
//             />
//             {error && <p id={errId} className="guide-error" role="alert">{error}</p>}

//             <button type="submit" className="guide-submit">
//               Download Your Research Guidebook <span aria-hidden="true">→</span>
//             </button>
//           </form>
//         )}

//         <p className="guide-edition">Complimentary · 2027 Edition</p>
//       </div>
//     </div>,
//     document.body
//   )
// }