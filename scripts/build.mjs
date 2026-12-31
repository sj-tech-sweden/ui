// Writes the files that the apps use from tokens/tokens.json.
// `node scripts/build.mjs --check` only reports files that are out of date (CI runs it).
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const source = JSON.parse(readFileSync(new URL('tokens/tokens.json', root), 'utf8'))
const t = source.stockwire
const v = (group, name) => {
  const token = group.split('.').reduce((node, key) => node?.[key], t)?.[name]
  if (!token) throw new Error(`Missing token: ${group}.${name}`)
  return token.$value
}
const fonts = (list) => list.map((name) => (name.includes(' ') || name === 'Raleway' ? `"${name}"` : name)).join(', ')
const shadow = (s) => `${s.x} ${s.y} ${s.blur}${s.spread === '0px' ? '' : ` ${s.spread}`} ${s.color}`.replaceAll('0px', '0')
const tint = (color) => `rgba(${[1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).join(', ')}, 0.16)`
const group = (name, prefix, format = (x) => x) =>
  Object.keys(t[name]).filter((key) => !key.startsWith('$')).map((key) => `  --ec-${prefix}-${key}: ${format(v(name, key))};`)

// Text in a brand or status colour. The light theme needs darker ones to be readable.
const statusText = (name) => ['brand', 'success', 'warning', 'danger', 'info']
  .map((kind) => `  --ec-text-${kind}: ${v(`theme.${name}`, `text-${kind}`)};`).join('\n')

const theme = (name) => `  --ec-bg: ${v(`theme.${name}`, 'background')};
  --ec-surface: ${v(`theme.${name}`, 'surface')};
  --ec-border: ${v(`theme.${name}`, 'border')};
  --ec-border-field: ${v(`theme.${name}`, 'border-field')};
  --ec-drawer-bg: ${v(`theme.${name}`, 'drawer-bg')};
  --ec-drawer-text: ${v(`theme.${name}`, 'drawer-text')};
  --ec-text: ${v(`theme.${name}`, 'text')};
  --ec-text-secondary: ${v(`theme.${name}`, 'text-secondary')};
${statusText(name)}`

const note = 'Made from tokens/tokens.json by scripts/build.mjs. Do not edit.'

const tokensCss = `/* ${note} */
:root {
  --ec-primary: ${v('color.brand', 'green')};
  --ec-primary-600: ${v('color.brand', 'green-600')};
  --ec-accent: ${v('color.brand', 'green-dark')};
  --ec-profile-blue: ${v('color.profile', 'primary-blue')};

  --ec-success: ${v('color.semantic', 'success')};
  --ec-warning: ${v('color.semantic', 'warning')};
  --ec-danger: ${v('color.semantic', 'danger')};
  --ec-info: ${v('color.semantic', 'info')};

  /* The same as a tint, behind text in that colour */
${['success', 'warning', 'danger', 'info'].map((kind) => `  --ec-tint-${kind}: ${tint(v('color.semantic', kind))};`).join('\n')}

  --ec-surface-900: ${v('surface', '900')};
  --ec-surface-800: ${v('surface', '800')};
  --ec-surface-700: ${v('surface', '700')};

  --ec-text-primary: ${v('text', 'primary')};
  --ec-text-secondary: ${v('text', 'secondary')};
  --ec-border-subtle: ${v('border', 'subtle')};

${group('font', 'font', fonts).join('\n')}
${group('font-weight', 'font').join('\n')}
${group('font-size', 'size').join('\n')}

${group('spacing', 'space').join('\n')}

${group('radius', 'radius').join('\n')}

${group('shadow', 'shadow', shadow).join('\n')}

${group('motion', 'duration').join('\n')}
}

/* Dark theme. Quasar puts its class on <body>; some pages have it on <html>. */
html.q-dark,
body.q-dark,
html.body--dark,
body.body--dark {
${theme('dark')}
}

/* Light theme */
html:not(.q-dark):not(.body--dark),
body:not(.q-dark):not(.body--dark),
html.body--light,
body.body--light {
${theme('light')}
}
`

const brand = {
  primary: v('color.brand', 'green'),
  secondary: v('color.brand', 'green'),
  accent: v('color.brand', 'green-dark'),
  dark: v('surface', '900'),
  positive: v('color.semantic', 'success'),
  negative: v('color.semantic', 'danger'),
  info: v('color.semantic', 'info'),
  warning: v('color.semantic', 'warning'),
}

