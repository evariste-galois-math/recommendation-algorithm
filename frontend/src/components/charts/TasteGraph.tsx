import { useId, useMemo, useState } from 'react'
import type { RatedAnime, Recommendation, Title } from '../../types'
import { buildTasteGraph, layoutTasteGraph } from '../../lib/graphs'
import type { GraphLink, GraphNode, TasteGraph } from '../../lib/graphs'
import { Poster } from '../Poster'
import { ChartFrame } from './ChartFrame'
import './NodeCharts.css'

const LINKS_PER_PICK = 3

function clamp(value: number, low: number, high: number): number {
    return Math.max(low, Math.min(high, value))
}

function shortTitle(title: string, max: number): string {
    if (title.length <= max) {
        return title
    }
    return `${title.slice(0, max - 1).trimEnd()}…`
}

// After the simulation runs, d3 swaps each link's source/target id for the node object.
function endKey(end: string | number | GraphNode | undefined): string {
    if (typeof end === 'object' && end !== null) {
        return end.key
    }
    return String(end)
}

function endNode(end: string | number | GraphNode | undefined): GraphNode {
    return end as GraphNode
}

// A gentle curve that bows toward the middle, so links bundle a little instead of crossing as straight lines.
function curvePath(sx: number, sy: number, tx: number, ty: number, cx: number, cy: number): string {
    const mx = (sx + tx) / 2
    const my = (sy + ty) / 2
    const qx = mx + (cx - mx) * 0.28
    const qy = my + (cy - my) * 0.28
    return `M${sx},${sy} Q${qx},${qy} ${tx},${ty}`
}

interface GraphCanvasProps {
    graph: TasteGraph
    width: number
    onOpen: (item: Title) => void
}

