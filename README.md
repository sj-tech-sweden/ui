# SJ Tech UI

The shared look of [Stockwire Rental](https://github.com/sj-tech-sweden/stockwire-rental),
[Stagewire](https://github.com/sj-tech-sweden/stagewire) and
[HyperDeck Tools](https://github.com/sj-tech-sweden/hyperdeck-tools): colours, fonts, spacing, icons,
logos and shared Vue components.

```bash
npm install @sj-tech-sweden/ui
```

## What is in it

| Import | What it is |
| --- | --- |
| `@sj-tech-sweden/ui/tokens.css` | All values as CSS variables (`--ec-*`), for the dark and the light theme |
| `@sj-tech-sweden/ui/fonts.css` | Raleway for headings and Source Sans 3 for other text, bundled so that nothing loads from the internet |
| `@sj-tech-sweden/ui/icons.css` | Material icons as CSS classes, for pages without an icon font |
| `@sj-tech-sweden/ui/brand.json` | The `framework.config.brand` colours for Quasar |
| `@sj-tech-sweden/ui/quasar.css` | Readable brand and status text for Quasar's light mode |
| `@sj-tech-sweden/ui/base.css` | The look of Quasar's own parts: page, text, cards, side menu, tables, menus and fields |
| `@sj-tech-sweden/ui/components.css` | The look of the shared Vue components |
| `@sj-tech-sweden/ui/vue/*` | Shared Vue components for Quasar, see below |
| `@sj-tech-sweden/ui/tailwind.css` | A Tailwind 4 theme with the same colours, dark or light (`data-theme="light"` on `<html>`) |
| `@sj-tech-sweden/ui/controls.css` | Buttons, tabs, fields and messages for Tailwind pages without Vue: `ec-btn` (`--primary`, `--danger`, `--soft`, `--flat`, `--sm`), `ec-tab`, `ec-input`, `ec-toast` |
| `@sj-tech-sweden/ui/tokens.json` | The source values in W3C Design Tokens format |
| `@sj-tech-sweden/ui/assets/*` | Logo, logo mark and cable motif as SVG |

## Use it

**Quasar** (`quasar.config.js`): put the shared CSS before the app's own.

```js
css: ['~@sj-tech-sweden/ui/fonts.css', '~@sj-tech-sweden/ui/tokens.css', '~@sj-tech-sweden/ui/quasar.css', '~@sj-tech-sweden/ui/base.css', '~@sj-tech-sweden/ui/components.css', 'app.css'],
framework: { config: { brand: require('@sj-tech-sweden/ui/brand.json') } },
```

**Tailwind 4:**

```css
@import "tailwindcss";
@import "@sj-tech-sweden/ui/tailwind.css";
@import "@sj-tech-sweden/ui/icons.css" layer(components);
@import "@sj-tech-sweden/ui/controls.css" layer(components);
```

## Vue components

For Vue 3 with Quasar 2. Import each one by its file:

```js
import EcPageHeader from '@sj-tech-sweden/ui/vue/EcPageHeader.vue'
```

| Component | What it is | Props | Slots and events |
| --- | --- | --- | --- |
| `EcHeader` | The bar at the top of the app, in the surface colour | `title`, `logo`, `menuLabel`, `skipLabel` (a button past the menu, for the keyboard) | default (buttons), `title`, `below` · `menu` |
| `EcSideMenu` | The pages of the app, in groups or as icons only, for a `q-drawer` | `items`, `path`, `title`, `mini`, `v-model:expanded` | `navigate` |
| `EcThemeSwitch` | Header button for light, dark or auto | `v-model`, `label`, `labels` | |
| `EcThemeOptions` | The same choice as items for an existing menu | `v-model`, `labels` | |
| `EcAuthPage` | Card in the middle of the page: login, setup, invitations | `title`, `subtitle`, `logo`, `logoAlt`, `image` | default (form), `subtitle` |
| `EcPageHeader` | Page title with buttons | `title`, `subtitle`, `backLabel`, `backTo` | default (buttons), `before`, `title` · `back` |
| `EcEmptyState` | A list or page with nothing in it | `icon`, `title`, `text`, `dense` | default (button) |
| `EcBanner` | Error, warning, success or information in the page | `tone`, `text`, `noIcon` | default (text), `action` |
| `EcStatusChip` | The state of one thing | `label`, `tone`, `icon` | default (label) |
| `EcMetricCard` | One number with its name | `label`, `value`, `caption`, `icon`, `tone`, `clickable` | default · `click` |
| `EcAsyncBtn` | A `q-btn` that ignores more presses until `action` is done | `action`, `loading` | default |
| `EcNumberField` | A number field that takes a sum, such as 120+30 | `v-model`, `labels`, `min`, `max`, `step`, `integer`, `decimals`, `units`, `nullable`, `live`, `hint` | default, `append` · `commit` |
| `EcDateField` | A date, or a date and time, typed or picked | `v-model`, `labels`, `time`, `options`, `required` | |
| `EcDateRange` | A start and an end that can't be before it | `v-model:from`, `v-model:to`, `labels`, `options` | |
| `EcTimeField` | A time of day, typed or picked. 9, 930 and 9.30 are enough to type | `v-model`, `labels`, `required` | |
| `EcSelect` | Choose from a list by typing a part of the name, and add what is missing. An option can have a caption, an icon and status labels (`chips`) | `v-model`, `options`, `emptyLabel`, `multiple`, `newLabel`, `allowNew`, `remote`, `loading` | `prepend`, `append`, `before`, `after` · `create`, `search` |
| `EcPasswordField` | A password or another secret, with a button that shows it | `v-model`, `labels` | `append` |
| `EcCopyField` | A link or a key that can be copied | `value`, `labels` | `copied` |
| `EcScan` | Takes in a code: typed, with the camera, from an NFC tag, or as text in a picture | `labels`, `active`, `initial`, `readText` | `captured` |
| `EcScanDialog` | The same in a dialog that closes when it has a code | `v-model`, `title`, `labels`, `initial`, `readText` | `captured` |
| `EcTable` | A `q-table` where the user chooses columns and their widths, with the column names always in view, and rows as cards on a phone | `columns`, `storageKey`, `labels`, `cards`, `testPrefix` | all of `q-table`, `toolbar`, `card-end` (more at the bottom of a card) |
| `EcUndoRedo` | Undo, redo and history buttons | `canUndo`, `canRedo`, `busy`, `undoTip`, `redoTip`, `labels` | `undo`, `redo`, `history` |
| `EcFileField` | Choose or drop a file, with a message when it is refused | `v-model`, `labels`, `icon`, `maxSize` | `append`, `after` |
| `EcColorField` | A colour, typed or picked. `presets` are colours, or `{ value, label }` to give one a name | `v-model`, `labels`, `presets` | |
| `EcColorPicker` | Ready-made colours and a free choice, for a menu or a dialog | `v-model`, `presets`, `clearLabel` | |
| `EcFilters` | Fields that narrow a list. On a phone they are behind a button | `label`, `active` (how many are in use) | default (the fields) |
| `EcLabelEditor` | Makes a label: text with fields, codes, logos, pictures, lines, boxes and repeated parts, on any size. A picture from the user becomes a part of the design, at most 300 kB. Several things can be moved and lined up together. What is on it, and the ready-made designs, can be fitted to another size. It checks the labels of all `items`, not only the one that is shown. A `group` on a ready-made design puts it under a heading, such as the ones that users saved. A `group` on a field puts it behind a name, such as the product of a device | `v-model` (the design), `fields`, `fieldsTitle`, `repeats`, `logos`, `items`, `itemName`, `content`, `sizes`, `readyMade`, `readonly`, `labels` | `start`, `actions` (Save, Print) |
| `EcLabelPreview` | A label as it is printed | `design`, `item`, `content`, `label` | |
| `EcDialog` | A dialog with a title, content that scrolls and buttons that stay in view | `v-model`, `title`, `subtitle`, `icon`, `closeLabel`, `size`, `fill`, `form` | default (content), `before`, `title`, `actions` · `submit` |
| `EcSidePanel` | The same along a side of the screen, for a history or the details of what is chosen. On a phone it fills the screen | those of `EcDialog`, `side` (`right`, `left`, `bottom`), `beside` (the page stays usable) | those of `EcDialog` |
| `EcConfirmDialog` | A question before something is done, opened with `$q.dialog` | `title`, `message`, `okLabel`, `cancelLabel`, `danger`, `action` | `ok`, `cancel` |
| `EcPromptDialog` | A question that is answered with a text, a password, a number or a choice, opened with `$q.dialog` | `title`, `message`, `label`, `type`, `options`, `multiple`, `initial`, `optional`, `check`, `field`, `okLabel`, `cancelLabel`, `danger`, `action` | `ok` (the value), `cancel` |

`tone` is `success`, `warning`, `danger`, `info` or `neutral` (a banner has no `neutral`). `EcAsyncBtn`,
`EcDialog`, `EcSidePanel`, `EcTable` and the fields pass all other props on to the Quasar component. A `q-form` is not sent
while a number, date, time or colour field in it shows that something is wrong, and the filled button of an `EcDialog`
does nothing until it is repaired. The comments in each
file say what `labels` holds.

The two label components need `npm install @sj-tech-sweden/label-printing`, which holds the design, draws it and prints it.
[`demo/label.js`](demo/label.js) has everything that an app gives to the editor, with all texts in `labels`. Give the editor a
height when it stands beside other things: its columns then scroll on their own.

With `base.css` every `q-card` looks like `ec-card`. Use `ec-card--inset` for a card inside another card, and
`ec-card-title` for its title. `ec-sticky-header` keeps the column names of a scrolling table in view, and
`ec-tap` makes a small round button big enough for a finger.

Run `npm run demo` to see every component, and change the theme at the top.

The components only show things. The app gives them translated text, and saves the theme and applies it.
Text props with a label are needed for screen readers. HyperDeck Tools has no Vue, so it uses the
classes in `controls.css`.

## Light and dark

All apps share one light and one dark theme. For text in a brand or status colour, use
`--ec-text-brand`, `--ec-text-success`, `--ec-text-warning`, `--ec-text-danger` and `--ec-text-info`: they are darker in
the light theme. `--ec-primary`, `--ec-warning`, `--ec-danger` and `--ec-info` are for surfaces such as
buttons and banners, and are the same in both. For less important text, use the class `ec-text-muted`. Quasar's
`text-grey` and `text-grey-5` to `-8` look the same, so that they can be read in both themes.
`--ec-border` goes around cards, and `--ec-border-field`, which is clearer, around fields.
`--ec-tint-success`, `-warning`, `-danger` and `-info` go behind
text in the same colour.

## Buttons

The main action is a filled button in `primary`, one in each place. The other actions are outlined in the same green:
`<q-btn outline color="primary">`. Buttons that delete are `negative`, and icon buttons in a row are `flat`. Quasar's
`secondary` is the same green, so don't use it to set two things apart. Text on `warning`, `orange` and `amber` is dark by itself.

## For everyone

The components aim at WCAG 2.2, level AA. `browser/access.check.js` checks on every change, with every menu, list and dialog open, that

- text can be read, every part has a name, and buttons are at least 24 px
- all of it works with a keyboard, a ring or a line shows where the focus is, and a dialog gives the focus back
- nothing goes outside a screen of 320 px, or with text of twice the size

It only sees what is on the demo page, so a new component must be there. What the app has to do:

- Give icon buttons an `aria-label`, and pictures an `alt`.
- Give the `q-list` in a `q-menu` a `role="group"`. A plain list can't hold buttons.
- A row of a table that can be pressed (`@row-click`) can't be reached with the keyboard. Put a button that does the same in
  the row.
- Give `EcHeader` a `skipLabel`, such as "Go to the content".
- `--ec-focus` changes the colour of the ring, for something on a background of its own.

## Change a value

1. Edit `tokens/tokens.json`. It is the only place where values are set by hand. The Tailwind shades
   that have no token are in `scripts/build.mjs`.
2. Run `npm run build` and commit the files it writes.
3. Run `npm ci` and `npm run check`. It also checks that text can be read on both themes, and tests the
   components. CI runs it too.
4. `npm run check:browser` opens the demo page in Chromium, in both themes, on a computer and as a phone, and looks for
   what is under [For everyone](#for-everyone). The first time, run `npx playwright install chromium`.

For Penpot, see [docs/penpot/IMPORT_GUIDE.md](docs/penpot/IMPORT_GUIDE.md).

## Release

release-please keeps a release pull request open. Merging it creates the release and publishes the
package to npm. Removing or renaming a token, a class or an import is a breaking change.

Publishing uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers), so there is no
npm token to store. It is set up once, after the first version has been published by hand:
on npmjs.com, open the package settings and add `sj-tech-sweden/ui` with the workflow `release.yml`.
