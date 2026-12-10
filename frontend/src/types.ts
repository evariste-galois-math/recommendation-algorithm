// One rated title from the user's own MyAnimeList list, used for the "Why it's here" text.
export interface Reason {
    id: number
    title: string
    score: number
    // How much this rated title added to the pick's score: similarity * (your score - your average).
    weight?: number
}

export interface Recommendation {
    id: number
    title: string
    match: number
    url: string
    image: string
    type: string
    year: number
    genres: string[]
    // Newer server fields. Optional so the page still works against an older backend.
    score?: number
    because?: Reason[]
}

// A title the user rated, joined with genres/year from the dataset (server field "profile").
export interface RatedAnime {
    id: number
    title: string
    score: number
    type: string
    year: number
    genres: string[]
    image?: string
    // Average score on MyAnimeList, for "you vs everyone"
    malScore?: number
}

export interface RecommendationResponse {
    username: string
    watched: number
    covered: number
    recommendations: Recommendation[]
    profile?: RatedAnime[]
}

export interface PopularAnime {
    id: number
    title: string
    image: string
    url: string
    type: string
    year: number
    genres: string[]
    score?: number
}

export interface PopularResponse {
    anime: PopularAnime[]
}

// Anything that can be shown on a card or in the detail modal.
// A popular title has no match or reasons; a recommendation has both.
export interface Title {
    id: number
    title: string
    image: string
    url: string
    type: string
    year: number
    genres: string[]
    score?: number
    match?: number
    because?: Reason[]
}
