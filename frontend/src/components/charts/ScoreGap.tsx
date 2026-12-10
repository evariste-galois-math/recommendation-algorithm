import { useState } from 'react'
import type { RatedAnime } from '../../types'
import { ChartFrame, ChartTooltip } from './ChartFrame'
import type { TooltipState } from './ChartFrame'

interface ScoreGapProps {
    profile: RatedAnime[]
}

interface GapRow {
    title: string
    you: number
    mal: number
    diff: number
}

const YOU_COLOR = 'var(--series-list)'
const MAL_COLOR = '#8c8c8c'
const ROW_H = 30
const GROUP_H = 26

function signed(value: number): string {
    const rounded = Math.round(value * 10) / 10
    if (rounded > 0) {
        return `+${rounded.toFixed(1)}`
    }
    if (rounded < 0) {
        return `−${Math.abs(rounded).toFixed(1)}`
    }
    return '0.0'
}

function shortTitle(title: string, max: number): string {
    if (title.length <= max) {
        return title
    }
    return `${title.slice(0, max - 1).trimEnd()}…`
}

// The titles where your score is furthest from the MyAnimeList average, both ways.
function pickGaps(profile: RatedAnime[], perSide: number): { higher: GapRow[]; lower: GapRow[] } {
    const rows: GapRow[] = []
    for (let i = 0; i < profile.length; i++) {
        const mal = profile[i].malScore ?? 0
        if (mal > 0) {
            rows.push({ title: profile[i].title, you: profile[i].score, mal: mal, diff: profile[i].score - mal })
        }
    }

    rows.sort((a, b) => b.diff - a.diff)

    const higher: GapRow[] = []
    for (let i = 0; i < rows.length && higher.length < perSide; i++) {
        if (rows[i].diff > 0.05) {
            higher.push(rows[i])
        }
    }

    const lower: GapRow[] = []
    for (let i = rows.length - 1; i >= 0 && lower.length < perSide; i--) {
        if (rows[i].diff < -0.05) {
            lower.push(rows[i])
        }
    }

    return { higher: higher, lower: lower }
}

interface GapCanvasProps {
    higher: GapRow[]
    lower: GapRow[]
    width: number
}

