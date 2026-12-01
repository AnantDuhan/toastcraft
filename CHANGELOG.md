# Changelog

All notable changes to `toastcraft` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/).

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