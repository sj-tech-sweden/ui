/** A colour as '#rrggbb' in lowercase. Takes '#rgb' and '#rrggbb', with or without the '#'. Null when it is neither. */
export function toHex(text) {
  const digits = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(text ?? '').trim())?.[1].toLowerCase()
  if (!digits) return null
  return `#${digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits}`
}
