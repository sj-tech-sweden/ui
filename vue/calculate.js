// A small calculator for number fields: "120+30", "(300-45)/2", "2,5*40". It reads the text itself and
// never runs it as code.
const signs = { '×': '*', x: '*', '÷': '/', ':': '/', '−': '-' }
const token = /\s*(?:(\d+(?:[.,]\d*)?|[.,]\d+)([a-z]*)|([-+*/×÷:x()−]))/iy

function read(text, units) {
  const list = []
  const source = text.toLowerCase().trimEnd()
  token.lastIndex = 0
  while (token.lastIndex < source.length) {
    const match = token.exec(source)
    if (!match) return null
    let [, number, unit, sign] = match
    if (sign) {
      list.push(signs[sign] ?? sign)
      continue
    }
    // "3x40": the x is a sign, not a unit.
    if (unit.startsWith('x') && !(unit in units)) {
      token.lastIndex -= unit.length
      unit = ''
    }
    if (unit && !(unit in units)) return null
    list.push(Number(number.replace(',', '.')) * (unit ? units[unit] : 1))
  }
  return list
}

// sum = product (('+'|'-') product)*, product = value (('*'|'/') value)*, value = '-' value | number | '(' sum ')'
function work(list) {
  let at = 0
  const value = () => {
    const next = list[at++]
    if (typeof next === 'number') return next
    if (next === '-') return -value()
    if (next === '+') return value()
    if (next !== '(') return NaN
    const inside = sum()
    return list[at++] === ')' ? inside : NaN
  }
  const product = () => {
    let result = value()
    while (list[at] === '*' || list[at] === '/') result = list[at++] === '*' ? result * value() : result / value()
    return result
  }
  const sum = () => {
    let result = product()
    while (list[at] === '+' || list[at] === '-') result = list[at++] === '+' ? result + product() : result - product()
    return result
  }
  const result = sum()
  return at === list.length ? result : NaN
}

/**
 * The number that a text stands for, or null when it is not one.
 * - `current`: what the field had. A text that starts with + * or / goes on from it ("+50" adds 50).
 * - `units`: what a number with a unit is worth, such as { m: 100, cm: 1 } for a field in centimetres.
 */
export function calculate(text, { current = null, units = {}, decimals = 3 } = {}) {
  const list = read(String(text ?? ''), units)
  if (!list?.length) return null
  if (current !== null && current !== '' && Number.isFinite(Number(current)) && ['+', '*', '/'].includes(list[0])) list.unshift(Number(current))
  const result = work(list)
  if (!Number.isFinite(result)) return null
  // The "+ 0" turns -0 into 0.
  return Math.round(result * 10 ** decimals) / 10 ** decimals + 0
}

/** Is the text more than a plain number, so that the result is worth showing? */
export const isCalculation = (text) => !/^\s*(?:[-−]?\s*(?:\d+(?:[.,]\d*)?|[.,]\d+))?\s*$/.test(String(text ?? ''))
