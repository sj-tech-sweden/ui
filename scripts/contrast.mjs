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

let failed = 0
for (const name of ['dark', 'light']) {
  const theme = t.theme[name]
  const pairs = [
    ['text', theme.text.$value, 'surface', theme.surface.$value, 4.5],
    ['secondary text', theme['text-secondary'].$value, 'surface', theme.surface.$value, 4.5],
    ['drawer text', theme['drawer-text'].$value, 'drawer', theme['drawer-bg'].$value, 4.5],
    ['brand green', t.color.brand.green.$value, 'surface', theme.surface.$value, 3],
    ['danger', t.color.semantic.danger.$value, 'surface', theme.surface.$value, 3],
  ]
  for (const [what, front, where, back, least] of pairs) {
    const ratio = contrast(front, back)
    if (ratio < least) failed += 1
    console.log(`${ratio < least ? 'FAIL' : 'ok  '} ${name}: ${what} on ${where} ${ratio.toFixed(2)} (at least ${least})`)
  }
}
process.exit(failed ? 1 : 0)
