import { useState } from 'react'


const d = (ms) => ({ '--d': ms + 'ms' })


// ---- Edit these to change the episodes or the text ----
const CHANNEL_URL = 'https://www.youtube.com/@TheoriaPodcast'
const EPISODE_TITLE = 'Theoria Podcast: our latest podcast'
const EPISODE_TEXT =
  'Real conversations about research, curiosity and what it takes for young scholars to grow beyond the classroom.'

// Add or edit episodes here.
const EPISODES = [
  { id: 'j7upexh5ho0', label: 'Episode 1', title: '' },
  { id: 'eecBihx5b7U', label: 'Episode 2', title: '' },
]
// -------------------------------------------------------


function EpisodeCard({ ep, playing, onPlay }) {
  const maxUrl = `https://i.ytimg.com/vi/${ep.id}/maxresdefault.jpg`
  const hqUrl = `https://i.ytimg.com/vi/${ep.id}/hqdefault.jpg`
  const embedUrl = `https://www.youtube.com/embed/${ep.id}?autoplay=1&rel=0&modestbranding=1`
  const [thumb, setThumb] = useState(maxUrl)

  return (
    <article className={'pod-ep' + (playing ? ' is-playing' : '')}>
      <div className="pod-ep-media">
        {playing ? (
          <iframe
            className="pod-ep-frame"
            src={embedUrl}
            title={`Theoria Podcast ${ep.label}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="pod-ep-poster"
            onClick={onPlay}
            aria-label={`Play ${ep.label} of the Theoria Podcast`}
          >
            <img
              className="pod-ep-thumb"
              src={thumb}
              alt=""
              loading="lazy"
              onLoad={(e) => {
                // YouTube returns a tiny grey image when the HD thumbnail doesn't exist
                if (thumb === maxUrl && e.currentTarget.naturalWidth < 200) setThumb(hqUrl)
              }}
              onError={() => { if (thumb !== hqUrl) setThumb(hqUrl) }}
            />
            <span className="pod-ep-tag" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" focusable="false">
                <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.4-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5z" />
              </svg>
              <span>{ep.label}</span>
            </span>
          </button>
        )}
      </div>
    </article>
  )
}


export default function Podcast() {
  // only one episode plays at a time
  const [activeId, setActiveId] = useState(null)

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


          <div className="pod-layout">
            <div className="pod-cards">
              {EPISODES.map((ep, i) => (
                <div className="pod-ep-wrap rv" style={d(80 + i * 80)} key={ep.id}>
                  <EpisodeCard
                    ep={ep}
                    playing={activeId === ep.id}
                    onPlay={() => setActiveId(ep.id)}
                  />
                </div>
              ))}
            </div>


            <div className="pod-info rv" style={d(80 + EPISODES.length * 80)}>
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