import type { RatedAnime, Recommendation } from '../types'
import { realGenres } from './format'

// Plain numbers for the charts. Every function here is pure: data in, chart rows out.

export interface CountRow {
    label: string
    count: number
}

export interface CompareRow {
    label: string
    listShare: number
    picksShare: number
}

// How many titles got each score from 1 to 10.
export function scoreHistogram(profile: RatedAnime[]): CountRow[] {
    const counts: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]

    for (let i = 0; i < profile.length; i++) {
        const score = profile[i].score
        if (score >= 1 && score <= 10) {
            counts[score - 1]++
        }
    }

    const rows: CountRow[] = []
    for (let s = 0; s < counts.length; s++) {
        rows.push({ label: String(s + 1), count: counts[s] })
    }
    return rows
}

export function meanScore(profile: RatedAnime[]): number {
    if (profile.length === 0) {
        return 0
    }

    let sum = 0
    for (let i = 0; i < profile.length; i++) {
        sum += profile[i].score
    }
    return sum / profile.length
}

// Genre counts for any list of titles (used when the server sends no profile).
export function genreCounts(items: { genres: string[] }[], limit = 8): CountRow[] {
    const counts = new Map<string, number>()

    for (let i = 0; i < items.length; i++) {
        const genres = realGenres(items[i].genres)
        for (let g = 0; g < genres.length; g++) {
            counts.set(genres[g], (counts.get(genres[g]) ?? 0) + 1)
        }
    }

    const rows: CountRow[] = []
    counts.forEach((value, key) => {
        rows.push({ label: key, count: value })
    })
    rows.sort((a, b) => b.count - a.count)
    return rows.slice(0, limit)
}

// Share of the user's list vs share of their picks in each genre, as percentages.
// The genres shown are the ones that matter most across both lists combined.
export function genreComparison(
    profile: RatedAnime[],
    picks: Recommendation[],
    limit = 8,
): CompareRow[] {
    if (profile.length === 0 || picks.length === 0) {
        return []
    }

    const listCounts = new Map<string, number>()
    const picksCounts = new Map<string, number>()

    for (let i = 0; i < profile.length; i++) {
        const genres = realGenres(profile[i].genres)
        for (let g = 0; g < genres.length; g++) {
            listCounts.set(genres[g], (listCounts.get(genres[g]) ?? 0) + 1)
        }
    }

    for (let i = 0; i < picks.length; i++) {
        const genres = realGenres(picks[i].genres)
        for (let g = 0; g < genres.length; g++) {
            picksCounts.set(genres[g], (picksCounts.get(genres[g]) ?? 0) + 1)
        }
    }

    const labels = new Set<string>()
    listCounts.forEach((_value, key) => {
        labels.add(key)
    })
    picksCounts.forEach((_value, key) => {
        labels.add(key)
    })

    const rows: CompareRow[] = []
    labels.forEach((label) => {
        rows.push({
            label: label,
            listShare: ((listCounts.get(label) ?? 0) / profile.length) * 100,
            picksShare: ((picksCounts.get(label) ?? 0) / picks.length) * 100,
        })
    })

    rows.sort((a, b) => b.listShare + b.picksShare - (a.listShare + a.picksShare))
    return rows.slice(0, limit)
}

// Match strength of the picks, in bands of 10 points (for the no-profile fallback).
export function matchBands(picks: Recommendation[]): CountRow[] {
    const rows: CountRow[] = []
    for (let low = 0; low < 100; low += 10) {
        rows.push({ label: `${low}–${low + 9}`, count: 0 })
    }
    rows[rows.length - 1].label = '90–100'

    for (let i = 0; i < picks.length; i++) {
        const band = Math.min(9, Math.floor(picks[i].match / 10))
        rows[band].count++
    }

    // Drop empty bands at the low end so the chart starts where the data does.
    let start = 0
    while (start < rows.length - 1 && rows[start].count === 0) {
        start++
    }
    return rows.slice(start)
}