function GraphCanvas({ graph, width, onOpen }: GraphCanvasProps) {
    const gradientPrefix = useId()
    const [hovered, setHovered] = useState<string | null>(null)
    const [pinned, setPinned] = useState<string | null>(null)

    const scale = clamp(width / 1100, 0.6, 1)
    // Wide screens get a wide canvas; phones get a taller one.
    let height = Math.round(clamp(width * 0.58, 460, 660))
    if (width < 640) {
        height = Math.round(clamp(width * 1.3, 420, 560))
    }
    let labelCount = 7
    if (width < 640) {
        labelCount = 3
    }

    const placed = useMemo(() => layoutTasteGraph(graph, width, height, scale), [graph, width, height, scale])

    // Who is connected to whom, for highlighting.
    const neighbors = useMemo(() => {
        const map = new Map<string, Set<string>>()
        for (let i = 0; i < placed.links.length; i++) {
            const a = endKey(placed.links[i].source)
            const b = endKey(placed.links[i].target)
            if (!map.has(a)) {
                map.set(a, new Set<string>())
            }
            if (!map.has(b)) {
                map.set(b, new Set<string>())
            }
            map.get(a)?.add(b)
            map.get(b)?.add(a)
        }
        return map
    }, [placed])

    // The few biggest sources keep a label at all times; the rest show one on hover.
    const alwaysLabeled = useMemo(() => {
        const sources: GraphNode[] = []
        for (let i = 0; i < placed.nodes.length; i++) {
            if (placed.nodes[i].kind === 'source') {
                sources.push(placed.nodes[i])
            }
        }
        sources.sort((a, b) => b.r - a.r)
        const keys = new Set<string>()
        for (let i = 0; i < sources.length && i < labelCount; i++) {
            keys.add(sources[i].key)
        }
        return keys
    }, [placed, labelCount])

    let active = hovered
    if (active === null) {
        active = pinned
    }

    function isLit(key: string): boolean {
        if (active === null) {
            return true
        }
        if (key === active) {
            return true
        }
        return neighbors.get(active)?.has(key) ?? false
    }

    function linkIsLit(link: GraphLink): boolean {
        if (active === null) {
            return false
        }
        return endKey(link.source) === active || endKey(link.target) === active
    }

    function handleClick(node: GraphNode) {
        if (node.kind === 'pick' && node.item !== undefined) {
            onOpen(node.item)
            return
        }
        if (pinned === node.key) {
            setPinned(null)
        } else {
            setPinned(node.key)
        }
    }

    let activeNode: GraphNode | null = null
    for (let i = 0; i < placed.nodes.length; i++) {
        if (placed.nodes[i].key === active) {
            activeNode = placed.nodes[i]
        }
    }

    const cx = width / 2
    const cy = height / 2

    return (
        <div
            className="graph"
            style={{ height: height }}
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    setPinned(null)
                }
            }}
        >
            <svg className="graph-links" width={width} height={height} aria-hidden="true">
                <defs>
                    {placed.links.map((link, index) => {
                        const s = endNode(link.source)
                        const t = endNode(link.target)
                        return (
                            <linearGradient
                                key={link.key}
                                id={`${gradientPrefix}-${index}`}
                                gradientUnits="userSpaceOnUse"
                                x1={s.x}
                                y1={s.y}
                                x2={t.x}
                                y2={t.y}
                            >
                                <stop offset="0" style={{ stopColor: 'var(--series-list)' }} />
                                <stop offset="1" style={{ stopColor: 'var(--series-picks)' }} />
                            </linearGradient>
                        )
                    })}
                </defs>

                {placed.links.map((link, index) => {
                    const s = endNode(link.source)
                    const t = endNode(link.target)
                    let opacity = 0.16 + 0.34 * link.strength
                    if (active !== null) {
                        opacity = linkIsLit(link) ? 0.95 : 0.04
                    }
                    return (
                        <path
                            key={link.key}
                            d={curvePath(s.x ?? 0, s.y ?? 0, t.x ?? 0, t.y ?? 0, cx, cy)}
                            fill="none"
                            stroke={`url(#${gradientPrefix}-${index})`}
                            strokeWidth={(0.8 + 3.2 * link.strength) * scale}
                            strokeLinecap="round"
                            opacity={opacity}
                            className="graph-link"
                        />
                    )
                })}
            </svg>

            {placed.nodes.map((node) => {
                let className = `gnode gnode-${node.kind}`
                if (!isLit(node.key)) {
                    className += ' gnode-dim'
                }
                if (node.key === active) {
                    className += ' gnode-active'
                }

                let label = `${node.title}, ${node.value}% match`
                if (node.kind === 'source') {
                    label = `${node.title}, you gave it a ${node.value}, feeds ${node.degree} picks`
                }

                return (
                    <button
                        key={node.key}
                        type="button"
                        className={className}
                        style={{
                            left: (node.x ?? 0) - node.r,
                            top: (node.y ?? 0) - node.r,
                            width: node.r * 2,
                            height: node.r * 2,
                        }}
                        aria-label={label}
                        aria-pressed={node.kind === 'source' ? pinned === node.key : undefined}
                        onPointerEnter={() => setHovered(node.key)}
                        onPointerLeave={() => setHovered(null)}
                        onFocus={() => setHovered(node.key)}
                        onBlur={() => setHovered(null)}
                        onClick={() => handleClick(node)}
                    >
                        <Poster src={node.image} className="gnode-img" />
                    </button>
                )
            })}

            {placed.nodes.map((node) => {
                if (node.kind !== 'source') {
                    return null
                }
                const show = alwaysLabeled.has(node.key) || (active !== null && isLit(node.key))
                if (!show || node.key === active) {
                    return null
                }
                let className = 'glabel'
                if (!isLit(node.key)) {
                    className += ' glabel-dim'
                }
                return (
                    <span key={`label-${node.key}`} className={className} style={{ left: node.x, top: (node.y ?? 0) + node.r + 6 }}>
                        {shortTitle(node.title, 22)}
                    </span>
                )
            })}

            {activeNode !== null && <NodeTip node={activeNode} neighbors={neighbors} nodes={placed.nodes} width={width} />}
        </div>
    )
}

