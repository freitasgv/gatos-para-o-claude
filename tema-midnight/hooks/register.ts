import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Paleta: Midnight #111722, Graphite #292A32, Pomegranate #87344C, Ivory #E8E5DD, Antique Gold #A58B62.
const { theme, problems } = makeColors({
  label: 'Midnight & Pomegranate',
  roles: {
    accent: { seed: '#87344c', stops: { 600: '#87344c' }, fillShade: 600 },
    // Dourado exato nos preenchimentos e no texto escuro; 600 é o texto sobre Ivory, onde o exato não se lê.
    pro: { seed: '#a58b62', stops: { 300: '#a58b62', 600: '#755f3a' }, fillShade: 300 },
    danger: '#b5402f',
    success: '#5b7a55',
    warning: '#b8802f',
  },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e8e5dd',
        'surface-1': '#f1efe9',
        'surface-2': '#f9f8f4',
        'text-primary': '#111722',
        'text-secondary': '#3d3e48',
        'text-muted': '#5c5b61',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#111722',
        'surface-1': '#1d212a',
        'surface-2': '#292a32',
        'surface-3': '#2f3039',
        'text-primary': '#e8e5dd',
        'text-secondary': '#c9c5bb',
        'text-muted': '#a7a39b',
      },
    },
    // O Pomegranate exato dá 2,25:1 sobre o Midnight; este tom chega a 3:1.
    roles: { accent: { seed: '#87344c', stops: { 450: '#a34661' }, fillShade: 450 } },
  },
})

const COLORS: ThemeSetArgs = { colors: theme }

const LOOK: ThemeSetArgs = {
  ...COLORS,
  // Títulos em dourado; a letra é a do app.
  style: { Heading: { color: 'text-pro' } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    try {
      await $.theme.set(LOOK)
    } catch (error) {
      // Uma versão do app sem suporte a `style` recusa o tema inteiro: ficam só as cores.
      $.ui.log(String(error))
      await $.theme.set(COLORS)
    }

    return next(e)
  })
}
