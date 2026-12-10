import { useMemo, useState } from 'react'
import type { RatedAnime, Recommendation, Title } from '../../types'
import { layoutSwarm } from '../../lib/graphs'
import type { SwarmNode } from '../../lib/graphs'
import { Poster } from '../Poster'
import { ChartFrame } from './ChartFrame'
import './NodeCharts.css'

interface SwarmCanvasProps {
    profile: RatedAnime[]
    picks: Recommendation[]
    width: number
    onOpen: (item: Title) => void
}

function SwarmCanvas({ profile, picks, width, onOpen }: SwarmCanvasProps) {
    const [active, setActive] = useState<SwarmNode | null>(null)

    let radius = 15
    if (width < 900) {
        radius = 12
    }
    if (width < 560) {
        radius = 9
    }

    const placed = useMemo(() => layoutSwarm(profile, picks, width, radius), [profile, picks, width, radius])
    const hasList = profile.length > 0

    let tip = null
    if (active !== null) {
        let value = `${active.value}% match`
        if (active.side === 'list') {
            value = `You gave it a ${active.value}`
        }

        let shift = '-50%'
        if ((active.x ?? 0) < 120) {
            shift = '-10%'
        } else if ((active.x ?? 0) > width - 120) {
            shift = '-90%'
        }

        tip = (
            <div
                className="node-tip"
                style={{ left: active.x, top: (active.y ?? 0) - active.r - 10, transform: `translate(${shift}, -100%)` }}
            >
                <span className="node-tip-title">{active.title}</span>
                <strong>{value}</strong>
                <span>{active.year}</span>
            </div>
        )
    }

    let swarmClass = 'swarm'
    if (active !== null) {
        swarmClass = 'swarm swarm-dim'
    }

    return (
        <div className={swarmClass} style={{ height: placed.height }}>
            <svg className="swarm-axis" width={width} height={placed.height} aria-hidden="true">
                <line
                    x1={0}
                    x2={width}
                    y1={placed.axisY}
                    y2={placed.axisY}
                    stroke="var(--axis)"
                    strokeWidth={1}
                    shapeRendering="crispEdges"
                />
                {placed.years.map((year) => (
                    <g key={year}>
                        <line
                            x1={placed.xFor(year)}
                            x2={placed.xFor(year)}
                            y1={12}
                            y2={placed.height - 12}
                            stroke="var(--grid)"
                            strokeWidth={1}
                            shapeRendering="crispEdges"
                        />
                        <rect x={placed.xFor(year) - 24} y={placed.axisY - 11} width={48} height={22} rx={11} fill="var(--surface)" />
                        <text x={placed.xFor(year)} y={placed.axisY} dy="0.35em" textAnchor="middle" className="swarm-year">
                            {year}
                        </text>
                    </g>
                ))}
            </svg>

            {hasList && (
                <span className="swarm-side swarm-side-list" style={{ top: 0 }}>
                    Your list
                </span>
            )}
            <span className="swarm-side swarm-side-picks" style={{ bottom: 0 }}>
                Your picks
            </span>

            {placed.nodes.map((node) => {
                let label = `${node.title}, ${node.year}, ${node.value}% match`
                if (node.side === 'list') {
                    label = `${node.title}, ${node.year}, you gave it a ${node.value}`
                }

                return (
                    <button
                        key={node.key}
                        type="button"
                        className={`swarm-node swarm-node-${node.side}`}
                        style={{
                            left: (node.x ?? 0) - node.r,
                            top: (node.y ?? 0) - node.r,
                            width: node.r * 2,
                            height: node.r * 2,
                        }}
                        aria-label={label}
                        onPointerEnter={() => setActive(node)}
                        onPointerLeave={() => setActive(null)}
                        onFocus={() => setActive(node)}
                        onBlur={() => setActive(null)}
                        onClick={() => {
                            if (node.item !== undefined) {
                                onOpen(node.item)
                            }
                        }}
                    >
                        <Poster src={node.image} className="gnode-img" />
                    </button>
                )
            })}

            {tip}
        </div>
    )
}

interface TimelineSwarmProps {
    profile: RatedAnime[]
    picks: Recommendation[]
    onOpen: (item: Title) => void
}

// Every title as a poster dot on a timeline: what you've watched above the line, what we picked below.
export function TimelineSwarm({ profile, picks, onOpen }: TimelineSwarmProps) {
    const tableRows: string[][] = []
    for (let i = 0; i < profile.length; i++) {
        if (profile[i].year > 0) {
            tableRows.push([profile[i].title, String(profile[i].year), 'Your list', `Scored ${profile[i].score}`])
        }
    }
    for (let i = 0; i < picks.length; i++) {
        if (picks[i].year > 0) {
            tableRows.push([picks[i].title, String(picks[i].year), 'Pick', `${picks[i].match}% match`])
        }
    }
    tableRows.sort((a, b) => Number(a[1]) - Number(b[1]))

    let subtitle = 'Each poster sits at its release year. Your list is above the line, your picks below.'
    if (profile.length === 0) {
        subtitle = 'Each poster sits at its release year.'
    }

    return (
        <ChartFrame
            title="Through the years"
            subtitle={subtitle}
            table={{ columns: ['Title', 'Year', 'Where', 'Value'], rows: tableRows }}
        >
            {(width) => <SwarmCanvas profile={profile} picks={picks} width={width} onOpen={onOpen} />}
        </ChartFrame>
    )
}
