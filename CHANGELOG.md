# Changelog

All notable changes to `toastcraft` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/).

## [0.3.0] - 2026-12-03

This release splits the designs out so apps only ship the ones they use, and fixes every problem found by an accessibility audit. Results: [ACCESSIBILITY.md](ACCESSIBILITY.md) and the [README](README.md#proof-size-and-accessibility).

### Breaking changes

- **Designs other than `minimal` must be imported.** Import them from `toastcraft/designs` and load them with `designs`, `configure({ designs })` or `registerDesign()`. An app using one design now ships about 9.7 KB gzipped instead of 10.8 KB, despite the accessibility additions below. A toast that asks for a design that isn't loaded still shows, with the base style, and logs which import to add. The `<script>` tag build still includes every design.

  ```ts
  // Before
  toast.configure({ design: 'glass' });

  // After
  import { glass } from 'toastcraft/designs';
  toast.configure({ designs: [glass], design: 'glass' });
  ```

- **Toasts are no longer live regions.** They used `role="status"` or `role="alert"`, which made some screen readers miss the first toast or read toasts twice. Announcements now come from a hidden live region. Tests that find toasts with `getByRole('status')` or `getByRole('alert')` need another query, such as `getByText()`.
- `listDesigns()` returns the designs that are loaded, not every built-in name. `builtInDesigns` still lists all 15.

### Added

- `designs` option and a `toastcraft/designs` entry with each design and `allDesigns`. `registerDesign()` also accepts an imported design.
- Screen-reader announcements through a live region that exists before the first toast, so the first toast after a page load is announced. Errors are assertive; updates are announced once, with the latest text.
- `hotkey` option, default `'Alt+T'`: moves keyboard focus to the newest toast, which pauses it. Set to `false` to turn it off. With several toasters on a page, it goes to the newest toast in any of them.
- Focus returns to where it was when a focused toast closes, and stays on the same button when a focused toast re-renders.
- `bench/size` and `bench/a11y`: the size comparison and accessibility checks, so anyone can re-run them.

### Fixed

- Text contrast in nine design/theme combinations, so every design meets WCAG AA (4.5:1) in light and dark mode: action buttons in `minimal`, `pastel`, `glass`, `outline`, `stripe`, `brutalist`, `neumorphic` and `material`, `gradient`'s text, and `terminal`'s colored text in light mode. `gradient` is now a little darker.
- The `terminal` design's cursor and prompts (`█`, `>` and `$`) are no longer read out by screen readers.

## [0.2.1] - 2026-12-01

### Changed

- Build with TypeScript 7.0 and tsdown instead of tsup, which can't generate type definitions with TypeScript 7. The published files keep the same names and exports, and their types work with TypeScript 5.4 and newer. Building the repo now needs Node.js 22.18 or newer.

## [0.2.0] - 2026-11-29

### Added

- `toast.replace(id, options)` replaces a toast's options entirely instead of merging them. It's also available as `ctx.replace()` inside `render`, so custom content can turn its own toast into a plain one.

### Fixed

- Updating a toast with custom `render` content no longer destroys and re-renders that content. Its state, focus and typed input are kept. The content is only rendered again when a different `render` function is passed.
- Changing settings with `configure()` no longer re-renders custom content in toasts that are already on screen.

### Development

- The build failed after TypeScript 7 was installed, because TypeScript 7 removed the JavaScript API that tsup uses to generate type definitions. TypeScript is pinned to 6.0 for now. The published files are unchanged.
- Updated the `happy-dom` test environment to 21.x to fix a high-severity advisory. It's a development dependency only and doesn't affect the published package.

## [0.1.4] - 2026-11-23

### Fixed

- Stacked mode (`stacked: true`) now renders correctly. Previously, older toasts painted over the newest one in top positions, and in bottom positions the overlap was applied to the wrong edge, so toasts collided.
- Stacked toasts now overlap based on each toast's measured height, so toasts with longer descriptions stack cleanly.
- Hovering a stack now pauses every toast in it, so older toasts no longer disappear from behind the expanded stack.
- Stacked mode always keeps the newest toast at the screen edge, even when `newestOnTop` is `false`.

### Changed

- Collapsed stacks show the newest toast plus up to two older ones, scaled down behind it. Expand on hover or keyboard focus.
- Added the `--tc-peek` CSS variable to control how far older toasts peek out.

### Tests

- Added regression tests for stack order, re-indexing after dismissal, and pausing on hover.
- Fixed a test that leaked a toaster into later tests.

## [0.1.3] - 2026-10-08

### Security

- Hardened custom design registration by validating design names before generating CSS selectors.
- Added tests covering invalid custom design names.
- Added tests verifying that toast content is escaped by default.
- Confirmed trusted HTML remains an explicit opt-in through `html: true`.
- Updated development dependencies and regenerated the package lockfile.
- Verified the project with `npm audit` with 0 vulnerabilities.

### Tests

- Expanded security-focused test coverage.
- Verified the existing toast rendering, dismissal, queueing, promise, action, custom rendering, and design behavior.

### Maintenance

- Verified TypeScript type checking.
- Verified production builds.
- Verified the npm package contents before release.

## [0.1.2] - 2026-10-07

### Changed

- Updated package metadata and release information.
- Improved toast stacking behavior.
- Updated the documentation and playground.
- Added additional toast customization and configuration improvements.

### Fixed

- Fixed minor issues across the toast rendering and configuration flow.

## [0.1.1]

### Added

- Added additional toast customization capabilities.
- Improved toast configuration and presentation behavior.

## [0.1.0]

### Added

- Initial public release of `toastcraft`.
- Framework-agnostic toast notifications.
- TypeScript support.
- Multiple built-in toast designs.
- Multiple toast positions.
- Toast animations.
- Light, dark, and automatic themes.
- Auto-dismiss and manual dismissal.
- Pause on hover and focus loss.
- Progress indicators.
- Swipe-to-dismiss support.
- Toast queues and maximum visible toast limits.
- Stacked toast presentation.
- Promise-based toast handling.
- Toast actions.
- Custom icons.
- Custom rendering.
- Custom designs.
- Accessibility support.
- Reduced-motion support.
- SSR-safe initialization.

[0.2.1]: https://github.com/AnantDuhan/toastcraft/releases/tag/v0.2.1
[0.2.0]: https://github.com/AnantDuhan/toastcraft/releases/tag/v0.2.0
[0.1.4]: https://github.com/AnantDuhan/toastcraft/releases/tag/v0.1.4
[0.1.3]: https://github.com/AnantDuhan/toastcraft/releases/tag/v0.1.3
[0.1.2]: https://github.com/AnantDuhan/toastcraft/releases/tag/v0.1.2
[0.1.1]: https://github.com/AnantDuhan/toastcraft/releases/tag/v0.1.1
[0.1.0]: https://github.com/AnantDuhan/toastcraft/releases/tag/v0.1.0