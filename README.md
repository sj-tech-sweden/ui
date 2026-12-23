# SJ Tech UI

The shared look of [Stockwire Rental](https://github.com/sj-tech-sweden/stockwire-rental),
[Stagewire](https://github.com/sj-tech-sweden/stagewire) and
[HyperDeck Tools](https://github.com/sj-tech-sweden/hyperdeck-tools): colours, fonts, spacing, icons
and logos.

```bash
npm install @sj-tech-sweden/ui
```

## What is in it

| Import | What it is |
| --- | --- |
| `@sj-tech-sweden/ui/tokens.css` | All values as CSS variables (`--ec-*`), for the dark and the light theme |
| `@sj-tech-sweden/ui/fonts.css` | Raleway, bundled so that nothing loads from the internet |
| `@sj-tech-sweden/ui/icons.css` | Material icons as CSS classes, for pages without an icon font |
| `@sj-tech-sweden/ui/brand.json` | The `framework.config.brand` colours for Quasar |
| `@sj-tech-sweden/ui/quasar.css` | Readable brand and status text for Quasar's light mode |
| `@sj-tech-sweden/ui/tailwind.css` | A Tailwind 4 theme with the same colours, dark or light (`data-theme="light"` on `<html>`) |
| `@sj-tech-sweden/ui/tokens.json` | The source values in W3C Design Tokens format |
| `@sj-tech-sweden/ui/assets/*` | Logo, logo mark and cable motif as SVG |

## Use it

**Quasar** (`quasar.config.js`): put the shared CSS before the app's own.

```js
css: ['~@sj-tech-sweden/ui/fonts.css', '~@sj-tech-sweden/ui/tokens.css', '~@sj-tech-sweden/ui/quasar.css', 'app.css'],
framework: { config: { brand: require('@sj-tech-sweden/ui/brand.json') } },
```

**Tailwind 4:**

```css
@import "tailwindcss";
@import "@sj-tech-sweden/ui/tailwind.css";
@import "@sj-tech-sweden/ui/icons.css" layer(components);
```

## Light and dark

All apps share one light and one dark theme. For text in a brand or status colour, use
`--ec-text-brand`, `--ec-text-success`, `--ec-text-warning` and `--ec-text-danger`: they are darker in
the light theme. `--ec-primary`, `--ec-warning` and `--ec-danger` are for surfaces such as buttons and
banners, and are the same in both.

## Change a value

1. Edit `tokens/tokens.json`. It is the only place where values are set by hand. The Tailwind shades
   that have no token are in `scripts/build.mjs`.
2. Run `npm run build` and commit the files it writes.
3. Run `npm run check`. It also checks that text can be read on both themes. CI runs it too.

For Penpot, see [docs/penpot/IMPORT_GUIDE.md](docs/penpot/IMPORT_GUIDE.md).

## Release

release-please keeps a release pull request open. Merging it creates the release and publishes the
package to npm. Removing or renaming a token, a class or an import is a breaking change.

Publishing uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers), so there is no
npm token to store. It is set up once, after the first version has been published by hand:
on npmjs.com, open the package settings and add `sj-tech-sweden/ui` with the workflow `release.yml`.
