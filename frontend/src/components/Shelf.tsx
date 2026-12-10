import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { Shelf } from '../lib/shelves'
import type { Title } from '../types'
import { typeLabel } from '../lib/format'
import { ChevronIcon } from './Icons'
import { Poster } from './Poster'
import './Shelf.css'

interface TitleCardProps {
    item: Title
    rank?: number
    onOpen: (item: Title) => void
}

function TitleCard({ item, rank, onOpen }: TitleCardProps) {
    let label = item.title
    if (item.match !== undefined) {
        label = `${item.title}, ${item.match}% match`
    }
    if (rank !== undefined) {
        label = `Number ${rank}: ${label}`
    }

    let className = 'card'
    if (rank !== undefined) {
        className = 'card card-ranked'
    }

    return (
        <button type="button" className={className} onClick={() => onOpen(item)} aria-label={label}>
            {rank !== undefined && (
                <span className="card-rank" aria-hidden="true">
                    {rank}
                </span>
            )}
            <span className="card-frame">
                <Poster src={item.image} className="card-img" />
                <span className="card-info" aria-hidden="true">
                    <span className="card-title">{item.title}</span>
                    <span className="card-meta">
                        {item.match !== undefined && <span className="match">{item.match}% match</span>}
                        {item.year > 0 && <span>{item.year}</span>}
                        {item.type !== '' && <span className="type-badge">{typeLabel(item.type)}</span>}
                    </span>
                </span>
            </span>
        </button>
    )
}

interface ShelfRowProps {
    shelf: Shelf
    onOpen: (item: Title) => void
}

// One horizontal row of posters. Scrolls with touch, trackpad, or the arrow buttons.
export function ShelfRow({ shelf, onOpen }: ShelfRowProps) {
    const trackRef = useRef<HTMLDivElement>(null)
    const titleId = useId()
    const [canPrev, setCanPrev] = useState<boolean>(false)
    const [canNext, setCanNext] = useState<boolean>(false)
    const [pages, setPages] = useState<number>(1)
    const [page, setPage] = useState<number>(0)

    // Updates the arrows and the little page dashes from the current scroll position.
    const updateArrows = useCallback(() => {
        const track = trackRef.current
        if (track === null) {
            return
        }
        const maxScroll = track.scrollWidth - track.clientWidth
        setCanPrev(track.scrollLeft > 4)
        setCanNext(track.scrollLeft < maxScroll - 4)

        const count = Math.max(1, Math.ceil(track.scrollWidth / track.clientWidth - 0.05))
        setPages(count)
        if (maxScroll <= 0) {
            setPage(0)
        } else {
            setPage(Math.round((track.scrollLeft / maxScroll) * (count - 1)))
        }
    }, [])

    useEffect(() => {
        const track = trackRef.current
        if (track === null) {
            return
        }

        updateArrows()
        const observer = new ResizeObserver(updateArrows)
        observer.observe(track)

        return () => {
            observer.disconnect()
        }
    }, [updateArrows, shelf.items.length])

    function scrollPage(direction: number) {
        const track = trackRef.current
        if (track === null) {
            return
        }
        track.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: 'smooth' })
    }

    let rowClass = 'shelf'
    if (shelf.ranked) {
        rowClass = 'shelf shelf-ranked'
    }

    return (
        <section className={rowClass} aria-labelledby={titleId}>
            <div className="shelf-head">
                <h2 className="shelf-title" id={titleId}>
                    {shelf.title}
                </h2>
                {pages > 1 && (
                    <span className="shelf-pages" aria-hidden="true">
                        {Array.from({ length: pages }, (_value, index) => (
                            <span key={index} className={index === page ? 'shelf-page shelf-page-current' : 'shelf-page'} />
                        ))}
                    </span>
                )}
            </div>
            <div className="shelf-viewport">
                <button
                    type="button"
                    className="shelf-arrow shelf-arrow-prev"
                    onClick={() => scrollPage(-1)}
                    hidden={!canPrev}
                    aria-label={`Scroll ${shelf.title} left`}
                    tabIndex={-1}
                >
                    <ChevronIcon direction="left" />
                </button>

                <div className="shelf-track" ref={trackRef} onScroll={updateArrows}>
                    {shelf.items.map((item, index) => {
                        let rank: number | undefined = undefined
                        if (shelf.ranked) {
                            rank = index + 1
                        }
                        return <TitleCard key={item.id} item={item} rank={rank} onOpen={onOpen} />
                    })}
                </div>

                <button
                    type="button"
                    className="shelf-arrow shelf-arrow-next"
                    onClick={() => scrollPage(1)}
                    hidden={!canNext}
                    aria-label={`Scroll ${shelf.title} right`}
                    tabIndex={-1}
                >
                    <ChevronIcon direction="right" />
                </button>
            </div>
        </section>
    )
}

interface SkeletonShelfProps {
    ranked?: boolean
}

export function SkeletonShelf({ ranked = false }: SkeletonShelfProps) {
    const cards: number[] = []
    for (let i = 0; i < 8; i++) {
        cards.push(i)
    }

    let rowClass = 'shelf'
    if (ranked) {
        rowClass = 'shelf shelf-ranked'
    }

    return (
        <div className={rowClass} aria-hidden="true">
            <span className="shelf-title-skeleton skeleton" />
            <div className="shelf-viewport">
                <div className="shelf-track">
                    {cards.map((index) => (
                        <span className="card" key={index}>
                            <span className="card-frame skeleton" />
                        </span>
                    ))}
                </div>
            </div>
        </div>
    )
}
