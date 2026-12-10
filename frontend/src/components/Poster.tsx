import type { SyntheticEvent } from 'react'
import { largeImage } from '../lib/format'

interface PosterProps {
    src: string
    className: string
    alt?: string
    eager?: boolean
}

// Tries MAL's large image first, then falls back to the normal one if it 404s.
export function Poster({ src, className, alt = '', eager = false }: PosterProps) {
    if (src === '') {
        return <span className={`${className} poster-empty`} aria-hidden="true" />
    }

    function handleError(event: SyntheticEvent<HTMLImageElement>) {
        const image = event.currentTarget
        if (image.dataset.fallback === 'true') {
            image.classList.add('poster-broken')
            return
        }
        image.dataset.fallback = 'true'
        image.src = src
    }

    let loading: 'eager' | 'lazy' = 'lazy'
    if (eager) {
        loading = 'eager'
    }

    return (
        <img
            className={className}
            src={largeImage(src)}
            alt={alt}
            loading={loading}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={handleError}
        />
    )
}
