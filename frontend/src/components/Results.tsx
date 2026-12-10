import { useEffect, useState } from 'react'
import { resultShelves } from '../lib/shelves'
import type { RecommendationResponse, Title } from '../types'
import { FeatureHero, FeatureHeroSkeleton } from './FeatureHero'
import { ShelfRow, SkeletonShelf } from './Shelf'
import { TasteSection } from './TasteSection'
import './Results.css'

interface ResultsProps {
    data: RecommendationResponse
    onOpen: (item: Title) => void
    onSearchAgain: () => void
}

export function Results({ data, onOpen, onSearchAgain }: ResultsProps) {
    const recs = data.recommendations

    if (recs.length === 0) {
        return (
            <section className="results-empty">
                <h1>No picks for {data.username} yet.</h1>
                <p>
                    None of the anime {data.username} has scored are in our data. Score a few more titles on
                    MyAnimeList, especially well-known ones, then search again.
                </p>
                <button type="button" className="btn btn-light" onClick={onSearchAgain}>
                    Try another username
                </button>
            </section>
        )
    }

    const shelves = resultShelves(data.username, recs)
    const before = shelves.slice(0, 2)
    const after = shelves.slice(2)

    return (
        <div className="results">
            <FeatureHero item={recs[0]} username={data.username} profile={data.profile ?? []} onMoreInfo={onOpen} />

            <div className="results-rows results-rows-lead">
                {before.map((shelf) => (
                    <ShelfRow key={shelf.key} shelf={shelf} onOpen={onOpen} />
                ))}
            </div>

            <TasteSection data={data} onOpen={onOpen} />

            <div className="results-rows">
                {after.map((shelf) => (
                    <ShelfRow key={shelf.key} shelf={shelf} onOpen={onOpen} />
                ))}
            </div>
        </div>
    )
}

interface LoadingViewProps {
    username: string
}

// Render's free tier sleeps, so after a few seconds we say why it's slow instead of leaving a spinner.
export function LoadingView({ username }: LoadingViewProps) {
    const [slow, setSlow] = useState<boolean>(false)

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setSlow(true)
        }, 6000)
        return () => {
            window.clearTimeout(timer)
        }
    }, [])

    let message = `Reading ${username}'s list and scoring titles they haven't seen.`
    if (slow) {
        message = 'Still working. The server sleeps when nobody is using it, so the first search can take up to a minute.'
    }

    return (
        <div className="results">
            <p className="loading-status" role="status">
                <span className="loading-dot" aria-hidden="true" />
                {message}
            </p>
            <FeatureHeroSkeleton />
            <div className="results-rows results-rows-lead">
                <SkeletonShelf ranked />
                <SkeletonShelf />
            </div>
        </div>
    )
}
