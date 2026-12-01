# Changelog

All notable changes to `ngx-toastcraft` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/).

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