// Tailwind gets plain values, not var(), so that shades such as bg-red-500/20 also work in older
// browsers. The shades in between are tints of the same colours that only Tailwind pages use.
const low = (color) => color.toLowerCase()
const tailwindCss = `/* ${note}
   The Tailwind 4 theme for apps without Quasar. Dark, or light with data-theme="light" on <html>. */
@theme {
  --font-sans: ${fonts(v('font', 'body'))};
  --font-heading: ${fonts(v('font', 'heading'))};

  --radius-md: ${v('radius', 'sm')};
  --radius-lg: ${v('radius', 'sm')};

  /* Surfaces, borders and text */
  --color-slate-100: ${low(v('text', 'primary'))};
  --color-slate-200: #d3dfda;
  --color-slate-300: ${low(v('theme.dark', 'drawer-text'))};
  --color-slate-400: ${low(v('text', 'secondary'))};
  --color-slate-500: #8a9d95;
  --color-slate-600: #5f736b;
  --color-slate-700: #31424b;
  --color-slate-800: ${low(v('border', 'subtle'))};
  --color-slate-900: ${low(v('surface', '700'))};
  --color-slate-950: ${low(v('surface', '900'))};

  /* Lines around fields */
  --color-field-border: ${low(v('theme.dark', 'border-field'))};

  /* Main actions and what is selected */
  --color-brand-300: #7fcf95;
  --color-brand-400: ${low(v('color.brand', 'green-dark'))};
  --color-brand-500: ${low(v('color.brand', 'green-600'))};
  --color-brand-600: ${low(v('color.brand', 'green'))};
  --color-brand-950: #12251a;

  /* Working as it should */
  --color-emerald-300: #7fcf95;
  --color-emerald-400: ${low(v('color.brand', 'green-dark'))};
  --color-emerald-500: ${low(v('color.brand', 'green-dark'))};
  --color-emerald-600: ${low(v('color.semantic', 'success'))};

  --color-amber-300: #fbd38a;
  --color-amber-400: ${low(v('color.semantic', 'warning'))};
  --color-amber-500: ${low(v('color.semantic', 'warning'))};
  --color-amber-600: #c98a1d;

  /* Recording, errors and deleting */
  --color-red-300: #f5a3a3;
  --color-red-500: #e65656;
  --color-red-600: ${low(v('color.semantic', 'danger'))};
  --color-red-900: #5a1f1f;
  --color-rose-200: #fbd5d5;
  --color-rose-300: #f5a3a3;
  --color-rose-400: #ee7b7b;
  --color-rose-500: #e65656;
  --color-rose-600: ${low(v('color.semantic', 'danger'))};
  --color-rose-950: #2b1214;

  --color-sky-500: ${low(v('color.profile', 'primary-blue'))};

  /* Behind an open dialog, the same in both themes */
  --color-scrim: ${low(v('surface', '900'))};
}

/* Light theme. The steps keep their role: 100 is the strongest text and 950 the page behind the
   panels. */
:root[data-theme="light"] {
  --color-slate-100: ${low(v('theme.light', 'text'))};
  --color-slate-200: #1f2b2b;
  --color-slate-300: ${low(v('theme.light', 'drawer-text'))};
  --color-slate-400: ${low(v('theme.light', 'text-secondary'))};
  --color-slate-500: #586863;
  --color-slate-600: #93a39b;
  --color-slate-700: #cbd8d0;
  --color-slate-800: #dce6df;
  --color-slate-900: ${low(v('theme.light', 'surface'))};
  --color-slate-950: ${low(v('theme.light', 'page'))};

  --color-field-border: ${low(v('theme.light', 'border-field'))};

  --color-brand-300: #1f5829;
  --color-brand-400: ${low(v('theme.light', 'text-brand'))};
  --color-brand-950: #bfe3c8;
  --color-emerald-300: #23612d;
  --color-emerald-400: ${low(v('theme.light', 'text-success'))};

  --color-amber-300: #744800;
  --color-amber-400: ${low(v('theme.light', 'text-warning'))};

  --color-red-300: #9c2323;
  --color-red-900: #fbdcdc;
  --color-rose-200: #7f1d1d;
  --color-rose-300: #9c2323;
  --color-rose-400: ${low(v('theme.light', 'text-danger'))};
  --color-rose-500: #c23a3a;
  --color-rose-950: #fbdcdc;
}
`

// Penpot reads plain tokens only: no descriptions, shadows, motion or CSS gradients.
const strip = (node) => Object.fromEntries(Object.entries(node)
  .filter(([key, value]) => key !== '$description' && value?.$type !== 'gradient-css')
  .map(([key, value]) => [key, value && typeof value === 'object' && !Array.isArray(value) ? strip(value) : value]))
const { shadow: _shadow, motion: _motion, ...forPenpot } = t

const quasarCss = `/* ${note}
   Quasar writes its brand colours as text too (text-warning, color="negative" on an icon or a flat
   button). On a light surface they are too pale, so the light theme uses the darker text colours. */
body.body--light :is(.text-primary, .text-secondary) { color: var(--ec-text-brand) !important; }
body.body--light .text-accent { color: var(--ec-text-brand) !important; }
body.body--light .text-positive { color: var(--ec-text-success) !important; }
body.body--light .text-warning { color: var(--ec-text-warning) !important; }
body.body--light .text-negative { color: var(--ec-text-danger) !important; }
body.body--light .text-info { color: var(--ec-text-info) !important; }

/* Green and dark surfaces look the same in both themes, so text on them keeps the bright colours. */
body.body--light :is(.bg-primary, .bg-dark, .bg-black, .bg-grey-9, .bg-grey-10, .q-tooltip, .q-notification) {
${statusText('dark')}
  --ec-text-secondary: ${v('theme.dark', 'text-secondary')};
}
/* Green, and the grey of a tooltip, need white for all text. */
body:is(.body--light, .body--dark) :is(.bg-primary, .q-tooltip, .q-notification) { --ec-text-secondary: #FFFFFF; }
`

const json = (data) => `${JSON.stringify(data, null, 2)}\n`
const files = {
  'css/tokens.css': tokensCss,
  'css/tailwind.css': tailwindCss,
  'css/quasar.css': quasarCss,
  'brand.json': json(brand),
  'tokens/tokens.penpot.json': json({ stockwire: strip(forPenpot) }),
}

const check = process.argv.includes('--check')
const old = []
for (const [name, text] of Object.entries(files)) {
  const url = new URL(name, root)
  if (!check) writeFileSync(url, text)
  else {
    let current = ''
    try { current = readFileSync(url, 'utf8') } catch { /* a missing file is out of date */ }
    if (current !== text) old.push(name)
  }
}
if (old.length) {
  console.error(`Out of date: ${old.join(', ')}. Run npm run build and commit the result.`)
  process.exit(1)
}
