import type { RatedAnime, Title } from '../types'
import { formatScore, largeImage, realGenres, reasonImages, reasonSentence, typeLabel } from '../lib/format'
import { ExternalIcon, InfoIcon, StarIcon } from './Icons'
import { Poster } from './Poster'
import './FeatureHero.css'

interface FeatureHeroProps {
    item: Title
    username: string
    profile: RatedAnime[]
    onMoreInfo: (item: Title) => void
}

export function FeatureHero({ item, username, profile, onMoreInfo }: FeatureHeroProps) {
    let ambientStyle = undefined
    if (item.image !== '') {
        ambientStyle = { backgroundImage: `url(${largeImage(item.image)})` }
    }

    const reason = reasonSentence(item.because)
    const avatars = reasonImages(item, profile, 2)
    const genres = realGenres(item.genres).slice(0, 4).join(', ')
    const score = formatScore(item.score)

    // Long titles get a smaller size so they don't push the buttons off screen.
    let titleClass = 'feature-title'
    if (item.title.length > 32) {
        titleClass = 'feature-title feature-title-long'
    }

    return (
        <section className="feature" aria-labelledby="feature-title">
            <div className="feature-ambient" style={ambientStyle} aria-hidden="true" />
            <div className="feature-art" aria-hidden="true">
                <Poster src={item.image} className="feature-poster" eager />
            </div>
            <div className="feature-shade" aria-hidden="true" />

            <div className="feature-content">
                <p className="feature-kicker">
                    <span className="top-badge" aria-hidden="true">
                        <span>Top</span>
                        <span>10</span>
                    </span>
                    <span>No. 1 pick for {username}</span>
                </p>

                <h1 className={titleClass} id="feature-title">
                    {item.title}
                </h1>

                <div className="feature-meta">
                    {item.match !== undefined && <span className="match">{item.match}% match</span>}
                    {item.year > 0 && <span>{item.year}</span>}
                    {item.type !== '' && <span className="type-badge">{typeLabel(item.type)}</span>}
                    {score !== '' && (
                        <span className="feature-score" title="Average score on MyAnimeList">
                            <StarIcon />
                            {score}
                        </span>
                    )}
                </div>

                {reason !== '' && (
                    <div className="feature-why">
                        {avatars.length > 0 && (
                            <span className="avatar-stack" aria-hidden="true">
                                {avatars.map((avatar) => (
                                    <Poster key={avatar.id} src={avatar.image} className="avatar-stack-img" />
                                ))}
                            </span>
                        )}
                        <p>{reason}</p>
                    </div>
                )}
                {genres !== '' && <p className="feature-genres">{genres}</p>}

                <div className="feature-actions">
                    <a className="btn btn-light" href={item.url} target="_blank" rel="noreferrer">
                        <ExternalIcon />
                        View on MyAnimeList
                    </a>
                    <button type="button" className="btn btn-muted" onClick={() => onMoreInfo(item)}>
                        <InfoIcon />
                        More info
                    </button>
                </div>
            </div>
        </section>
    )
}

export function FeatureHeroSkeleton() {
    return (
        <section className="feature feature-skeleton" aria-hidden="true">
            <div className="feature-content">
                <span className="skeleton sk-line sk-kicker" />
                <span className="skeleton sk-line sk-title" />
                <span className="skeleton sk-line sk-title sk-title-short" />
                <span className="skeleton sk-line sk-meta" />
                <div className="feature-actions">
                    <span className="skeleton sk-button" />
                    <span className="skeleton sk-button" />
                </div>
            </div>
        </section>
    )
}
