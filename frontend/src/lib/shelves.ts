import type { PopularAnime, Recommendation, Title } from '../types'
import { realGenres } from './format'

// A shelf is one horizontal row on the page.
export interface Shelf {
    key: string
    title: string
    items: Title[]
    ranked: boolean
}

const MIN_ROW = 4

interface Group {
    label: string
    items: Title[]
}

// Counts items per key, keeping the order items first appear in.
function groupBy(items: Title[], keysFor: (item: Title) => string[]): Group[] {
    const groups: Group[] = []
    const indexByKey = new Map<string, number>()

    for (let i = 0; i < items.length; i++) {
        const keys = keysFor(items[i])
        for (let k = 0; k < keys.length; k++) {
            const key = keys[k]
            let index = indexByKey.get(key)
            if (index === undefined) {
                index = groups.length
                indexByKey.set(key, index)
                groups.push({ label: key, items: [] })
            }
            groups[index].items.push(items[i])
        }
    }

    return groups
}

function biggestFirst(groups: Group[]): Group[] {
    const copy = groups.slice()
    copy.sort((a, b) => b.items.length - a.items.length)
    return copy
}

// Rows for a user's results, in the order they appear under the hero.
export function resultShelves(username: string, recs: Recommendation[]): Shelf[] {
    const shelves: Shelf[] = []

    shelves.push({
        key: 'top',
        title: `Top 10 for ${username}`,
        items: recs.slice(0, 10),
        ranked: true,
    })

    // "Because you gave X a 10" rows: group each pick by the rated title that helped it most.
    const byReason = biggestFirst(
        groupBy(recs, (item) => {
            if (item.because === undefined || item.because.length === 0) {
                return []
            }
            return [item.because[0].title]
        }),
    )

    let reasonRows = 0
    for (let i = 0; i < byReason.length && reasonRows < 3; i++) {
        if (byReason[i].items.length >= MIN_ROW) {
            shelves.push({
                key: `because-${byReason[i].label}`,
                title: `Because you liked ${byReason[i].label}`,
                items: byReason[i].items,
                ranked: false,
            })
            reasonRows++
        }
    }

    const byGenre = biggestFirst(groupBy(recs, (item) => realGenres(item.genres)))

    let genreRows = 0
    for (let i = 0; i < byGenre.length && genreRows < 3; i++) {
        if (byGenre[i].items.length >= MIN_ROW) {
            shelves.push({
                key: `genre-${byGenre[i].label}`,
                title: `${byGenre[i].label} picks`,
                items: byGenre[i].items,
                ranked: false,
            })
            genreRows++
        }
    }

    const movies: Title[] = []
    for (let i = 0; i < recs.length; i++) {
        if (recs[i].type.toUpperCase() === 'MOVIE') {
            movies.push(recs[i])
        }
    }
    if (movies.length >= MIN_ROW) {
        shelves.push({ key: 'movies', title: 'Movies for one sitting', items: movies, ranked: false })
    }

    if (recs.length > 10) {
        shelves.push({
            key: 'all',
            title: `All ${recs.length} picks`,
            items: recs,
            ranked: false,
        })
    }

    return shelves
}

// Rows for the landing page, built from the server's /popular list.
export function popularShelves(popular: PopularAnime[]): Shelf[] {
    const shelves: Shelf[] = []
    if (popular.length === 0) {
        return shelves
    }

    shelves.push({
        key: 'top',
        title: 'Top 10 on MyAnimeList',
        items: popular.slice(0, 10),
        ranked: true,
    })

    const series: Title[] = []
    const movies: Title[] = []
    for (let i = 0; i < popular.length; i++) {
        if (popular[i].type.toUpperCase() === 'MOVIE') {
            movies.push(popular[i])
        } else {
            series.push(popular[i])
        }
    }

    if (series.length >= MIN_ROW) {
        shelves.push({ key: 'series', title: 'Series people rate highest', items: series, ranked: false })
    }
    if (movies.length >= MIN_ROW) {
        shelves.push({ key: 'movies', title: 'Movies people rate highest', items: movies, ranked: false })
    }

    const byGenre = biggestFirst(groupBy(popular, (item) => realGenres(item.genres)))
    let genreRows = 0
    for (let i = 0; i < byGenre.length && genreRows < 2; i++) {
        if (byGenre[i].items.length >= MIN_ROW) {
            shelves.push({
                key: `genre-${byGenre[i].label}`,
                title: byGenre[i].label,
                items: byGenre[i].items,
                ranked: false,
            })
            genreRows++
        }
    }

    return shelves
}

// "More like this" in the detail modal: titles from the same pool that share the most genres.
export function similarTitles(item: Title, pool: Title[], limit = 6): Title[] {
    const genres = realGenres(item.genres)
    const scored: { title: Title; shared: number; position: number }[] = []

    for (let i = 0; i < pool.length; i++) {
        const other = pool[i]
        if (other.id === item.id) {
            continue
        }

        let shared = 0
        for (let g = 0; g < other.genres.length; g++) {
            if (genres.includes(other.genres[g])) {
                shared++
            }
        }

        if (shared > 0) {
            scored.push({ title: other, shared: shared, position: i })
        }
    }

    scored.sort((a, b) => {
        if (b.shared !== a.shared) {
            return b.shared - a.shared
        }
        return a.position - b.position
    })

    const result: Title[] = []
    for (let i = 0; i < scored.length && i < limit; i++) {
        result.push(scored[i].title)
    }
    return result
}
