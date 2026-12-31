# AGENTS.md

- This is the home of the design for Stockwire Rental, Stagewire and HyperDeck Tools. Their guidelines
  send every design change here, and ask to move design components here whenever possible.
- To take in a component from an app, make it general: text, data and actions come in through props,
  slots and events. If two apps have their own version, make one that covers both.
- After a release, update the apps so that they use the new version and drop their own copy.
- This package holds only the look: tokens, fonts, icons, logos and shared Vue components for
  Quasar (`vue/`, with their styles in `css/components.css`). Keep out anything that knows about one app,
  calls an API or holds translations.
- `tokens/tokens.json` is the source. Never edit `css/tokens.css`, `css/quasar.css`, `css/tailwind.css`, `brand.json` or
  `tokens/tokens.penpot.json` by hand: run `npm run build`.
- Import Quasar parts in every component (`import { QBtn } from 'quasar'`), and give each component a test in `tests/`,
  a place in `demo/DemoPage.vue` and a row in the README.
- Run `npm run check` and `npm run check:browser` before a change is done. What only a real browser shows, such as layers,
  a phone and contrast, is tested in `browser/`. What opens on top of the page, such as a menu, also needs a line in
  `browser/access.check.js`.
- Everything must work with a keyboard and a screen reader. Don't leave out a rule to get a check to pass.
- Three apps depend on the names. Removing or renaming one is a breaking change (`!` in the commit).
- Nothing may load from the internet: the apps run offline and on closed networks.
- Conventional Commits (`feat(tokens): add a border colour`). Deliver changes as pull requests.
