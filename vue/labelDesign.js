// The parts of EcLabelEditor that need no screen: names of fields, moving and resizing. All sizes are in mm.

export const GRID = 0.5

export const tidy = (value) => Math.round(value * 100) / 100
export const onGrid = (value) => tidy(Math.round(value / GRID) * GRID)
const within = (value, least, most) => Math.min(Math.max(value, least), Math.max(least, most))

/** The name of a field, also outside its group: "Product: Manufacturer" */
export const fullName = ({ group, label }) => (group ? `${group}: ${label}` : label)

/** `{name}` as `{Product}`, for the user. Two fields with the same name keep their keys. */
export function withNames(text, fields) {
  return String(text ?? '').replace(/\{([^{}]+)\}/g, (all, key) => {
    const field = fields.find((each) => each.key === key)
    return field && nameOf(field, fields) ? `{${fullName(field)}}` : all
  })
}
/** The other way round. Capitals don't matter. */
export function withKeys(text, fields) {
  return String(text ?? '').replace(/\{([^{}]+)\}/g, (all, name) => {
    const wanted = name.trim().toLowerCase()
    const field = fields.find((each) => fullName(each).toLowerCase() === wanted && nameOf(each, fields))
    return field ? `{${field.key}}` : all
  })
}
const nameOf = (field, fields) => fields.filter((each) => fullName(each).toLowerCase() === fullName(field).toLowerCase()).length === 1

/** The element with this id and the repeated part that holds it. */
export function find(design, id) {
  for (const element of design.elements) {
    if (element.id === id) return { element, parent: null }
    const child = element.elements?.find((each) => each.id === id)
    if (child) return { element: child, parent: element }
  }
  return { element: null, parent: null }
}

/** The design with other elements: `change` gets each one and gives one, or null to remove it. */
export function mapElements(design, change) {
  const through = (elements) => elements.map((element) => {
    const next = change(element)
    return next?.elements ? { ...next, elements: through(next.elements) } : next
  }).filter(Boolean)
  return { ...design, elements: through(design.elements) }
}

/** How far to move so that one of `edges` lands on one of `targets`: `{ by, at }`, or null when none is near. */
export function snap(edges, targets, reach) {
  let best = null
  for (const edge of edges) {
    for (const at of targets) {
      const by = at - edge
      if (Math.abs(by) <= reach && (!best || Math.abs(by) < Math.abs(best.by))) best = { by, at }
    }
  }
  return best
}

/** Where a box ends up when it is moved. `room` is `{ w, h }`, infinite on a side that grows. */
export function moved(box, dx, dy, { room, targets = { x: [], y: [] }, reach = 0 }) {
  const guides = {}
  const along = (axis, side, by) => {
    const from = box[axis] + by
    const found = snap([from, from + box[side] / 2, from + box[side]], targets[axis], reach)
    const wanted = found ? tidy(from + found.by) : onGrid(from)
    const at = within(wanted, 0, room[side] - box[side])
    if (found && at === wanted) guides[axis] = found.at
    return tidy(at)
  }
  return { x: along('x', 'w', dx), y: along('y', 'h', dy), guides }
}

/** A box when one of its corners is dragged. `corner` holds n or s, and w or e. */
export function resized(box, corner, dx, dy, { room, targets = { x: [], y: [] }, reach = 0, square = false, least = 1 }) {
  const guides = {}
  const side = (axis, length, by, first) => {
    const [from, to] = [box[axis], box[axis] + box[length]]
    // A side that isn't pulled stays off the grid when it was.
    if (!by) return [from, box[length]]
    const [low, high] = first ? [0, to - least] : [from + least, room[length]]
    const wanted = (first ? from : to) + by
    const found = square ? null : snap([wanted], targets[axis], reach)
    const edge = tidy(within(found ? found.at : onGrid(wanted), low, high))
    if (found && edge === tidy(found.at)) guides[axis] = found.at
    if (first) {
      const start = edge
      return [start, tidy(to - start)]
    }
    return [from, tidy(edge - from)]
  }
  let [x, w] = side('x', 'w', dx, corner.includes('w'))
  let [y, h] = side('y', 'h', dy, corner.includes('n'))
  if (square) {
    const most = Math.min(corner.includes('w') ? box.x + box.w : room.w - box.x, corner.includes('n') ? box.y + box.h : room.h - box.y)
    const length = tidy(Math.min(Math.max(w, h), most))
    if (corner.includes('w')) x = tidy(box.x + box.w - length)
    if (corner.includes('n')) y = tidy(box.y + box.h - length)
    w = h = length
  }
  return { x, y, w, h, guides }
}

/** An element a quarter turn further, around its middle. */
export function turned(element) {
  const x = Math.max(0, tidy(element.x + (element.w - element.h) / 2))
  const y = Math.max(0, tidy(element.y + (element.h - element.w) / 2))
  return { x, y, w: element.h, h: element.w, ...(!['line', 'box'].includes(element.kind) && { rotate: (element.rotate + 90) % 360 }) }
}

/** The box around all of these. */
export function around(elements) {
  const x = Math.min(...elements.map((each) => each.x))
  const y = Math.min(...elements.map((each) => each.y))
  return {
    x,
    y,
    w: tidy(Math.max(...elements.map((each) => each.x + each.w)) - x),
    h: tidy(Math.max(...elements.map((each) => each.y + each.h)) - y),
  }
}

/** Where each one goes when they are lined up: `{ id: { x } }` or `{ id: { y } }`. `at` is start, middle, end or spread. */
export function linedUp(elements, axis, at) {
  const side = axis === 'x' ? 'w' : 'h'
  const all = around(elements)
  if (at !== 'spread') {
    const share = { start: 0, middle: 0.5, end: 1 }[at]
    return Object.fromEntries(elements.map((each) => [each.id, { [axis]: tidy(all[axis] + (all[side] - each[side]) * share) }]))
  }
  // The same space between them, which is less than nothing when they overlap
  const inOrder = [...elements].sort((a, b) => a[axis] + a[side] / 2 - b[axis] - b[side] / 2)
  const space = (all[side] - inOrder.reduce((sum, each) => sum + each[side], 0)) / (inOrder.length - 1)
  let from = all[axis]
  return Object.fromEntries(inOrder.map((each) => {
    const place = [each.id, { [axis]: tidy(from) }]
    from += each[side] + space
    return place
  }))
}
