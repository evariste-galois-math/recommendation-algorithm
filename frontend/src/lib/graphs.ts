import {
    forceCollide,
    forceLink,
    forceManyBody,
    forceRadial,
    forceSimulation,
    forceX,
    forceY,
} from 'd3-force'
import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3-force'
import type { RatedAnime, Recommendation, Title } from '../types'

/*
  Layouts for the node-based charts. d3-force only does the math (positions);
  React draws everything. Each layout runs the simulation a fixed number of
  ticks up front, so the picture is still, not wobbling.
*/

// ---------- Taste graph: your rated titles -> the picks they pushed up ----------

export interface GraphNode extends SimulationNodeDatum {
    key: string
    kind: 'source' | 'pick'
    title: string
    image: string
    r: number
    // source: your score; pick: match %
    value: number
    // source: how many picks it feeds; pick: how many sources feed it
    degree: number
    item?: Title
}

export interface GraphLink extends SimulationLinkDatum<GraphNode> {
    key: string
    weight: number
    // 0..1, weight relative to the strongest link
    strength: number
}

export interface TasteGraph {
    nodes: GraphNode[]
    links: GraphLink[]
}

export function buildTasteGraph(
    picks: Recommendation[],
    profile: RatedAnime[],
    linksPerPick: number,
): TasteGraph {
    const ratedById = new Map<number, RatedAnime>()
    for (let i = 0; i < profile.length; i++) {
        ratedById.set(profile[i].id, profile[i])
    }

    const nodes: GraphNode[] = []
    const links: GraphLink[] = []
    const sourceIndex = new Map<number, number>()
    const weightBySource = new Map<number, number>()
    let maxWeight = 0

    for (let p = 0; p < picks.length; p++) {
        const pick = picks[p]
        const reasons = pick.because ?? []
        if (reasons.length === 0) {
            continue
        }

        nodes.push({
            key: `p-${pick.id}`,
            kind: 'pick',
            title: pick.title,
            image: pick.image,
            r: 0,
            value: pick.match,
            degree: 0,
            item: pick,
        })
        const pickNode = nodes[nodes.length - 1]

        for (let k = 0; k < reasons.length && k < linksPerPick; k++) {
            const reason = reasons[k]
            const weight = reason.weight ?? 1

            if (!sourceIndex.has(reason.id)) {
                const rated = ratedById.get(reason.id)
                sourceIndex.set(reason.id, nodes.length)
                nodes.push({
                    key: `s-${reason.id}`,
                    kind: 'source',
                    title: reason.title,
                    image: rated?.image ?? '',
                    r: 0,
                    value: reason.score,
                    degree: 0,
                })
            }

            const sourceNode = nodes[sourceIndex.get(reason.id) as number]
            sourceNode.degree++
            pickNode.degree++
            weightBySource.set(reason.id, (weightBySource.get(reason.id) ?? 0) + weight)
            maxWeight = Math.max(maxWeight, weight)

            links.push({
                key: `${sourceNode.key}>${pickNode.key}`,
                source: sourceNode.key,
                target: pickNode.key,
                weight: weight,
                strength: 0,
            })
        }
    }

    for (let i = 0; i < links.length; i++) {
        links[i].strength = maxWeight > 0 ? links[i].weight / maxWeight : 1
    }

    let maxSourceWeight = 0
    weightBySource.forEach((value) => {
        maxSourceWeight = Math.max(maxSourceWeight, value)
    })

    for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i]
        if (node.kind === 'source') {
            const id = Number(node.key.slice(2))
            const share = maxSourceWeight > 0 ? (weightBySource.get(id) ?? 0) / maxSourceWeight : 1
            node.r = 20 + 16 * Math.sqrt(share)
        } else {
            node.r = 11 + 9 * (node.value / 100)
        }
    }

    return { nodes: nodes, links: links }
}

export interface PlacedGraph {
    nodes: GraphNode[]
    links: GraphLink[]
    width: number
    height: number
}

