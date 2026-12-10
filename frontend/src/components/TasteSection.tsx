import type { RecommendationResponse, Title } from '../types'
import { genreComparison, genreCounts, matchBands, meanScore, scoreHistogram } from '../lib/taste'
import { pluralize } from '../lib/format'
import { ColumnChart } from './charts/ColumnChart'
import { GenreRadar } from './charts/GenreRadar'
import type { RadarRow } from './charts/GenreRadar'
import { ScoreGap } from './charts/ScoreGap'
import { TasteGraphChart } from './charts/TasteGraph'
import { TimelineSwarm } from './charts/TimelineSwarm'
import './TasteSection.css'

interface TasteSectionProps {
    data: RecommendationResponse
    onOpen: (item: Title) => void
}

interface Stat {
    value: string
    label: string
}

function StatRow({ stats }: { stats: Stat[] }) {
    return (
        <dl className="stats">
            {stats.map((stat) => (
                <div className="stat" key={stat.label}>
                    <dt>{stat.label}</dt>
                    <dd>{stat.value}</dd>
                </div>
            ))}
        </dl>
    )
}

// Charts about the user's taste. Uses their rated list when the server sends it ("profile"),
// and falls back to charts about the picks alone when it doesn't.
export function TasteSection({ data, onOpen }: TasteSectionProps) {
    const picks = data.recommendations
    const profile = data.profile ?? []

    let hasReasons = false
    for (let i = 0; i < picks.length; i++) {
        const reasons = picks[i].because ?? []
        if (reasons.length > 0) {
            hasReasons = true
        }
    }

    if (profile.length > 0) {
        const mean = meanScore(profile)

        const radarRows: RadarRow[] = []
        const comparison = genreComparison(profile, picks, 8)
        for (let i = 0; i < comparison.length; i++) {
            radarRows.push({ label: comparison[i].label, list: comparison[i].listShare, picks: comparison[i].picksShare })
        }

        return (
            <section className="taste" id="taste" aria-labelledby="taste-title">
                <div className="taste-top">
                    <div className="taste-head">
                        <h2 id="taste-title">Your taste</h2>
                        <p>
                            Built from the {pluralize(profile.length, 'title', 'titles')} {data.username} has scored on
                            MyAnimeList, and the {pluralize(picks.length, 'pick', 'picks')} they led to.
                        </p>
                        <StatRow
                            stats={[
                                { value: profile.length.toLocaleString(), label: 'Titles scored' },
                                { value: mean.toFixed(1), label: 'Your average score' },
                                { value: `${data.covered.toLocaleString()} of ${data.watched.toLocaleString()}`, label: 'Found in our data' },
                                { value: picks.length.toLocaleString(), label: 'Picks' },
                            ]}
                        />
                    </div>
                    <ColumnChart
                        title="Your scores"
                        subtitle="How many titles you gave each score"
                        rows={scoreHistogram(profile)}
                        color="var(--series-list)"
                        xName="Score"
                        unit={['title', 'titles']}
                        marker={{ position: mean - 1, label: `Average ${mean.toFixed(1)}` }}
                    />
                </div>

                {hasReasons && (
                    <div className="taste-feature">
                        <TasteGraphChart picks={picks} profile={profile} onOpen={onOpen} />
                    </div>
                )}

                <div className="taste-grid">
                    <GenreRadar rows={radarRows} />
                    <ScoreGap profile={profile} />
                </div>

                <div className="taste-feature">
                    <TimelineSwarm profile={profile} picks={picks} onOpen={onOpen} />
                </div>
            </section>
        )
    }

    // Older server without the profile field: describe the picks instead.
    const radarRows: RadarRow[] = []
    const counts = genreCounts(picks, 8)
    for (let i = 0; i < counts.length; i++) {
        radarRows.push({ label: counts[i].label, picks: (counts[i].count / Math.max(1, picks.length)) * 100 })
    }

    return (
        <section className="taste" id="taste" aria-labelledby="taste-title">
            <div className="taste-top">
                <div className="taste-head">
                    <h2 id="taste-title">Your picks, by the numbers</h2>
                    <p>
                        {pluralize(picks.length, 'pick', 'picks')} from the {pluralize(data.covered, 'title', 'titles')} on{' '}
                        {data.username}'s list that are in our data.
                    </p>
                    <StatRow
                        stats={[
                            { value: picks.length.toLocaleString(), label: 'Picks' },
                            { value: data.watched.toLocaleString(), label: 'Titles on your list' },
                            { value: data.covered.toLocaleString(), label: 'Found in our data' },
                        ]}
                    />
                </div>
                <ColumnChart
                    title="Match strength"
                    subtitle="Picks in each match range, in percent"
                    rows={matchBands(picks)}
                    color="var(--series-picks)"
                    xName="Match"
                    unit={['pick', 'picks']}
                />
            </div>

            <div className="taste-grid">
                <GenreRadar rows={radarRows} />
                <TimelineSwarm profile={[]} picks={picks} onOpen={onOpen} />
            </div>
        </section>
    )
}
