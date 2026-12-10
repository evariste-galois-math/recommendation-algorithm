import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { SearchIcon } from './Icons'
import './Nav.css'

export type Page = 'home' | 'picks'

interface NavProps {
    page: Page
    resultsFor: string | null
    showSearch: boolean
    loading: boolean
    query: string
    onQueryChange: (value: string) => void
    onSubmit: () => void
    onNavigate: (page: Page) => void
    onShowTaste: () => void
}

export function Nav({
    page,
    resultsFor,
    showSearch,
    loading,
    query,
    onQueryChange,
    onSubmit,
    onNavigate,
    onShowTaste,
}: NavProps) {
    const [scrolled, setScrolled] = useState<boolean>(false)
    const [searchOpen, setSearchOpen] = useState<boolean>(false)
    const inputRef = useRef<HTMLInputElement>(null)

    // The bar is see-through over the hero and turns solid once the page scrolls.
    useEffect(() => {
        function handleScroll() {
            setScrolled(window.scrollY > 24)
        }
        handleScroll()
        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => {
            window.removeEventListener('scroll', handleScroll)
        }
    }, [])

    function openSearch() {
        setSearchOpen(true)
        requestAnimationFrame(() => {
            inputRef.current?.focus()
        })
    }

    function handleBlur() {
        if (query.trim() === '') {
            setSearchOpen(false)
        }
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        onSubmit()
        inputRef.current?.blur()
    }

    let navClass = 'nav'
    if (scrolled) {
        navClass = 'nav nav-solid'
    }

    let searchClass = 'nav-search'
    if (searchOpen || query !== '') {
        searchClass = 'nav-search nav-search-open'
    }

    function linkClass(target: Page): string {
        if (page === target) {
            return 'nav-link nav-link-active'
        }
        return 'nav-link'
    }

    return (
        <header className={navClass}>
            <button type="button" className="wordmark" onClick={() => onNavigate('home')} aria-label="Anime Recommender, home">
                Anime Recommender
            </button>

            <nav className="nav-links" aria-label="Main">
                <button
                    type="button"
                    className={linkClass('home')}
                    aria-current={page === 'home' ? 'page' : undefined}
                    onClick={() => onNavigate('home')}
                >
                    Home
                </button>
                {resultsFor !== null && (
                    <button
                        type="button"
                        className={linkClass('picks')}
                        aria-current={page === 'picks' ? 'page' : undefined}
                        onClick={() => onNavigate('picks')}
                    >
                        Your picks
                    </button>
                )}
                {resultsFor !== null && (
                    <button type="button" className="nav-link" onClick={onShowTaste}>
                        Your taste
                    </button>
                )}
            </nav>

            <div className="nav-end">
                {showSearch && (
                    <form className={searchClass} role="search" onSubmit={handleSubmit}>
                        <button type="button" className="nav-search-toggle" onClick={openSearch} aria-label="Search another username">
                            <SearchIcon />
                        </button>
                        <input
                            ref={inputRef}
                            type="search"
                            name="mal-handle"
                            value={query}
                            onChange={(event) => onQueryChange(event.target.value)}
                            onFocus={() => setSearchOpen(true)}
                            onBlur={handleBlur}
                            placeholder="MyAnimeList username"
                            maxLength={16}
                            autoComplete="off"
                            autoCapitalize="off"
                            autoCorrect="off"
                            spellCheck={false}
                            enterKeyHint="search"
                            aria-label="MyAnimeList username"
                            data-1p-ignore
                            data-lpignore="true"
                        />
                        {loading && <span className="spinner" aria-hidden="true" />}
                    </form>
                )}

                {resultsFor !== null && (
                    <button
                        type="button"
                        className="avatar"
                        onClick={() => onNavigate('picks')}
                        aria-label={`Picks for ${resultsFor}`}
                        title={resultsFor}
                    >
                        {resultsFor.charAt(0).toUpperCase()}
                    </button>
                )}
            </div>
        </header>
    )
}
