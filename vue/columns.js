// The columns of EcTable: which ones show and how wide each one is. A column is a column of q-table
// that can also have:
//   width           its width in pixels when it doesn't grow (140)
//   min             it never gets narrower than this (80)
//   grow            its share of the space that is left, 0 to keep `width` (1)
//   required        can't be hidden. A column named `actions`, the buttons of a row, never can
//   defaultVisible  false for a column that shows only when it is chosen
//   cardTitle       true for the column that is the title when rows are cards, instead of the first one
//   card            false for a column that is only in the table, never on a card
//   resizable       false for a column with a fixed width

const narrowest = 48
const widest = 1200

export function withDefaults(column) {
  const actions = column.name === 'actions'
  return { min: 80, width: 140, grow: 1, required: actions, defaultVisible: true, resizable: !actions, ...column }
}

/** A width that was chosen, kept within limits. Gives null when it is not a number. */
export function clampWidth(column, width) {
  if (typeof width !== 'number' || !Number.isFinite(width)) return null
  return Math.round(Math.min(Math.max(width, narrowest, column.min), widest))
}

export const isVisible = (column, layout) => column.required
  || (layout.known.includes(column.name) ? layout.visible.includes(column.name) : column.defaultVisible)

/**
 * The width of every column that shows. Chosen widths come first, then columns that don't grow, and the
 * others share what is left, but never get less than their `min`. The table can then be wider than its
 * place, and scrolls sideways.
 */
export function computeWidths(columns, chosen, space) {
  const widths = {}
  let open = []
  for (const column of columns) {
    const width = clampWidth(column, chosen[column.name]) ?? (column.grow ? null : column.width)
    if (width === null) open.push(column)
    else widths[column.name] = width
  }
  let left = space - Object.values(widths).reduce((sum, width) => sum + width, 0)
  // A column that gets its minimum leaves less for the others, so share again until all have enough.
  for (;;) {
    const parts = open.reduce((sum, { grow }) => sum + grow, 0)
    const share = ({ grow }) => (left * grow) / parts
    const tight = open.filter((column) => share(column) < column.min)
    for (const column of tight.length ? tight : open) widths[column.name] = tight.length ? column.min : Math.floor(share(column))
    if (!tight.length) return widths
    left -= tight.reduce((sum, { min }) => sum + min, 0)
    open = open.filter((column) => !tight.includes(column))
  }
}

// What the user chose is kept in the browser. `known` are the columns there were then, so that one that
// is added later shows as it does for a new user.
const version = 1
export const emptyLayout = () => ({ known: [], visible: [], widths: {} })

export function loadLayout(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved?.v !== version) return emptyLayout()
    const { known, visible, widths } = saved
    return { known: Array.isArray(known) ? known : [], visible: Array.isArray(visible) ? visible : [], widths: { ...widths } }
  } catch {
    return emptyLayout()
  }
}

export function saveLayout(key, layout) {
  try {
    if (layout) localStorage.setItem(key, JSON.stringify({ v: version, ...layout }))
    else localStorage.removeItem(key)
  } catch {
    // The browser keeps nothing. The choice lasts until the page is closed.
  }
}
