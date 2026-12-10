import { useState } from 'react'
import { ChartFrame } from './ChartFrame'
import { niceScale } from './geometry'

export interface RadarRow {
    label: string
    // Percent of your list in this genre (missing when the server sends no list)
    list?: number
    // Percent of your picks in this genre
    picks: number
}

interface GenreRadarProps {
    rows: RadarRow[]
}

const LIST_COLOR = 'var(--series-list)'
const PICKS_COLOR = 'var(--series-picks)'

function percent(value: number): string {
    return `${Math.round(value)}%`
}

interface RadarCanvasProps {
    rows: RadarRow[]
    width: number
    hasList: boolean
}

function RadarCanvas({ rows, width, hasList }: RadarCanvasProps) {
    const [active, setActive] = useState<number>(-1)

    const height = Math.min(460, Math.max(320, width * 0.82))
    const cx = width / 2
    const cy = height / 2
    const radius = Math.max(80, Math.min(width / 2 - 92, height / 2 - 40))
    const count = rows.length

    let maxShare = 0
    for (let i = 0; i < rows.length; i++) {
        maxShare = Math.max(maxShare, rows[i].picks, rows[i].list ?? 0)
    }
    const scale = niceScale(maxShare)

    function angleFor(index: number): number {
        return -Math.PI / 2 + (index * 2 * Math.PI) / count
    }

    function point(index: number, value: number): [number, number] {
        const r = (value / scale.max) * radius
        return [cx + r * Math.cos(angleFor(index)), cy + r * Math.sin(angleFor(index))]
    }

    function polygon(values: number[]): string {
        const parts: string[] = []
        for (let i = 0; i < values.length; i++) {
            const [x, y] = point(i, values[i])
            parts.push(`${x},${y}`)
        }
        return parts.join(' ')
    }

    const rings: number[] = []
    for (let t = scale.step; t <= scale.max; t += scale.step) {
        rings.push(t)
    }

    const listValues: number[] = []
    const pickValues: number[] = []
    for (let i = 0; i < rows.length; i++) {
        listValues.push(rows[i].list ?? 0)
        pickValues.push(rows[i].picks)
    }

    let tip = null
    if (active !== -1) {
        const [ax, ay] = point(active, Math.max(rows[active].picks, rows[active].list ?? 0))
        let value = `${percent(rows[active].picks)} of your picks`
        if (hasList) {
            value = `${percent(rows[active].list ?? 0)} of your list, ${percent(rows[active].picks)} of your picks`
        }
        tip = (
            <div className="chart-tooltip" style={{ left: ax, top: ay, transform: 'translate(-50%, calc(-100% - 12px))' }}>
                <strong>{value}</strong>
                <span>{rows[active].label}</span>
            </div>
        )
    }

    return (
        <>
            <svg width={width} height={height} role="img" aria-label="Genre radar. Use the table button for every value.">
                {rings.map((ring) => {
                    const values: number[] = []
                    for (let i = 0; i < count; i++) {
                        values.push(ring)
                    }
                    return (
                        <polygon
                            key={ring}
                            points={polygon(values)}
                            fill="none"
                            stroke={ring === scale.max ? 'var(--axis)' : 'var(--grid)'}
                            strokeWidth={1}
                        />
                    )
                })}

                {rows.map((row, index) => {
                    const [x, y] = point(index, scale.max)
                    return (
                        <line
                            key={`spoke-${row.label}`}
                            x1={cx}
                            y1={cy}
                            x2={x}
                            y2={y}
                            stroke={active === index ? 'var(--ink-2)' : 'var(--grid)'}
                            strokeWidth={1}
                        />
                    )
                })}

                {/* Ring values sit between the first two spokes, where no label or line runs. */}
                {rings.map((ring) => {
                    const angle = -Math.PI / 2 + Math.PI / count
                    const r = (ring / scale.max) * radius
                    return (
                        <text
                            key={`ring-${ring}`}
                            x={cx + r * Math.cos(angle)}
                            y={cy + r * Math.sin(angle)}
                            dx="4"
                            dy="-0.2em"
                            className="chart-axis-text radar-ring-text"
                        >
                            {ring}%
                        </text>
                    )
                })}

                {hasList && (
                    <polygon
                        points={polygon(listValues)}
                        fill="rgba(51, 140, 237, 0.16)"
                        stroke={LIST_COLOR}
                        strokeWidth={2}
                        strokeLinejoin="round"
                    />
                )}
                <polygon
                    points={polygon(pickValues)}
                    fill="rgba(226, 32, 58, 0.16)"
                    stroke={PICKS_COLOR}
                    strokeWidth={2}
                    strokeLinejoin="round"
                />

                {rows.map((row, index) => {
                    const [px, py] = point(index, row.picks)
                    const [lx, ly] = point(index, row.list ?? 0)
                    let r = 4
                    if (active === index) {
                        r = 6
                    }
                    return (
                        <g key={`dots-${row.label}`}>
                            {hasList && <circle cx={lx} cy={ly} r={r} fill={LIST_COLOR} stroke="var(--surface)" strokeWidth={2} />}
                            <circle cx={px} cy={py} r={r} fill={PICKS_COLOR} stroke="var(--surface)" strokeWidth={2} />
                        </g>
                    )
                })}

                {rows.map((row, index) => {
                    const angle = angleFor(index)
                    const lx = cx + (radius + 14) * Math.cos(angle)
                    const ly = cy + (radius + 14) * Math.sin(angle)
                    let anchor: 'start' | 'middle' | 'end' = 'middle'
                    if (Math.cos(angle) > 0.25) {
                        anchor = 'start'
                    } else if (Math.cos(angle) < -0.25) {
                        anchor = 'end'
                    }
                    let dy = '0.35em'
                    if (Math.sin(angle) < -0.9) {
                        dy = '-0.1em'
                    } else if (Math.sin(angle) > 0.9) {
                        dy = '0.9em'
                    }
                    return (
                        <text
                            key={`label-${row.label}`}
                            x={lx}
                            y={ly}
                            dy={dy}
                            textAnchor={anchor}
                            className={active === index ? 'radar-label radar-label-active' : 'radar-label'}
                        >
                            {row.label}
                        </text>
                    )
                })}

                {rows.map((row, index) => {
                    // A wedge around each spoke is the hover target for that genre.
                    const half = Math.PI / count
                    const a1 = angleFor(index) - half
                    const a2 = angleFor(index) + half
                    const far = radius + 30
                    const points = `${cx},${cy} ${cx + far * Math.cos(a1)},${cy + far * Math.sin(a1)} ${cx + far * Math.cos(a2)},${cy + far * Math.sin(a2)}`
                    let label = `${row.label}: ${percent(row.picks)} of your picks`
                    if (hasList) {
                        label = `${row.label}: ${percent(row.list ?? 0)} of your list, ${percent(row.picks)} of your picks`
                    }
                    return (
                        <polygon
                            key={`hit-${row.label}`}
                            points={points}
                            className="chart-hit"
                            tabIndex={0}
                            aria-label={label}
                            onPointerEnter={() => setActive(index)}
                            onPointerLeave={() => setActive(-1)}
                            onFocus={() => setActive(index)}
                            onBlur={() => setActive(-1)}
                        />
                    )
                })}
            </svg>
            {tip}
        </>
    )
}

