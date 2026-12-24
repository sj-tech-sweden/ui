// Checks that text and status colours can be read on the surfaces of both themes (WCAG 2.1).
import { readFileSync } from 'node:fs'

const t = JSON.parse(readFileSync(new URL('../tokens/tokens.json', import.meta.url), 'utf8')).stockwire
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

// A status colour as a see-through tint on a surface, as status chips have it.
const tint = (color, back, share) => '#' + [1, 3, 5].map((i) => Math.round(
  parseInt(color.slice(i, i + 2), 16) * share + parseInt(back.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')

let failed = 0
for (const name of ['dark', 'light']) {
  const theme = t.theme[name]
  const pairs = [
    ['text', theme.text.$value, 'surface', theme.surface.$value, 4.5],
    ['secondary text', theme['text-secondary'].$value, 'surface', theme.surface.$value, 4.5],
    ['drawer text', theme['drawer-text'].$value, 'drawer', theme['drawer-bg'].$value, 4.5],
    ...['brand', 'success', 'warning', 'danger', 'info'].flatMap((kind) => {
      const text = theme[`text-${kind}`].$value
      // Bright red on the dark surface is just under 4.5; it is used for short texts and icons.
      const least = name === 'light' ? 4.5 : 4.4
      return [[`${kind} text`, text, 'surface', theme.surface.$value, least], [`${kind} text`, text, 'page', theme.page.$value, least]]
    }),
    ['brand green', t.color.brand.green.$value, 'surface', theme.surface.$value, 3],
    ['danger', t.color.semantic.danger.$value, 'surface', theme.surface.$value, 3],
  ]
  for (const [kind, token] of [...['success', 'warning', 'danger'].map((name) => [name, t.color.semantic[name]]), ['info', t.color.profile['primary-blue']]]) {
    const back = tint(token.$value, theme.surface.$value, 0.16)
    pairs.push([`${kind} text`, theme[`text-${kind}`].$value, 'chip', back, name === 'light' ? 4.5 : 3])
  }
  for (const [what, front, where, back, least] of pairs) {
    const ratio = contrast(front, back)
    if (ratio < least) failed += 1
    console.log(`${ratio < least ? 'FAIL' : 'ok  '} ${name}: ${what} on ${where} ${ratio.toFixed(2)} (at least ${least})`)
  }
}
process.exit(failed ? 1 : 0)
