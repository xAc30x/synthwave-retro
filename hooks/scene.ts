// The backdrop as pixel art: a 320 by 200 canvas, the size of an old
// console screen, drawn with crisp square pixels. A banded sun sets behind
// stepped mountains over a chunky neon grid. The scene is still: nothing
// in it animates, so the backdrop costs nothing to keep on screen.

const WIDTH = 320
const HEIGHT = 200
const HORIZON = 130
const SUN_X = 160
const SUN_Y = 104
const SUN_RADIUS = 44
const PIXEL = 4
// Sun bands from top to bottom: yellow, orange, coral, hot pink.
const SUN_BANDS = ['#ffd319', '#ffa62b', '#ff6c5c', '#ff2bd6'] as const
// Pixel rows below the sun's middle that are cut out, for the striped look.
const SUN_GAP_ROWS = new Set([2, 4, 6])

function sunRows(): string {
  const rows: string[] = []
  const top = SUN_Y - SUN_RADIUS
  const count = Math.floor((HORIZON - top) / PIXEL)

  for (let i = 0; i < count; i++) {
    const y = top + i * PIXEL
    const dy = y + PIXEL / 2 - SUN_Y
    const half = Math.sqrt(Math.max(0, SUN_RADIUS * SUN_RADIUS - dy * dy))
    const halfSnapped = Math.round(half / PIXEL) * PIXEL
    const belowMiddle = Math.floor((y - SUN_Y) / PIXEL)

    if (halfSnapped === 0 || (belowMiddle >= 0 && SUN_GAP_ROWS.has(belowMiddle))) {
      continue
    }
    const bandIndex = Math.min(SUN_BANDS.length - 1, Math.floor((i / count) * SUN_BANDS.length))
    const band = SUN_BANDS[bandIndex] ?? SUN_BANDS[0]
    rows.push(`<rect x="${SUN_X - halfSnapped}" y="${y}" width="${halfSnapped * 2}" height="${PIXEL}" fill="${band}"/>`)
  }

  return rows.join('')
}

// A stepped mountain ridge: flat-topped columns, like a tile map.
function ridge(heights: readonly number[], fill: string): string {
  const step = WIDTH / heights.length
  let d = `M0 ${HORIZON}`

  heights.forEach((height, index) => {
    d += `V${HORIZON - height}H${Math.round((index + 1) * step)}`
  })

  return `<path d="${d}V${HORIZON}Z" fill="${fill}"/>`
}

// [x, y]
const STARS: readonly (readonly [number, number])[] = [
  [18, 12], [52, 34], [88, 8], [122, 26], [204, 14], [236, 40],
  [270, 10], [300, 30], [36, 58], [282, 62], [146, 46], [184, 6],
]

function stars(): string {
  return STARS.map(([x, y]) => `<rect x="${x}" y="${y}" width="2" height="2"/>`).join('')
}

// Floor lines fanning out from the horizon's middle.
function rays(): string {
  const parts: string[] = []

  for (let i = -8; i <= 8; i++) {
    parts.push(`M${SUN_X} ${HORIZON}L${SUN_X + i * 60} ${HEIGHT}`)
  }

  return parts.join('')
}

// Horizontal floor lines, every 12 pixels from the horizon down.
const FLOOR_GAP = 12

function floorLines(): string {
  const parts: string[] = []

  for (let y = HORIZON; y <= HEIGHT; y += FLOOR_GAP) {
    parts.push(`M0 ${y}H${WIDTH}`)
  }

  return parts.join('')
}

export const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">
<rect width="${WIDTH}" height="44" fill="#0d0221"/>
<rect y="44" width="${WIDTH}" height="32" fill="#1b0838"/>
<rect y="76" width="${WIDTH}" height="28" fill="#2e0f52"/>
<rect y="104" width="${WIDTH}" height="26" fill="#4a1462"/>
<g fill="#f5d0ff" opacity="0.8">${stars()}</g>
<g>${sunRows()}</g>
${ridge([12, 20, 28, 16, 32, 24, 8, 0, 0, 0, 0, 0, 0, 8, 24, 32, 20, 12, 16, 8], '#2a0b4a')}
${ridge([4, 8, 16, 8, 12, 4, 0, 0, 0, 0, 0, 0, 0, 0, 4, 12, 8, 16, 8, 4], '#14052a')}
<rect y="${HORIZON}" width="${WIDTH}" height="${HEIGHT - HORIZON}" fill="#0a0118"/>
<path d="${rays()}" stroke="#ff2bd6" stroke-width="1" fill="none" opacity="0.7"/>
<path d="${floorLines()}" stroke="#2de2e6" stroke-width="1" fill="none" opacity="0.75"/>
<rect y="${HORIZON}" width="${WIDTH}" height="2" fill="#ff2bd6"/>
</svg>`
