import type { Register, ThemeMessageRule, ThemeSetArgs, ThemeSound } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

// An 8-bit / 16-bit synthwave look: a small neon palette on night purple,
// pixel art behind the conversation, boxes with pixel-cut corners and hard
// drop shadows, monospace words and chiptune cues. Dark only.
const { theme, problems } = makeColors({
  label: 'Synthwave retro (8-bit)',
  only: 'dark',
  roles: { accent: '#ff2bd6', danger: '#ff3864', success: '#39ff9f', warning: '#ffd319', pro: '#2de2e6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#120428',
        'surface-1': '#1a0836',
        'surface-2': '#220c42',
        'surface-3': '#29104c',
        'text-primary': '#f6ecff',
        'text-secondary': '#d9c4f2',
        'text-muted': '#b39cd6',
      },
    },
  },
})

const SCENE_NAME = 'pixel-sunset'

// A 24 by 24 box with stepped, pixel-cut corners: a 2-unit border around a
// filled middle. The 8-unit slice keeps each corner whole while the edges
// stretch to fit any message.
const PIXEL_BORDER = 'M4 0H20V2H22V4H24V20H22V22H20V24H4V22H2V20H0V4H2V2H4Z'
const PIXEL_INSIDE = 'M6 2H18V4H20V6H22V18H20V20H18V22H6V20H4V18H2V6H4V4H6Z'

type Hex = `#${string}`

function pixelBox(border: Hex, inside: Hex, shadow: Hex): ThemeMessageRule {
  return {
    color: '#f6ecff',
    backgroundColor: inside,
    padding: 14,
    shadow: { x: 4, y: 4, blur: 0, color: shadow },
    fill: {
      vector: {
        viewBox: 24,
        slice: 8,
        paths: [
          { d: PIXEL_BORDER, color: border },
          { d: PIXEL_INSIDE, color: inside },
        ],
      },
    },
  }
}

// Square-wave blips, kept short and quiet so they can play beside work for
// hours. The desktop app plays them only after the speaker button is pressed.
const SOUND: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'triangle', notes: ['A2', 'E3'], drone: true, gain: 0.08, filter: { type: 'lowpass', hz: 600 } },
      {
        wave: 'square',
        notes: ['A4', 'C5', 'E5', 'G5', 'A5'],
        scatter: 0.15,
        gain: 0.05,
        attack: 0.005,
        release: 0.25,
        filter: { type: 'lowpass', hz: 2400 },
      },
    ],
  },
  cues: {
    send: { layers: [{ wave: 'square', notes: ['C5', 'E5', 'G5'], step: 0.04, gain: 0.18, release: 0.08 }] },
    tool: { layers: [{ wave: 'square', notes: ['A5'], gain: 0.06, release: 0.03, filter: { type: 'lowpass', hz: 3000 } }] },
    done: { layers: [{ wave: 'square', notes: ['E5', 'B5'], step: 0.07, gain: 0.2, release: 0.2 }] },
    ask: { layers: [{ wave: 'square', notes: ['G5', 'G5'], step: 0.12, gain: 0.18, release: 0.06 }] },
    compact: { layers: [{ wave: 'triangle', notes: ['C6'], glide: -12, gain: 0.18, release: 0.3 }] },
    error: { layers: [{ wave: 'square', notes: ['E3', 'C3'], step: 0.12, glide: -2, gain: 0.2, release: 0.2 }] },
    click: { layers: [{ wave: 'square', notes: ['C5', 'D5', 'E5', 'G5', 'A5', 'C6'], gain: 0.12, release: 0.08 }] },
  },
}

// No blur behind the conversation: blurring the backdrop on every repaint
// costs more than it adds. The tint alone keeps text readable over the scene.
const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#120428', opacity: 0.7 } },
}

const STYLED: ThemeSetArgs = {
  ...BASE,
  style: {
    Text: { fontFamily: ['mono'], fontSize: 14, lineHeight: 22 },
    Heading: { color: '#ffd319', fontFamily: ['mono'], fontWeight: 'bold', letterSpacing: 2 },
    UserMessage: pixelBox('#ff2bd6', '#2a0a45', '#ff2bd688'),
    AssistantMessage: pixelBox('#2de2e6', '#160631', '#2de2e677'),
    ToolUse: { color: '#d9c4f2', fontFamily: ['mono'], backgroundColor: '#1a0836', radius: 0, paddingX: 8 },
  },
}

// Tried in order. Each fallback drops what an older build may refuse:
// first sound, then style. Colors and the backdrop always stay.
const ATTEMPTS: readonly ThemeSetArgs[] = [{ ...STYLED, sound: SOUND }, STYLED, BASE]

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    for (const [index, look] of ATTEMPTS.entries()) {
      try {
        const set = await $.theme.set(look)

        if (!set.isDrawn) {
          $.ui.status(set.reason)
        }
        break
      } catch (error) {
        $.ui.log(String(error))

        if (index === ATTEMPTS.length - 1) {
          throw error
        }
      }
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== SCENE_NAME) {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="A pixel-art neon sun setting behind mountains over a neon grid" />
  })
}