// Sources settle in the middle, picks orbit around them, links pull related pairs together.
export function layoutTasteGraph(graph: TasteGraph, width: number, height: number, scale: number): PlacedGraph {
    const nodes: GraphNode[] = []
    for (let i = 0; i < graph.nodes.length; i++) {
        const copy = { ...graph.nodes[i] }
        copy.r = copy.r * scale
        nodes.push(copy)
    }

    const links: GraphLink[] = []
    for (let i = 0; i < graph.links.length; i++) {
        links.push({ ...graph.links[i] })
    }

    // Simulate in a square that fits the box, then stretch it to fill the box's longer side.
    const size = Math.min(width, height)
    const center = size / 2
    const ring = size / 2 - 40 * scale

    const simulation = forceSimulation<GraphNode>(nodes)
        .force(
            'link',
            forceLink<GraphNode, GraphLink>(links)
                .id((node) => node.key)
                .distance((link) => (150 - 60 * link.strength) * scale)
                .strength((link) => 0.04 + 0.22 * link.strength),
        )
        .force(
            'charge',
            forceManyBody<GraphNode>().strength((node) => {
                if (node.kind === 'source') {
                    return -900 * scale
                }
                return -90 * scale
            }),
        )
        .force(
            'collide',
            forceCollide<GraphNode>((node) => node.r + 5 * scale).iterations(3),
        )
        .force(
            'radial',
            forceRadial<GraphNode>(
                (node) => {
                    if (node.kind === 'source') {
                        return ring * 0.34
                    }
                    return ring * 0.86
                },
                center,
                center,
            ).strength((node) => {
                if (node.kind === 'source') {
                    return 0.35
                }
                return 0.55
            }),
        )
        .stop()

    for (let t = 0; t < 420; t++) {
        simulation.tick()
    }

    // Fit the result into the box with a margin for labels.
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        minX = Math.min(minX, (n.x ?? 0) - n.r)
        maxX = Math.max(maxX, (n.x ?? 0) + n.r)
        minY = Math.min(minY, (n.y ?? 0) - n.r)
        maxY = Math.max(maxY, (n.y ?? 0) + n.r)
    }

    const padX = 24
    const padTop = 16
    const padBottom = 30
    const spanX = Math.max(1, maxX - minX)
    const spanY = Math.max(1, maxY - minY)
    // Each axis scales to fit, but neither may stretch more than 1.9 times the other.
    let sx = (width - padX * 2) / spanX
    let sy = (height - padTop - padBottom) / spanY
    sx = Math.min(sx, sy * 1.9)
    sy = Math.min(sy, sx * 1.9)
    const usedW = spanX * sx
    const usedH = spanY * sy
    const offsetX = (width - usedW) / 2
    const offsetY = padTop + (height - padTop - padBottom - usedH) / 2

    for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        n.x = offsetX + ((n.x ?? 0) - minX) * sx
        n.y = offsetY + ((n.y ?? 0) - minY) * sy
    }

    return { nodes: nodes, links: links, width: width, height: height }
}

// ---------- Timeline swarm: every title placed by year, list above the axis, picks below ----------

export interface SwarmNode extends SimulationNodeDatum {
    key: string
    side: 'list' | 'picks'
    title: string
    image: string
    year: number
    // list: your score; picks: match %
    value: number
    r: number
    item?: Title
    tx: number
}

export interface PlacedSwarm {
    nodes: SwarmNode[]
    height: number
    axisY: number
    years: number[]
    xFor: (year: number) => number
}

export function layoutSwarm(
    profile: RatedAnime[],
    picks: Recommendation[],
    width: number,
    radius: number,
): PlacedSwarm {
    const nodes: SwarmNode[] = []

    for (let i = 0; i < profile.length; i++) {
        if (profile[i].year > 0) {
            nodes.push({
                key: `l-${profile[i].id}`,
                side: 'list',
                title: profile[i].title,
                image: profile[i].image ?? '',
                year: profile[i].year,
                value: profile[i].score,
                r: radius,
                tx: 0,
            })
        }
    }

    for (let i = 0; i < picks.length; i++) {
        if (picks[i].year > 0) {
            nodes.push({
                key: `p-${picks[i].id}`,
                side: 'picks',
                title: picks[i].title,
                image: picks[i].image,
                year: picks[i].year,
                value: picks[i].match,
                r: radius,
                item: picks[i],
                tx: 0,
            })
        }
    }

    let first = Infinity
    let last = -Infinity
    for (let i = 0; i < nodes.length; i++) {
        first = Math.min(first, nodes[i].year)
        last = Math.max(last, nodes[i].year)
    }
    if (first === Infinity) {
        first = 2000
        last = 2020
    }

    // Axis runs from the start of the first decade to the end of the last.
    const startYear = Math.floor(first / 10) * 10
    const endYear = Math.ceil((last + 1) / 10) * 10
    const padX = radius + 12

    function xFor(year: number): number {
        return padX + ((year - startYear) / (endYear - startYear)) * (width - padX * 2)
    }

    const gap = radius + 6
    for (let i = 0; i < nodes.length; i++) {
        nodes[i].tx = xFor(nodes[i].year + 0.5)
        nodes[i].x = nodes[i].tx
        nodes[i].y = nodes[i].side === 'list' ? -gap - i * 0.01 : gap + i * 0.01
    }

    const simulation = forceSimulation<SwarmNode>(nodes)
        .force('x', forceX<SwarmNode>((node) => node.tx).strength(0.9))
        .force(
            'y',
            forceY<SwarmNode>((node) => (node.side === 'list' ? -gap : gap)).strength(0.06),
        )
        .force('collide', forceCollide<SwarmNode>((node) => node.r + 1.5).iterations(3))
        .stop()

    for (let t = 0; t < 260; t++) {
        simulation.tick()
        // Keep each group on its own side of the axis.
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i]
            if (node.side === 'list' && (node.y ?? 0) > -gap) {
                node.y = -gap
            }
            if (node.side === 'picks' && (node.y ?? 0) < gap) {
                node.y = gap
            }
            node.x = Math.max(node.r, Math.min(width - node.r, node.x ?? 0))
        }
    }

    let top = gap + radius
    let bottom = gap + radius
    for (let i = 0; i < nodes.length; i++) {
        const y = nodes[i].y ?? 0
        top = Math.max(top, -y + nodes[i].r)
        bottom = Math.max(bottom, y + nodes[i].r)
    }

    const padTop = 30
    const padBottom = 30
    const axisY = padTop + top
    for (let i = 0; i < nodes.length; i++) {
        nodes[i].y = (nodes[i].y ?? 0) + axisY
    }

    const years: number[] = []
    for (let year = startYear; year <= endYear; year += 10) {
        years.push(year)
    }

    return {
        nodes: nodes,
        height: axisY + bottom + padBottom,
        axisY: axisY,
        years: years,
        xFor: xFor,
    }
}
