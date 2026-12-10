import { useEffect, useRef } from 'react'
import type { MouseEvent } from 'react'
import type { RatedAnime, Title } from '../types'
import { formatScore, isAwardWinning, largeImage, realGenres, typeLabel } from '../lib/format'
import { similarTitles } from '../lib/shelves'
import { CloseIcon, ExternalIcon, StarIcon } from './Icons'
import { Poster } from './Poster'
import './DetailModal.css'

interface DetailModalProps {
    item: Title | null
    pool: Title[]
    profile: RatedAnime[]
    onClose: () => void
    onOpen: (item: Title) => void
}

// "More info" panel. Uses the native <dialog>, which gives us Esc-to-close and focus trapping for free.
export function DetailModal({ item, pool, profile, onClose, onOpen }: DetailModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        const dialog = dialogRef.current
        if (dialog === null) {
            return
        }

        if (item !== null && !dialog.open) {
            dialog.showModal()
            document.body.style.overflow = 'hidden'
        }
        if (item === null && dialog.open) {
            dialog.close()
        }
    }, [item])

    // Jump back to the top when switching to a title from "More like this".
    useEffect(() => {
        const dialog = dialogRef.current
        if (dialog !== null) {
            dialog.scrollTop = 0
        }
    }, [item])

    function handleClose() {
        document.body.style.overflow = ''
        onClose()
    }

    // A click on the dark area outside the panel lands on the <dialog> itself.
    function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
        if (event.target === event.currentTarget) {
            dialogRef.current?.close()
        }
    }

    return (
        <dialog ref={dialogRef} className="modal" onClose={handleClose} onClick={handleBackdropClick} aria-labelledby="modal-title">
            {item !== null && (
                <ModalContent item={item} pool={pool} profile={profile} onOpen={onOpen} onClose={() => dialogRef.current?.close()} />
            )}
        </dialog>
    )
}

interface ModalContentProps {
    item: Title
    pool: Title[]
    profile: RatedAnime[]
    onOpen: (item: Title) => void
    onClose: () => void
}

function imageFor(id: number, profile: RatedAnime[]): string {
    for (let i = 0; i < profile.length; i++) {
        if (profile[i].id === id) {
            return profile[i].image ?? ''
        }
    }
    return ''
}

function ModalContent({ item, pool, profile, onOpen, onClose }: ModalContentProps) {
    let ambientStyle = undefined
    if (item.image !== '') {
        ambientStyle = { backgroundImage: `url(${largeImage(item.image)})` }
    }

    const genres = realGenres(item.genres)
    const score = formatScore(item.score)
    const similar = similarTitles(item, pool)
    const isPick = item.match !== undefined

    return (
        <div className="modal-panel">
            <div className="modal-header">
                <div className="modal-ambient" style={ambientStyle} aria-hidden="true" />
                <div className="modal-art" aria-hidden="true">
                    <Poster src={item.image} className="modal-poster" eager />
                </div>
                <div className="modal-shade" aria-hidden="true" />

                <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
                    <CloseIcon />
                </button>

                <div className="modal-heading">
                    <h2 className="modal-title" id="modal-title">
                        {item.title}
                    </h2>
                    <a className="btn btn-light" href={item.url} target="_blank" rel="noreferrer">
                        <ExternalIcon />
                        View on MyAnimeList
                    </a>
                </div>
            </div>

            <div className="modal-body">
                <div className="modal-main">
                    <div className="modal-meta">
                        {isPick && <span className="match">{item.match}% match</span>}
                        {item.year > 0 && <span>{item.year}</span>}
                        {item.type !== '' && <span className="type-badge">{typeLabel(item.type)}</span>}
                        {score !== '' && (
                            <span className="modal-score">
                                <StarIcon />
                                {score} on MyAnimeList
                            </span>
                        )}
                    </div>

                    {isAwardWinning(item.genres) && <p className="modal-award">Award winner</p>}

                    {isPick && item.because !== undefined && item.because.length > 0 && (
                        <section className="modal-why">
                            <h3>Why it's here</h3>
                            <ul>
                                {item.because.map((reason) => {
                                    let strongest = 0
                                    const reasons = item.because ?? []
                                    for (let i = 0; i < reasons.length; i++) {
                                        strongest = Math.max(strongest, reasons[i].weight ?? 0)
                                    }
                                    let share = 0
                                    if (strongest > 0) {
                                        share = ((reason.weight ?? 0) / strongest) * 100
                                    }
                                    return (
                                        <li key={reason.id}>
                                            <Poster src={imageFor(reason.id, profile)} className="why-img" />
                                            <span className="why-text">
                                                You gave <strong>{reason.title}</strong> a {reason.score}
                                            </span>
                                            {strongest > 0 && (
                                                <span className="why-bar" aria-hidden="true">
                                                    <span style={{ width: `${share}%` }} />
                                                </span>
                                            )}
                                        </li>
                                    )
                                })}
                            </ul>
                            <p className="modal-footnote">
                                The titles on your list that raised this pick's score the most, strongest first. The
                                bar shows how much each one added. People who rated them the way you did also rated this
                                one highly.
                            </p>
                        </section>
                    )}

                    {isPick && (item.because === undefined || item.because.length === 0) && (
                        <p className="modal-copy">
                            People who rated your favorites the way you did also rated this one highly. The match
                            percentage compares it with your No. 1 pick.
                        </p>
                    )}

                    {!isPick && (
                        <p className="modal-copy">
                            One of the highest-scored titles on MyAnimeList. Enter your username on the home page to
                            see how well it fits your own ratings.
                        </p>
                    )}
                </div>

                <dl className="modal-facts">
                    {genres.length > 0 && (
                        <div>
                            <dt>Genres</dt>
                            <dd>{genres.join(', ')}</dd>
                        </div>
                    )}
                    {item.type !== '' && (
                        <div>
                            <dt>Format</dt>
                            <dd>{typeLabel(item.type)}</dd>
                        </div>
                    )}
                    {item.year > 0 && (
                        <div>
                            <dt>Released</dt>
                            <dd>{item.year}</dd>
                        </div>
                    )}
                </dl>
            </div>

            {similar.length > 0 && (
                <section className="modal-more">
                    <h3>More like this</h3>
                    <div className="more-grid">
                        {similar.map((other) => (
                            <button type="button" className="more-card" key={other.id} onClick={() => onOpen(other)}>
                                <span className="more-frame">
                                    <Poster src={other.image} className="more-img" />
                                </span>
                                <span className="more-body">
                                    <span className="more-meta">
                                        {other.match !== undefined && <span className="match">{other.match}% match</span>}
                                        {other.year > 0 && <span>{other.year}</span>}
                                    </span>
                                    <span className="more-title">{other.title}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </section>
            )}
        </div>
    )
}
