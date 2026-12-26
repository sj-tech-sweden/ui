// What an app gives to EcLabelEditor: the fields, the texts, the ready-made designs and something to try them with.
import { createDesign } from '@sj-tech-sweden/label-printing'

const channels = ['Kick', 'Snare top', 'Hi-hat', '', 'Guitar amplifier left', 'Bass DI']
const sockets = (count) => channels.slice(0, count).map((channel, index) => ({ number: index + 1, channel }))
const logo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 40" width="80" height="40"><path d="M0 40L40 0l40 40z"/></svg>')}`

export const labelTexts = {
  undo: 'Undo change',
  redo: 'Redo change',
  readyMade: 'Ready-made',
  readyMadeHelp: 'Replaces what is on the label. It can be undone.',
  close: 'Close',
  add: 'Add',
  addToRepeat: 'Add to the repeated part',
  kinds: { text: 'Text', qrcode: 'QR code', barcode: 'Barcode', logo: 'Logo', line: 'Line', repeat: 'Repeat' },
  newText: 'Text',
  searchFields: 'Search fields',
  stage: 'The label',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomFit: 'Fit the window',
  previousItem: 'Previous',
  nextItem: 'Next',
  anyLength: 'any length',
  severalLabels: (count) => `${count} labels`,
  label: 'Label',
  labelSize: 'Label size',
  atLeast: 'At least',
  turnLabel: 'Turn the label',
  help: 'Choose something on the label to change it. Drag it to move it, or use the arrow keys.',
  shows: 'Shows',
  insertField: 'Insert a field',
  unknownField: 'There is no field named',
  size: 'Size',
  look: 'Look',
  bold: 'Bold',
  left: 'To the left',
  center: 'In the middle',
  right: 'To the right',
  fit: 'Shrink to fit',
  lines: 'Most lines',
  whichLogo: 'Which logo',
  oneForEach: 'One for each',
  direction: 'Direction',
  toTheRight: 'To the right',
  downwards: 'Downwards',
  spacing: 'Spacing',
  lineBetween: 'Lines between',
  onlyUsed: 'Leave out unused',
  inRepeat: 'In the repeated part',
  place: 'Place',
  fromLeft: 'From left',
  fromTop: 'From top',
  width: 'Width',
  height: 'Height',
  turn: 'Turn',
  copy: 'Copy',
  remove: 'Remove',
  problems: {
    'bad-barcode': 'has a character that a barcode can’t hold.',
    'small-code': 'is too small to scan.',
    'text-cut': 'is too long for its place.',
    outside: 'is outside what a label printer reaches.',
  },
  number: { help: 'You can type a sum, such as 12+5', invalid: 'Not a number', range: ({ min, max }) => `Between ${min} and ${max}` },
}

export const labelDemo = {
  fieldsTitle: 'Fields of a device',
  fields: [
    { key: 'name', label: 'Product' },
    { key: 'tag', label: 'Asset tag', code: true },
    { key: 'place', label: 'Location' },
    { key: 'serial', label: 'Serial number' },
  ],
  repeats: [
    { key: 'sockets', label: 'Socket', fieldsTitle: 'Fields of a socket', fields: [{ key: 'number', label: 'Socket' }, { key: 'channel', label: 'Channel' }] },
  ],
  logos: [{ key: 'company', label: 'Company logo' }],
  items: [
    { name: 'Moving light 300 W', tag: 'LGT-0042', place: 'Shelf B3', serial: 'A81-2207', sockets: sockets(3) },
    { name: 'Stage box 16 in, 8 out', tag: 'BOX-0007', place: '', serial: 'S16-0093', sockets: sockets(6) },
  ],
  content: {
    value: (element, item, parent) => item?.[element.source] ?? parent?.[element.source],
    logo: () => logo,
    items: (element, item) => (item?.[element.source] ?? []).filter((socket) => !element.onlyUsed || socket.channel),
  },
  readyMade: [
    {
      label: 'Name, barcode and QR code',
      design: createDesign({
        widthMm: 62,
        heightMm: 29,
        elements: [
          { id: 'name', kind: 'text', text: '{name}', x: 3, y: 4, w: 36, h: 5, size: 4, bold: true },
          { id: 'tag', kind: 'text', text: '{tag} · {place}', x: 3, y: 9.5, w: 36, h: 4, size: 3 },
          { id: 'bars', kind: 'barcode', text: '{tag}', x: 3, y: 15, w: 36, h: 10 },
          { id: 'code', kind: 'qrcode', text: '{tag}', x: 41, y: 4, w: 18, h: 18 },
        ],
      }),
    },
    {
      label: 'Cable label',
      design: createDesign({
        widthMm: 25,
        heightMm: 12,
        grow: 'width',
        elements: [
          { id: 'cable', kind: 'text', text: '{name}', x: 2, y: 2, w: 90, h: 5, size: 4.5, bold: true },
          { id: 'where', kind: 'text', text: '{place}', x: 2, y: 7, w: 90, h: 3, size: 2.5 },
        ],
      }),
    },
    {
      label: 'Port strip',
      design: createDesign({
        widthMm: 25,
        heightMm: 29,
        grow: 'width',
        elements: [
          { id: 'box', kind: 'text', text: '{tag}', x: 2.5, y: 2.5, w: 5, h: 24, rotate: 270, align: 'center', bold: true, size: 3.5 },
          {
            id: 'sockets',
            kind: 'repeat',
            source: 'sockets',
            x: 8.5,
            y: 2.5,
            w: 20,
            h: 24,
            elements: [
              { id: 'number', kind: 'text', text: '{number}', x: 1, y: 1, w: 18, h: 10, size: 8, bold: true, align: 'center' },
              { id: 'channel', kind: 'text', text: '{channel}', x: 1, y: 12, w: 18, h: 10, size: 3, lines: 2, align: 'center' },
            ],
          },
        ],
      }),
    },
  ],
  labels: labelTexts,
}
