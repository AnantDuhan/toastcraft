# Changelog

All notable changes to `ngx-toastcraft` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/).

## [0.4.1] - 2026-12-09

### Fixed

- The 0.4.0 package on npm was built before the toastcraft 0.3.0 changes were added. It depended on toastcraft `^0.2.0`, so it didn't get the accessibility fixes or the smaller bundle, and it had no `ngx-toastcraft/designs` entry. 0.4.1 contains everything described under 0.4.0.

## [0.4.0] - 2026-12-03

Requires toastcraft 0.3.0, which splits out the designs and fixes everything an accessibility audit found. See [ACCESSIBILITY.md](https://github.com/AnantDuhan/toastcraft/blob/main/ACCESSIBILITY.md).

### Breaking changes

- **Designs other than `minimal` must be imported** from the new `ngx-toastcraft/designs` entry and passed in `designs`. An app now ships only the designs it uses: ngx-toastcraft adds 11.0 KB gzipped to an Angular build, down from 12.7 KB.

  ```ts
  // Before
  provideToastcraft({ design: 'glass' });

  // After
  import { glass } from 'ngx-toastcraft/designs';
  provideToastcraft({ designs: [glass], design: 'glass' });
  ```

- **Toasts are no longer live regions** (`role="status"` or `role="alert"`). Screen readers are told about them through a hidden live region instead. Tests that find toasts with `getByRole('status')` or `getByRole('alert')` need another query, such as `getByText()`.

### Added

- `ngx-toastcraft/designs`: every design except `minimal`, and `allDesigns`.
- `ng add` imports the design you pick, so only that design ends up in your bundle.
- From toastcraft 0.3.0: an <kbd>Alt</kbd>+<kbd>T</kbd> shortcut to reach the newest toast (`hotkey` option), reliable screen-reader announcements, focus that returns where it was when a toast closes, and WCAG AA contrast in every design.
- `ng generate ngx-toastcraft:migrate`: moves an app from ngx-toastr to ngx-toastcraft automatically.
  - Rewrites `toastr.success(message, title)` calls to `toast.success(title, { description: message })`, and does the same for `error`, `warning`, `info` and `show`, with the toast type from `show()`.
  - Converts `provideToastr()` and `ToastrModule.forRoot()` to `provideToastcraft()`, mapping every option. If `ng add` already added a `provideToastcraft()`, the two are merged into one.
  - Converts options objects typed `IndividualConfig` or `GlobalConfig`, and keeps options passed by reference.
  - Renames `ToastrService` everywhere, including `inject()`, constructors and test providers, and turns `clear()` and `remove()` into `dismiss()`.
  - Removes the ngx-toastr stylesheet from `angular.json` and from global style files.
  - Keeps ngx-toastr's click-to-close and no close button, so toasts behave the same after migrating.
  - Anything it can't convert safely is left in place and marked with a `// TODO(ngx-toastcraft)` comment, and listed with file and line at the end.
  - Running it a second time changes nothing. Use `--project` to migrate one project only.
- Tested by migrating real ngx-toastr apps on Angular 18, 19, 20, 21 and 22, standalone and `NgModule`.

## [0.3.0] - 2026-11-29

### Added

- `ng add ngx-toastcraft`: installs the package, asks which design and position you'd like, and adds `provideToastcraft()` to your app. Works with standalone apps (`app.config.ts`) and `NgModule` apps, and does nothing if it's already set up. Options: `--project`, `--design`, `--position`.
- Tested with real `ng add` runs on Angular 18, 19, 20, 21 and 22.

## [0.2.0] - 2026-11-29

### Added

- `ToastService.active()`: a signal of the toasts currently on screen, oldest first, with each toast's id, type, title, description, position and design. Use it with `computed()`, for example to hide a floating action button while a toast is visible.
- `ActiveToast` type export.

### Fixed

- Updating a component or template toast, with `ToastService.update()`, `ToastRef.update()` or `configure()`, no longer destroys and recreates the component. Its state is kept.

### Changed

- Requires `toastcraft` 0.2.0 or newer.

## [0.1.0] - 2026-11-24

### Added

- `provideToastcraft()` standalone provider and `TOASTCRAFT_CONFIG` token.
- `ToastService` with `show`, `success`, `error`, `warning`, `info`, `loading`, `update`, `replace`, `dismiss`, `promise`, `configure` and an `events` Observable.
- `track()` RxJS operator: loading, then success or error toasts for an Observable.
- Component toasts with `ToastService.component()`, input binding and an injectable `ToastRef`.
- Template toasts with `ToastService.template()` and `let-toast` context.
- `toastcraftHttpErrors()` interceptor with readable per-status messages, per-status deduplication, `skip`, custom messages and the `SKIP_ERROR_TOAST` context token.
- Zone-aware: timers run outside Angular's zone; user callbacks run inside it. Works zoneless.
- Migration guide from ngx-toastr.
- Tested in browsers on Angular 18, 19, 20, 21 and 22.
