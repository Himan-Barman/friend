import { useState, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight, Maximize2, Minimize2 } from 'lucide-react'
import { LETTER_PAGES, LETTER_PS, LETTER_ROLES, LETTER_RULE, PROMISE_PARAGRAPHS, RENEWAL_LETTER_PARAGRAPHS, SPECIAL_PRIVILEGES, TERMS_AND_CONDITIONS } from './data/letter'
import { MEMORY_PHOTOS } from './data/memoryPhotos'

export function MemoryWall() {
  const [index, setIndex] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const photo = MEMORY_PHOTOS[index]
  const move = (direction: number) => setIndex((current) => (current + direction + MEMORY_PHOTOS.length) % MEMORY_PHOTOS.length)

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      event.stopPropagation()
      setExpanded(false)
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      move(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  return (
    <section className={`memory-wall${expanded ? ' is-expanded' : ''}`} aria-label="Bestie photo gallery" onKeyDown={handleKeys}>
      <figure className="memory-frame" aria-live="polite">
        <img key={photo.src} src={photo.src} alt={photo.title} />
        <figcaption><h3>{photo.title}</h3><p>{photo.caption}</p></figcaption>
      </figure>
      <div className="gallery-controls">
        <button className="icon-button" type="button" onClick={() => move(-1)} aria-label="Previous photo"><ArrowLeft size={19} /></button>
        <span className="eyebrow">{index + 1} / {MEMORY_PHOTOS.length}</span>
        <button className="icon-button gallery-expand" type="button" aria-label={expanded ? 'Exit full-screen photo' : 'View photo full screen'} onClick={() => setExpanded((value) => !value)}>{expanded ? <Minimize2 size={19} /> : <Maximize2 size={19} />}</button>
        <button className="icon-button" type="button" onClick={() => move(1)} aria-label="Next photo"><ArrowRight size={19} /></button>
      </div>
      <div className="thumbnails">
        {MEMORY_PHOTOS.map((item, photoIndex) => (
          <button key={item.src} type="button" aria-label={`View ${item.title}`} aria-pressed={index === photoIndex} onClick={() => setIndex(photoIndex)}>
            <img src={item.src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </section>
  )
}

export function WorldLetter({ friendName, senderName, initialPage }: { friendName: string; senderName: string; initialPage?: number }) {
  const [page, setPage] = useState(initialPage)
  if (page !== undefined) {
    const entry = LETTER_PAGES[page]
    const last = page === LETTER_PAGES.length - 1
    return (
      <section aria-label="Framed letter pages">
        <article key={page} className="letter-paper room-paper unfold-paper" aria-live="polite">
          <p className="book-page">Page {page + 1} of {LETTER_PAGES.length}</p>
          <h3>{entry.title}</h3>
          {page === 0 && <p>Dear {friendName},</p>}
          {entry.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {last && <p className="letter-signature">Always,<br />{senderName}</p>}
        </article>
        <div className="gallery-controls">
          <button className="icon-button" type="button" aria-label="Previous letter page" disabled={page === 0} onClick={() => setPage(page - 1)}><ArrowLeft size={19} /></button>
          <button className="text-button" type="button" onClick={() => setPage(undefined)}>Read full letter</button>
          <button className="icon-button" type="button" aria-label="Next letter page" disabled={last} onClick={() => setPage(page + 1)}><ArrowRight size={19} /></button>
        </div>
      </section>
    )
  }
  return (
    <>
      <article className="letter-paper unfold-paper">
        <h3>Dear {friendName},</h3>
        {RENEWAL_LETTER_PARAGRAPHS.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <div className="role-row">{LETTER_ROLES.map((role) => <span key={role.label}>{role.emoji} {role.label}</span>)}</div>
        <blockquote>{LETTER_RULE}</blockquote>
        <p>{LETTER_PS}</p>
        <p className="letter-signature">Always,<br />{senderName}</p>
      </article>
      <details className="story-detail"><summary>Friendship privileges</summary><ul>{SPECIAL_PRIVILEGES.map((perk) => <li key={perk.title}>{perk.emoji} {perk.title}</li>)}</ul></details>
    </>
  )
}

export function Rulebook({ initialPage = 0, signed, onSign }: { initialPage?: number; signed: boolean; onSign: () => void }) {
  const [page, setPage] = useState(initialPage)
  const clause = TERMS_AND_CONDITIONS[page]
  const last = page === TERMS_AND_CONDITIONS.length - 1
  return (
    <section className="rulebook" aria-label="The friendship rulebook">
      <article key={page} className="letter-paper room-paper unfold-paper" aria-live="polite">
        <p className="book-page">Page {page + 1} of {TERMS_AND_CONDITIONS.length}</p>
        <h3>Rule {clause.number}</h3>
        <p>{clause.text}</p>
      </article>
      <div className="gallery-controls">
        <button className="icon-button" type="button" aria-label="Previous rule" disabled={page === 0} onClick={() => setPage(page - 1)}><ArrowLeft size={19} /></button>
        {signed && <span className="book-signed" role="status">Signed with ♥</span>}
        {last && !signed && <button className="button button--primary" type="button" onClick={onSign}>Sign the friendship rulebook</button>}
        <button className="icon-button" type="button" aria-label="Next rule" disabled={last} onClick={() => setPage(page + 1)}><ArrowRight size={19} /></button>
      </div>
    </section>
  )
}

export function PromiseNote({ senderName }: { senderName: string }) {
  return (
    <article className="letter-paper room-paper unfold-paper">
      <h3>A promise for 2027</h3>
      {PROMISE_PARAGRAPHS.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      <p className="letter-signature">{senderName}</p>
    </article>
  )
}
