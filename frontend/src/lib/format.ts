import type { RatedAnime, Reason, Title } from '../types'

// MAL serves a bigger version of a poster when you add "l" before the extension.
export function largeImage(url: string): string {
    return url.replace(/\.(jpg|jpeg|png|webp)$/i, 'l.$1')
}

const TYPE_LABELS: Record<string, string> = {
    TV: 'TV',
    MOVIE: 'Movie',
    OVA: 'OVA',
    ONA: 'ONA',
    SPECIAL: 'Special',
    TV_SPECIAL: 'TV special',
}

export function typeLabel(type: string): string {
    const upper = type.toUpperCase()
    if (TYPE_LABELS[upper] !== undefined) {
        return TYPE_LABELS[upper]
    }
    return type
}

// "Award Winning" is a label in the dataset, not a genre, so the genre rows and charts skip it.
export const NON_GENRES: string[] = ['Award Winning']

export function realGenres(genres: string[]): string[] {
    const result: string[] = []
    for (let i = 0; i < genres.length; i++) {
        if (!NON_GENRES.includes(genres[i])) {
            result.push(genres[i])
        }
    }
    return result
}

export function isAwardWinning(genres: string[]): boolean {
    return genres.includes('Award Winning')
}

export function formatScore(score: number | undefined): string {
    if (score === undefined || score <= 0) {
        return ''
    }
    return score.toFixed(2)
}

// "Because you gave Frieren a 10 and Steins;Gate a 9."
export function reasonSentence(because: Reason[] | undefined, limit = 2): string {
    if (because === undefined || because.length === 0) {
        return ''
    }

    const parts: string[] = []
    for (let i = 0; i < because.length && i < limit; i++) {
        parts.push(`${because[i].title} a ${because[i].score}`)
    }

    if (parts.length === 1) {
        return `Because you gave ${parts[0]}.`
    }
    return `Because you gave ${parts[0]} and ${parts[1]}.`
}

export function decadeOf(year: number): number {
    return Math.floor(year / 10) * 10
}

export function pluralize(count: number, singular: string, plural: string): string {
    if (count === 1) {
        return `${count} ${singular}`
    }
    return `${count.toLocaleString()} ${plural}`
}

// Posters of the rated titles behind a pick, for the little stack next to "Because you gave...".
export function reasonImages(item: Title, profile: RatedAnime[], limit: number): { id: number; image: string }[] {
    const result: { id: number; image: string }[] = []
    const reasons = item.because ?? []
    for (let i = 0; i < reasons.length && result.length < limit; i++) {
        for (let p = 0; p < profile.length; p++) {
            if (profile[p].id === reasons[i].id && (profile[p].image ?? '') !== '') {
                result.push({ id: reasons[i].id, image: profile[p].image ?? '' })
            }
        }
    }
    return result
}

// The big banner at the top of the results: the #1 pick, with its poster bleeding in from the right.
