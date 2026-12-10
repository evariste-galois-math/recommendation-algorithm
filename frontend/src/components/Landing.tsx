import type { FormEvent } from 'react'
import { popularShelves } from '../lib/shelves'
import type { PopularAnime, Title } from '../types'
import { ChevronIcon } from './Icons'
import { Poster } from './Poster'
import { ShelfRow, SkeletonShelf } from './Shelf'
import './Landing.css'

const WALL_TILES = 72

interface LandingProps {
    popular: PopularAnime[]
    popularLoaded: boolean
    query: string
    loading: boolean
    error: string
    onQueryChange: (value: string) => void
    onSubmit: () => void
    onOpen: (item: Title) => void
}

interface PosterWallProps {
    popular: PopularAnime[]
}

// A tilted wall of posters behind the headline. Repeats the popular list to fill the grid.
function PosterWall({ popular }: PosterWallProps) {
    const tiles: { key: string; image: string }[] = []

    for (let i = 0; i < WALL_TILES; i++) {
        if (popular.length > 0) {
            const item = popular[(i * 7) % popular.length]
            tiles.push({ key: `${item.id}-${i}`, image: item.image })
        } else {
            tiles.push({ key: `empty-${i}`, image: '' })
        }
    }

    return (
        <div className="wall" aria-hidden="true">
            <div className="wall-grid">
                {tiles.map((tile) => {
                    if (tile.image === '') {
                        return <span className="wall-tile skeleton" key={tile.key} />
                    }
                    return <Poster key={tile.key} src={tile.image} className="wall-tile" eager />
                })}
            </div>
        </div>
    )
}

export function Landing({
    popular,
    popularLoaded,
    query,
    loading,
    error,
    onQueryChange,
    onSubmit,
    onOpen,
}: LandingProps) {
    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        onSubmit()
    }

    const shelves = popularShelves(popular)

    let buttonText = 'Get my picks'
    if (loading) {
        buttonText = 'Finding picks'
    }

    return (
        <>
            <section className="landing-hero">
                <PosterWall popular={popular} />
                <div className="landing-shade" />

                <div className="landing-content">
                    <h1 className="landing-title">Anime picked from your own ratings.</h1>
                    <p className="landing-lede">
                        Enter your MyAnimeList username. We read the scores you've given and find the
                        shows that people with the same taste rated highest.
                    </p>

                    <form className="landing-form" role="search" onSubmit={handleSubmit}>
                        <label className="field">
                            <input
                                type="text"
                                name="mal-handle"
                                value={query}
                                onChange={(event) => onQueryChange(event.target.value)}
                                placeholder=" "
                                maxLength={16}
                                autoFocus
                                autoComplete="off"
                                autoCapitalize="off"
                                autoCorrect="off"
                                spellCheck={false}
                                enterKeyHint="go"
                                aria-invalid={error !== ''}
                                aria-describedby="landing-note"
                                data-1p-ignore
                                data-lpignore="true"
                            />
                            <span className="field-label">MyAnimeList username</span>
                        </label>
                        <button type="submit" className="btn btn-accent landing-submit" disabled={loading}>
                            {loading && <span className="btn-spinner" aria-hidden="true" />}
                            {buttonText}
                            {!loading && <ChevronIcon direction="right" />}
                        </button>
                    </form>

                    {error !== '' && (
                        <p className="landing-error" role="alert">
                            {error}
                        </p>
                    )}

                    <p className="landing-note" id="landing-note">
                        Your anime list has to be public on MyAnimeList.
                    </p>
                </div>
            </section>

            <div className="landing-shelves">
                {!popularLoaded && (
                    <>
                        <SkeletonShelf ranked />
                        <SkeletonShelf />
                    </>
                )}
                {shelves.map((shelf) => (
                    <ShelfRow key={shelf.key} shelf={shelf} onOpen={onOpen} />
                ))}
            </div>
        </>
    )
}
