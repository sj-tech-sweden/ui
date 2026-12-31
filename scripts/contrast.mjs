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
      return [[`${kind} text`, text, 'surface', theme.surface.$value, 4.5], [`${kind} text`, text, 'page', theme.page.$value, 4.5]]
    }),
    ['brand green', t.color.brand.green.$value, 'surface', theme.surface.$value, 3],
    ['danger', t.color.semantic.danger.$value, 'surface', theme.surface.$value, 3],
    ...['surface', 'page'].map((back) => ['line around a field', theme['border-field'].$value, back, theme[back].$value, 3]),
  ]
  for (const [kind, token] of ['success', 'warning', 'danger', 'info'].map((name) => [name, t.color.semantic[name]])) {
    const back = tint(token.$value, theme.surface.$value, 0.16)
    pairs.push([`${kind} text`, theme[`text-${kind}`].$value, 'chip', back, 4.5])
  }
  for (const [what, front, where, back, least] of pairs) {
    const ratio = contrast(front, back)
    if (ratio < least) failed += 1
    console.log(`${ratio < least ? 'FAIL' : 'ok  '} ${name}: ${what} on ${where} ${ratio.toFixed(2)} (at least ${least})`)
  }
}

// Text on buttons and banners. The colours are the same in both themes.
for (const [what, back, front] of [
  ['white', t.color.brand.green.$value, '#FFFFFF'],
  ['white', t.color.semantic.success.$value, '#FFFFFF'],
  ['white', t.color.semantic.danger.$value, '#FFFFFF'],
  ['white', t.color.semantic.info.$value, '#FFFFFF'],
  ['dark text', t.color.semantic.warning.$value, '#1A1A1A'],
]) {
  const ratio = contrast(front, back)
  if (ratio < 4.5) failed += 1
  console.log(`${ratio < 4.5 ? 'FAIL' : 'ok  '} ${what} on ${back} ${ratio.toFixed(2)} (at least 4.5)`)
}
process.exit(failed ? 1 : 0)
