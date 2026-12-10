import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

// Measures an element's width so charts can draw at real pixel size
// (a scaled viewBox would shrink the text on phones).
function useElementWidth<T extends HTMLElement>() {
    const ref = useRef<T>(null)
    const [width, setWidth] = useState<number>(0)

    useEffect(() => {
        const element = ref.current
        if (element === null) {
            return
        }

        const observer = new ResizeObserver((entries) => {
            for (let i = 0; i < entries.length; i++) {
                setWidth(Math.floor(entries[i].contentRect.width))
            }
        })
        observer.observe(element)

        return () => {
            observer.disconnect()
        }
    }, [])

    return { ref, width }
}

export interface LegendItem {
    label: string
    color: string
    // dot for points and nodes, line for links
    shape?: 'dot' | 'line'
}

export interface TableData {
    columns: string[]
    rows: string[][]
}

interface ChartFrameProps {
    title: string
    subtitle: string
    legend?: LegendItem[]
    table: TableData
    note?: string
    feature?: boolean
    children: (width: number) => ReactNode
}

// Title, legend, a chart/table switch, and the plot area. The chart itself is a render prop.
export function ChartFrame({ title, subtitle, legend, table, note, feature = false, children }: ChartFrameProps) {
    const [showTable, setShowTable] = useState<boolean>(false)
    const { ref, width } = useElementWidth<HTMLDivElement>()

    let toggleText = 'Table'
    if (showTable) {
        toggleText = 'Chart'
    }

    let figureClass = 'chart'
    if (feature) {
        figureClass = 'chart chart-feature'
    }

    return (
        <figure className={figureClass}>
            <div className="chart-head">
                <div>
                    <h3 className="chart-title">{title}</h3>
                    <p className="chart-subtitle">{subtitle}</p>
                </div>
                <button
                    type="button"
                    className="chart-toggle"
                    aria-pressed={showTable}
                    onClick={() => setShowTable(!showTable)}
                >
                    {toggleText}
                </button>
            </div>

            {legend !== undefined && legend.length > 1 && (
                <ul className="chart-legend">
                    {legend.map((item) => {
                        let keyClass = 'chart-key'
                        if (item.shape === 'line') {
                            keyClass = 'chart-key chart-key-line'
                        }
                        return (
                            <li key={item.label}>
                                <span className={keyClass} style={{ background: item.color }} aria-hidden="true" />
                                {item.label}
                            </li>
                        )
                    })}
                </ul>
            )}

            <div className="chart-plot" ref={ref}>
                {showTable && (
                    <table className="chart-table">
                        <thead>
                            <tr>
                                {table.columns.map((column) => (
                                    <th key={column} scope="col">
                                        {column}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {table.rows.map((row, rowIndex) => (
                                <tr key={rowIndex}>
                                    {row.map((cell, index) => (
                                        <td key={index}>{cell}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {!showTable && width > 0 && children(width)}
            </div>

            {note !== undefined && !showTable && <figcaption className="chart-note">{note}</figcaption>}
        </figure>
    )
}

export interface TooltipState {
    x: number
    y: number
    value: string
    label: string
}

interface ChartTooltipProps {
    tip: TooltipState | null
    width: number
}

// The value is the strong line and the label sits under it.
export function ChartTooltip({ tip, width }: ChartTooltipProps) {
    if (tip === null) {
        return null
    }

    // Keep the box inside the chart near the edges.
    let shift = '-50%'
    if (tip.x < 90) {
        shift = '0%'
    } else if (tip.x > width - 90) {
        shift = '-100%'
    }

    return (
        <div className="chart-tooltip" style={{ left: tip.x, top: tip.y, transform: `translate(${shift}, calc(-100% - 10px))` }}>
            <strong>{tip.value}</strong>
            <span>{tip.label}</span>
        </div>
    )
}
