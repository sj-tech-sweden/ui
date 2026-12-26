// What an app gives to EcLabelEditor: the fields, the texts, the ready-made designs and something to try them with.
import { createDesign, readyDesigns } from '@sj-tech-sweden/label-printing'

const channels = ['Kick', 'Snare top', 'Hi-hat', '', 'Guitar amplifier left', 'Bass DI']
const sockets = (count) => channels.slice(0, count).map((channel, index) => ({ number: index + 1, channel }))
const logo = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 40" width="80" height="40"><path d="M0 40L40 0l40 40z"/></svg>')}`

const owner = { owner: 'Example Rental', phone: '08-123 45 67' }
// The designs that label-printing has, with the fields and the names of this app
const names = {
  qr: 'QR code and asset tag',
  barcode: 'Name and barcode',
  text: 'Large text',
  owner: 'Property of',
  large: 'Large, with QR code',
  largeBarcode: 'Large, with barcode',
  sign: 'Sign',
  upright: 'Upright, for a case',
  small: 'Small QR code',
  long: 'Long, with QR code',
  flag: 'Flag around a cable',
}
const common = readyDesigns({ title: '{name}', code: '{tag}', details: '{place}', more: '{serial}', owner: '{owner}', contact: '{phone}', logo: 'company' })
  .filter(({ key }) => names[key])
  .map(({ key, design }) => ({ label: names[key], design }))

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
  previousLabel: 'Previous label',
  nextLabel: 'Next label',
  severalLabels: (count) => `${count} labels`,
  label: 'Label',
  labelSize: 'Label size',
  fitContent: 'Fit what is on it to the size',
  ownSize: 'As each one is made',
  tight: 'Too little room for all of it',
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
  top: 'At the top',
  middle: 'Halfway down',
  bottom: 'At the bottom',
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
    'bad-qrcode': 'has too much text for a QR code.',
    'small-code': 'is too small to scan.',
    'close-code': 'has something on top of it or too close to scan it.',
    'no-value': 'is left out, because it has no value.',
    'text-cut': 'is too long for its place.',
    outside: 'is outside what a label printer reaches.',
  },
  number: { help: 'You can type a sum, such as 12+5', invalid: 'Not a number', range: ({ min, max }) => `Between ${min} and ${max}` },
}

export const labelDemo = {
  fieldsTitle: 'Fields of a device',
  fields: [
    { key: 'name', label: 'Name' },
    { key: 'tag', label: 'Asset tag', code: true },
    { key: 'place', label: 'Place' },
    { key: 'serial', label: 'Serial number' },
    { key: 'manufacturer', group: 'Product', label: 'Manufacturer' },
    { key: 'category', group: 'Product', label: 'Category' },
    { key: 'path', group: 'Location', label: 'Whole path' },
    { key: 'shelfCode', group: 'Location', label: 'Code' },
    { key: 'owner', group: 'Company', label: 'Name' },
    { key: 'phone', group: 'Company', label: 'Phone' },
  ],
  repeats: [
    { key: 'sockets', label: 'Socket', fieldsTitle: 'Fields of a socket', fields: [{ key: 'number', label: 'Socket' }, { key: 'channel', label: 'Channel' }] },
  ],
  logos: [{ key: 'company', label: 'Company logo' }],
  items: [
    { name: 'Moving light 300 W', tag: 'LGT-0042', place: 'Shelf B3', serial: 'A81-2207', manufacturer: 'Robe', category: 'Moving lights', path: 'Warehouse / Hall A / Shelf B3', shelfCode: 'A-B3', ...owner, sockets: sockets(3) },
    { name: 'Stage box 16 in, 8 out', tag: 'BOX-0007', place: '', serial: 'S16-0093', manufacturer: 'Midas', category: 'Stage boxes', path: '', shelfCode: '', ...owner, sockets: sockets(6) },
  ],
  content: {
    value: (element, item, parent) => item?.[element.source] ?? parent?.[element.source],
    logo: () => logo,
    items: (element, item) => (item?.[element.source] ?? []).filter((socket) => !element.onlyUsed || socket.channel),
  },
  readyMade: [
    {
      label: 'Name and QR code',
      design: createDesign({
        widthMm: 62,
        heightMm: 29,
        elements: [
          { id: 'name', kind: 'text', text: '{name}', x: 3, y: 4, w: 36, h: 5, size: 4, bold: true },
          { id: 'tag', kind: 'text', text: '{tag} · {place}', x: 3, y: 9.5, w: 36, h: 4, size: 3 },
          { id: 'serial', kind: 'text', text: 'No. {serial}', x: 3, y: 15, w: 36, h: 6, size: 4 },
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
    ...common,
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
    {
      label: 'List of sockets',
      design: createDesign({
        widthMm: 62,
        heightMm: 25,
        grow: 'height',
        elements: [
          { id: 'title', kind: 'text', text: '{name}', x: 3, y: 3, w: 56, h: 7, size: 5, bold: true },
          { id: 'under', kind: 'line', x: 3, y: 11, w: 56, h: 0.4 },
          {
            id: 'list',
            kind: 'repeat',
            source: 'sockets',
            direction: 'down',
            line: true,
            x: 3,
            y: 12,
            w: 56,
            h: 8,
            elements: [
              { id: 'row', kind: 'text', text: '{number}', x: 0, y: 1, w: 10, h: 6, size: 5, bold: true },
              { id: 'signal', kind: 'text', text: '{channel}', x: 12, y: 1, w: 44, h: 6, size: 4.5 },
            ],
          },
        ],
      }),
    },
  ],
  labels: labelTexts,
}