// Your genre "shape": how much of your list vs your picks falls in each genre.
export function GenreRadar({ rows }: GenreRadarProps) {
    let hasList = false
    for (let i = 0; i < rows.length; i++) {
        if (rows[i].list !== undefined) {
            hasList = true
        }
    }

    const tableRows: string[][] = []
    for (let i = 0; i < rows.length; i++) {
        if (hasList) {
            tableRows.push([rows[i].label, percent(rows[i].list ?? 0), percent(rows[i].picks)])
        } else {
            tableRows.push([rows[i].label, percent(rows[i].picks)])
        }
    }

    let columns = ['Genre', 'Your picks']
    let subtitle = 'Share of your picks in each genre'
    if (hasList) {
        columns = ['Genre', 'Your list', 'Your picks']
        subtitle = 'Share of titles in each genre. Where red reaches past blue, the picks lean that way.'
    }

    return (
        <ChartFrame
            title="Your genre fingerprint"
            subtitle={subtitle}
            legend={[
                { label: 'Your list', color: LIST_COLOR },
                { label: 'Your picks', color: PICKS_COLOR },
            ].slice(hasList ? 0 : 1)}
            table={{ columns: columns, rows: tableRows }}
        >
            {(width) => <RadarCanvas rows={rows} width={width} hasList={hasList} />}
        </ChartFrame>
    )
}
