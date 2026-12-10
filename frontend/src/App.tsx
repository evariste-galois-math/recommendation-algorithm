import { useEffect, useRef, useState } from 'react'
import { fetchPopular, fetchRecommendations } from './api'
import type { PopularAnime, RecommendationResponse, Title } from './types'
import { DetailModal } from './components/DetailModal'
import { Landing } from './components/Landing'
import { Nav } from './components/Nav'
import type { Page } from './components/Nav'
import { LoadingView, Results } from './components/Results'
import './App.css'

type Status = 'idle' | 'loading' | 'error' | 'success'

const SOURCE_URL = 'https://github.com/evariste-galois-math/recommendation-algorithm'
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{2,16}$/
const POPULAR_RETRIES = 3

function wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
        window.setTimeout(resolve, ms)
    })
}

function App() {
    const [page, setPage] = useState<Page>('home')
    const [query, setQuery] = useState<string>('')
    const [status, setStatus] = useState<Status>('idle')
    const [pendingName, setPendingName] = useState<string>('')
    const [data, setData] = useState<RecommendationResponse | null>(null)
    const [errorMessage, setErrorMessage] = useState<string>('')
    const [popular, setPopular] = useState<PopularAnime[]>([])
    const [popularLoaded, setPopularLoaded] = useState<boolean>(false)
    const [selected, setSelected] = useState<Title | null>(null)
    const requestId = useRef<number>(0)

    // Load the home page rows. The server may be asleep, so try a few times before giving up.
    useEffect(() => {
        let cancelled = false

        async function load() {
            for (let attempt = 0; attempt < POPULAR_RETRIES; attempt++) {
                const items = await fetchPopular()
                if (cancelled) {
                    return
                }
                if (items.length > 0) {
                    setPopular(items)
                    break
                }
                await wait(4000)
            }
            if (!cancelled) {
                setPopularLoaded(true)
            }
        }

        load()

        return () => {
            cancelled = true
        }
    }, [])

    useEffect(() => {
        if (page === 'picks' && data !== null) {
            document.title = `Picks for ${data.username} | Anime Recommender`
        } else {
            document.title = 'Anime Recommender'
        }
    }, [page, data])

    function navigate(target: Page) {
        setPage(target)
        setErrorMessage('')
        if (status === 'error') {
            setStatus('idle')
        }
        window.scrollTo({ top: 0 })
    }

    async function search() {
        const trimmed = query.trim()
        if (trimmed === '' || status === 'loading') {
            return
        }

        if (!USERNAME_PATTERN.test(trimmed)) {
            setPage('home')
            setStatus('error')
            setErrorMessage('MyAnimeList usernames are 2 to 16 characters: letters, numbers, underscores or hyphens.')
            return
        }

        requestId.current += 1
        const thisRequest = requestId.current

        setPendingName(trimmed)
        setPage('picks')
        setStatus('loading')
        setErrorMessage('')
        setSelected(null)
        window.scrollTo({ top: 0 })

        try {
            const result = await fetchRecommendations(trimmed)
            if (thisRequest !== requestId.current) {
                return
            }
            setData(result)
            setStatus('success')
            setQuery('')
        } catch (err) {
            if (thisRequest !== requestId.current) {
                return
            }
            let message = 'Something went wrong. Try again in a moment.'
            if (err instanceof Error) {
                message = err.message
            }
            setErrorMessage(message)
            setStatus('error')
            setPage('home')
        }
    }

    function searchAgain() {
        navigate('home')
    }

    // Jump to the charts. If we're on another page, switch first and scroll once it has rendered.
    function showTaste() {
        setPage('picks')
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                const section = document.getElementById('taste')
                if (section !== null) {
                    const top = section.getBoundingClientRect().top + window.scrollY - 56
                    window.scrollTo({ top: top, behavior: 'smooth' })
                }
            })
        })
    }

    // "More like this" draws from whatever list the open title came from.
    let pool: Title[] = popular
    if (selected !== null && selected.match !== undefined && data !== null) {
        pool = data.recommendations
    }

    let resultsFor: string | null = null
    if (data !== null) {
        resultsFor = data.username
    }

    return (
        <div className="shell">
            <a className="skip-link" href="#main">
                Skip to content
            </a>

            <Nav
                page={page}
                resultsFor={resultsFor}
                showSearch={page !== 'home'}
                loading={status === 'loading'}
                query={query}
                onQueryChange={setQuery}
                onSubmit={search}
                onNavigate={navigate}
                onShowTaste={showTaste}
            />

            <main id="main" className="main">
                {page === 'home' && (
                    <Landing
                        popular={popular}
                        popularLoaded={popularLoaded}
                        query={query}
                        loading={status === 'loading'}
                        error={errorMessage}
                        onQueryChange={setQuery}
                        onSubmit={search}
                        onOpen={setSelected}
                    />
                )}

                {page === 'picks' && status === 'loading' && <LoadingView username={pendingName} />}

                {page === 'picks' && status !== 'loading' && data !== null && (
                    <Results data={data} onOpen={setSelected} onSearchAgain={searchAgain} />
                )}

            </main>

            <footer className="footer">
                <p>Anime data and posters from MyAnimeList. Recommendations computed from public MyAnimeList ratings.</p>
                <a href={SOURCE_URL} target="_blank" rel="noreferrer">
                    Source code on GitHub
                </a>
            </footer>

            <DetailModal
                item={selected}
                pool={pool}
                profile={data?.profile ?? []}
                onClose={() => setSelected(null)}
                onOpen={setSelected}
            />
        </div>
    )
}

export default App
