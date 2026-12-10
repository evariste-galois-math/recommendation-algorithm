// Shape and scale helpers shared by the charts.

// A rounded-top bar path that stays square where it meets the baseline.
export function columnPath(x: number, y: number, w: number, h: number): string {
    const r = Math.min(4, w / 2, h)
    return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

// Same idea for a horizontal bar: square at the left baseline, rounded at the tip.
export function barPath(x: number, y: number, w: number, h: number): string {
    const r = Math.min(4, h / 2, w)
    return `M${x},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x} Z`
}

// Picks a round axis maximum and tick step (1, 2 or 5 times a power of ten), about 4 ticks.
export function niceScale(max: number): { max: number; step: number } {
    if (max <= 0) {
        return { max: 1, step: 1 }
    }

    const rough = max / 4
    const power = Math.pow(10, Math.floor(Math.log10(rough)))
    const options = [1, 2, 5, 10]

    let step = power
    for (let i = 0; i < options.length; i++) {
        step = options[i] * power
        if (step >= rough) {
            break
        }
    }

    if (step < 1 && Number.isInteger(max)) {
        step = 1
    }

    return { max: Math.ceil(max / step) * step, step: step }
}
