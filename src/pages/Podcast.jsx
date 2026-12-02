import { useState } from 'react'

const d = (ms) => ({ '--d': ms + 'ms' })

// ---- Edit these to change the episode or the text ----
const VIDEO_ID = 'j7upexh5ho0'
const CHANNEL_URL = 'https://www.youtube.com/@TheoriaPodcast'
const EPISODE_TITLE = 'Theoria Podcast: our latest podcast'
const EPISODE_TEXT =
  'Real conversations about research, curiosity and what it takes for young scholars to grow beyond the classroom.'
// -------------------------------------------------------

const EMBED_URL = `https://www.youtube.com/embed/${VIDEO_ID}?autoplay=1&rel=0&modestbranding=1`
const THUMB_MAX = `https://i.ytimg.com/vi/${VIDEO_ID}/maxresdefault.jpg`
const THUMB_HQ = `https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`

function PodcastPlayer() {
  const [playing, setPlaying] = useState(false)
  const [thumb, setThumb] = useState(THUMB_MAX)

  return (
    <div className="pod-player">
      {playing ? (
        <iframe
          className="pod-frame"
          src={EMBED_URL}
          title="Theoria Podcast episode"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          className="pod-poster"
          onClick={() => setPlaying(true)}
          aria-label="Play the Theoria Podcast episode"
        >
          <img
            className="pod-thumb"
            src={thumb}
            alt=""
            loading="lazy"
            onLoad={(e) => {
              // YouTube returns a tiny grey image when the HD thumbnail doesn't exist
              if (thumb === THUMB_MAX && e.currentTarget.naturalWidth < 200) setThumb(THUMB_HQ)
            }}
            onError={() => { if (thumb !== THUMB_HQ) setThumb(THUMB_HQ) }}
          />
          <span className="pod-shade" aria-hidden="true" />
          <span className="pod-play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" focusable="false">
              <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5z" />
            </svg>
          </span>
          <span className="pod-watch-label">Watch the episode</span>
        </button>
      )}
    </div>
  )
}

export default function Podcast() {
  return (
    <div className="page podcast-page">
      <section className="pod-section">
        <div className="shell">
          <header className="pod-head rv" style={d(0)}>
            <span className="pod-eyebrow">Theoria Podcast</span>
            <h1 className="pod-h1">
              Conversations that <span className="pod-accent">spark curiosity</span>
            </h1>
          </header>

          <div className="pod-grid">
            <div className="pod-media rv" style={d(80)}>
              <PodcastPlayer />
            </div>

            <div className="pod-info rv" style={d(160)}>
              {/* <h2 className="pod-title">{EPISODE_TITLE}</h2> */}
              <p className="pod-text">{EPISODE_TEXT}</p>

              <div className="pod-actions">
                <a className="pod-btn pod-btn-ghost" href={CHANNEL_URL} target="_blank" rel="noopener noreferrer">
                  Visit the channel <span aria-hidden="true">→</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}