interface NodeTipProps {
    node: GraphNode
    neighbors: Map<string, Set<string>>
    nodes: GraphNode[]
    width: number
}

function NodeTip({ node, neighbors, nodes, width }: NodeTipProps) {
    const linked: string[] = []
    const keys = neighbors.get(node.key)
    if (keys !== undefined) {
        for (let i = 0; i < nodes.length; i++) {
            if (keys.has(nodes[i].key)) {
                linked.push(nodes[i].title)
            }
        }
    }

    let value = `${node.value}% match`
    let detail = ''
    if (node.kind === 'source') {
        value = `You gave it a ${node.value}`
        detail = `Pushed up ${node.degree} of your picks`
    } else if (linked.length > 0) {
        detail = `Because of ${shortTitle(linked[0], 28)}`
        if (linked.length > 1) {
            detail += ` and ${linked.length - 1} more`
        }
    }

    let shift = '-50%'
    if ((node.x ?? 0) < 130) {
        shift = '-10%'
    } else if ((node.x ?? 0) > width - 130) {
        shift = '-90%'
    }

    // Near the top edge the tip would be cut off, so it goes below the node instead.
    let top = (node.y ?? 0) - node.r - 10
    let lift = '-100%'
    if ((node.y ?? 0) < 120) {
        top = (node.y ?? 0) + node.r + 10
        lift = '0%'
    }

    return (
        <div
            className="node-tip"
            style={{
                left: node.x,
                top: top,
                transform: `translate(${shift}, ${lift})`,
            }}
        >
            <span className="node-tip-title">{node.title}</span>
            <strong>{value}</strong>
            {detail !== '' && <span>{detail}</span>}
        </div>
    )
}

interface TasteGraphChartProps {
    picks: Recommendation[]
    profile: RatedAnime[]
    onOpen: (item: Title) => void
}

// The recommender as an actual graph: every line is one reason a title you rated pushed a pick up.
export function TasteGraphChart({ picks, profile, onOpen }: TasteGraphChartProps) {
    const graph = useMemo(() => buildTasteGraph(picks, profile, LINKS_PER_PICK), [picks, profile])

    let sourceCount = 0
    for (let i = 0; i < graph.nodes.length; i++) {
        if (graph.nodes[i].kind === 'source') {
            sourceCount++
        }
    }

    const tableRows: string[][] = []
    for (let i = 0; i < graph.links.length; i++) {
        const link = graph.links[i]
        let sourceTitle = ''
        let pickTitle = ''
        for (let n = 0; n < graph.nodes.length; n++) {
            if (graph.nodes[n].key === link.source) {
                sourceTitle = graph.nodes[n].title
            }
            if (graph.nodes[n].key === link.target) {
                pickTitle = graph.nodes[n].title
            }
        }
        tableRows.push([sourceTitle, pickTitle, `${Math.round(link.strength * 100)}`])
    }

    return (
        <ChartFrame
            feature
            title="Your taste graph"
            subtitle={`How ${sourceCount} titles you rated led to ${picks.length} picks. Each line is one reason.`}
            legend={[
                { label: 'A title you rated', color: 'var(--series-list)' },
                { label: 'A pick', color: 'var(--series-picks)' },
                { label: 'Thicker line: pushed harder', color: 'linear-gradient(90deg, var(--series-list), var(--series-picks))', shape: 'line' },
            ]}
            table={{ columns: ['Your title', 'Pick', 'Strength (strongest = 100)'], rows: tableRows }}
            note="Hover or tab to a node to light up its links. Click a blue node to pin it, or a pick to see details."
        >
            {(width) => <GraphCanvas graph={graph} width={width} onOpen={onOpen} />}
        </ChartFrame>
    )
}