function GapCanvas({ higher, lower, width }: GapCanvasProps) {
    const [tip, setTip] = useState<TooltipState | null>(null)
    const [active, setActive] = useState<string>('')

    const labelW = Math.min(180, Math.round(width * 0.36))
    const plotX = labelW + 14
    const plotRight = width - 48
    const plotW = plotRight - plotX

    let low = 10
    const all = higher.concat(lower)
    for (let i = 0; i < all.length; i++) {
        low = Math.min(low, all[i].you, all[i].mal)
    }
    const minScore = Math.max(1, Math.floor(low) - 1)

    function xFor(score: number): number {
        return plotX + ((score - minScore) / (10 - minScore)) * plotW
    }

    const ticks: number[] = []
    for (let t = minScore; t <= 10; t++) {
        if ((10 - t) % 2 === 0 || 10 - minScore <= 5) {
            ticks.push(t)
        }
    }

    const groups: { name: string; rows: GapRow[] }[] = []
    if (higher.length > 0) {
        groups.push({ name: 'You rated higher than most', rows: higher })
    }
    if (lower.length > 0) {
        groups.push({ name: 'You rated lower than most', rows: lower })
    }

    let height = 26
    for (let g = 0; g < groups.length; g++) {
        height += GROUP_H + groups[g].rows.length * ROW_H
    }

    const axisY = height - 22
    let cursor = 0

    return (
        <>
            <svg width={width} height={height} role="img" aria-label="Your scores against the MyAnimeList average. Use the table button for every value.">
                {ticks.map((t) => (
                    <g key={t}>
                        <line x1={xFor(t)} x2={xFor(t)} y1={0} y2={axisY - 4} stroke="var(--grid)" strokeWidth={1} shapeRendering="crispEdges" />
                        <text x={xFor(t)} y={axisY + 12} textAnchor="middle" className="chart-axis-text">
                            {t}
                        </text>
                    </g>
                ))}

                {groups.map((group) => {
                    const groupTop = cursor
                    cursor += GROUP_H + group.rows.length * ROW_H
                    return (
                        <g key={group.name}>
                            <text x={0} y={groupTop + 17} className="gap-group-text">
                                {group.name}
                            </text>
                            {group.rows.map((row, index) => {
                                const cy = groupTop + GROUP_H + index * ROW_H + ROW_H / 2
                                const youX = xFor(row.you)
                                const malX = xFor(row.mal)
                                const lit = active === '' || active === row.title
                                return (
                                    <g key={row.title} opacity={lit ? 1 : 0.4}>
                                        <text x={labelW} y={cy} dy="0.32em" textAnchor="end" className="chart-label-text">
                                            {shortTitle(row.title, Math.max(12, Math.floor(labelW / 7.4)))}
                                        </text>
                                        <line
                                            x1={Math.min(youX, malX)}
                                            x2={Math.max(youX, malX)}
                                            y1={cy}
                                            y2={cy}
                                            stroke="var(--ink-3)"
                                            strokeWidth={2}
                                            strokeLinecap="round"
                                        />
                                        <circle cx={malX} cy={cy} r={5} fill={MAL_COLOR} stroke="var(--surface)" strokeWidth={2} />
                                        <circle cx={youX} cy={cy} r={6.5} fill={YOU_COLOR} stroke="var(--surface)" strokeWidth={2} />
                                        <text x={width} y={cy} dy="0.32em" textAnchor="end" className="chart-value-text">
                                            {signed(row.diff)}
                                        </text>
                                        <rect
                                            className="chart-hit"
                                            x={0}
                                            y={cy - ROW_H / 2}
                                            width={width}
                                            height={ROW_H}
                                            tabIndex={0}
                                            aria-label={`${row.title}: you ${row.you}, MyAnimeList average ${row.mal.toFixed(2)}`}
                                            onPointerEnter={() => {
                                                setActive(row.title)
                                                setTip({ x: Math.max(youX, malX), y: cy - 6, value: `You ${row.you}, average ${row.mal.toFixed(2)}`, label: row.title })
                                            }}
                                            onPointerLeave={() => {
                                                setActive('')
                                                setTip(null)
                                            }}
                                            onFocus={() => {
                                                setActive(row.title)
                                                setTip({ x: Math.max(youX, malX), y: cy - 6, value: `You ${row.you}, average ${row.mal.toFixed(2)}`, label: row.title })
                                            }}
                                            onBlur={() => {
                                                setActive('')
                                                setTip(null)
                                            }}
                                        />
                                    </g>
                                )
                            })}
                        </g>
                    )
                })}

                <line x1={plotX} x2={plotRight} y1={axisY - 4} y2={axisY - 4} stroke="var(--axis)" strokeWidth={1} shapeRendering="crispEdges" />
            </svg>
            <ChartTooltip tip={tip} width={width} />
        </>
    )
}

export function ScoreGap({ profile }: ScoreGapProps) {
    const { higher, lower } = pickGaps(profile, 5)

    const tableRows: string[][] = []
    const all = higher.concat(lower)
    for (let i = 0; i < all.length; i++) {
        tableRows.push([all[i].title, String(all[i].you), all[i].mal.toFixed(2), signed(all[i].diff)])
    }

    return (
        <ChartFrame
            title="You vs everyone"
            subtitle="Where your score is furthest from the MyAnimeList average"
            legend={[
                { label: 'Your score', color: YOU_COLOR },
                { label: 'MyAnimeList average', color: MAL_COLOR },
            ]}
            table={{ columns: ['Title', 'You', 'Average', 'Difference'], rows: tableRows }}
        >
            {(width) => <GapCanvas higher={higher} lower={lower} width={width} />}
        </ChartFrame>
    )
}
