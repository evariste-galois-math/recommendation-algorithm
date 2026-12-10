import type { PopularAnime, PopularResponse, RecommendationResponse } from './types'

const API_BASE: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

// 40 gives enough titles to fill a top 10 plus a few themed rows.
// The server caps this at 50.
export async function fetchRecommendations(
    username: string,
    limit = 40,
): Promise<RecommendationResponse> {
    const url = `${API_BASE}/recommendations?username=${encodeURIComponent(username)}&limit=${limit}`

    let response: Response
    try {
        response = await fetch(url)
    } catch {
        throw new Error("Couldn't reach the server. Check your connection and try again.")
    }

    if (!response.ok) {
        let message = 'Something went wrong on the server. Try again in a moment.'
        try {
            const body = await response.json()
            if (typeof body.error === 'string') {
                message = body.error
            }
        } catch {
            message = 'Something went wrong on the server. Try again in a moment.'
        }
        throw new Error(message)
    }

    const data: RecommendationResponse = await response.json()
    return data
}

export async function fetchPopular(): Promise<PopularAnime[]> {
    try {
        const response = await fetch(`${API_BASE}/popular`)
        if (!response.ok) {
            return []
        }
        const data: PopularResponse = await response.json()
        return data.anime
    } catch {
        return []
    }
}
