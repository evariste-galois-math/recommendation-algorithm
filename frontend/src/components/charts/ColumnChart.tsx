import { useState } from 'react'
import type { CountRow } from '../../lib/taste'
import { ChartFrame, ChartTooltip } from './ChartFrame'
import { columnPath, niceScale } from './geometry'
import type { TooltipState } from './ChartFrame'

interface Marker {
    // Position along the columns, counted in columns from the first one (2.5 = halfway between the 3rd and 4th).
    position: number
    label: string
}

interface ColumnChartProps {
    title: string
    subtitle: string
    rows: CountRow[]
    color: string
    xName: string
    unit: [string, string]
    marker?: Marker
}

const HEIGHT = 230
const MARGIN = { top: 28, right: 6, bottom: 30, left: 34 }

function unitText(count: number, unit: [string, string]): string {
    if (count === 1) {
        return `1 ${unit[0]}`
    }
    return `${count} ${unit[1]}`
}

// Vertical columns, one per category: a score, a decade, a match band.
export function ColumnChart({ title, subtitle, rows, color, xName, unit, marker }: ColumnChartProps) {
    const [tip, setTip] = useState<TooltipState | null>(null)
    const [active, setActive] = useState<number>(-1)

    let maxCount = 0
    let maxIndex = 0
    for (let i = 0; i < rows.length; i++) {
        if (rows[i].count > maxCount) {
            maxCount = rows[i].count
            maxIndex = i
        }
    }

    const scale = niceScale(maxCount)

    const tableRows: string[][] = []
    for (let i = 0; i < rows.length; i++) {
        tableRows.push([rows[i].label, String(rows[i].count)])
    }

    return (
        <ChartFrame title={title} subtitle={subtitle} table={{ columns: [xName, 'Titles'], rows: tableRows }}>
            {(width) => {
                const plotW = width - MARGIN.left - MARGIN.right
                const plotH = HEIGHT - MARGIN.top - MARGIN.bottom
                const band = plotW / rows.length
                const barW = Math.min(24, band * 0.62)

                function yFor(value: number): number {
                    return MARGIN.top + plotH - (value / scale.max) * plotH
                }

                function centerOf(index: number): number {
                    return MARGIN.left + band * index + band / 2
                }

                const ticks: number[] = []
                for (let t = 0; t <= scale.max; t += scale.step) {
                    ticks.push(t)
                }

                function show(index: number) {
                    setActive(index)
                    setTip({
                        x: centerOf(index),
                        y: yFor(rows[index].count),
                        value: unitText(rows[index].count, unit),
                        label: `${xName} ${rows[index].label}`,
                    })
                }

                function hide() {
                    setActive(-1)
                    setTip(null)
                }

                let markerX = 0
                if (marker !== undefined) {
                    markerX = centerOf(0) + marker.position * band
                }

                return (
                    <>
                        <svg
                            width={width}
                            height={HEIGHT}
                            role="img"
                            aria-label={`${title}. Highest: ${xName} ${rows[maxIndex]?.label} with ${unitText(maxCount, unit)}.`}
                        >
                            {ticks.map((t) => (
                                <g key={t}>
                                    <line
                                        x1={MARGIN.left}
                                        x2={width - MARGIN.right}
                                        y1={yFor(t)}
                                        y2={yFor(t)}
                                        stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'}
                                        strokeWidth={1}
                                        shapeRendering="crispEdges"
                                    />
                                    <text x={MARGIN.left - 8} y={yFor(t)} dy="0.32em" textAnchor="end" className="chart-axis-text">
                                        {t}
                                    </text>
                                </g>
                            ))}

                            {rows.map((row, index) => {
                                const x = centerOf(index) - barW / 2
                                const y = yFor(row.count)
                                const h = MARGIN.top + plotH - y
                                let opacity = 1
                                if (active !== -1 && active !== index) {
                                    opacity = 0.55
                                }
                                return (
                                    <g key={row.label}>
                                        {row.count > 0 && (
                                            <path d={columnPath(x, y, barW, h)} fill={color} opacity={opacity} />
                                        )}
                                        <text x={centerOf(index)} y={HEIGHT - 10} textAnchor="middle" className="chart-axis-text">
                                            {row.label}
                                        </text>
                                    </g>
                                )
                            })}

                            {/* One direct label only: the marker if there is one, otherwise the tallest column. */}
                            {maxCount > 0 && marker === undefined && (
                                <text x={centerOf(maxIndex)} y={yFor(maxCount) - 8} textAnchor="middle" className="chart-value-text">
                                    {maxCount}
                                </text>
                            )}

                            {marker !== undefined && (
                                <g className="chart-marker">
                                    <line
                                        x1={markerX}
                                        x2={markerX}
                                        y1={MARGIN.top - 6}
                                        y2={MARGIN.top + plotH}
                                        stroke="var(--ink-2)"
                                        strokeWidth={1.5}
                                    />
                                    <text
                                        x={markerX + 6}
                                        y={MARGIN.top - 12}
                                        textAnchor={markerX > width - 110 ? 'end' : 'start'}
                                        dx={markerX > width - 110 ? -12 : 0}
                                        className="chart-marker-text"
                                    >
                                        {marker.label}
                                    </text>
                                </g>
                            )}

                            {rows.map((row, index) => (
                                <rect
                                    key={`hit-${row.label}`}
                                    className="chart-hit"
                                    x={MARGIN.left + band * index}
                                    y={MARGIN.top}
                                    width={band}
                                    height={plotH}
                                    tabIndex={0}
                                    aria-label={`${xName} ${row.label}: ${unitText(row.count, unit)}`}
                                    onPointerEnter={() => show(index)}
                                    onPointerLeave={hide}
                                    onFocus={() => show(index)}
                                    onBlur={hide}
                                />
                            ))}
                        </svg>
                        <ChartTooltip tip={tip} width={width} />
                    </>
                )
            }}
        </ChartFrame>
    )
}
