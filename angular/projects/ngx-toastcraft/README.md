# ngx-toastcraft

Angular toast notifications with **15 built-in designs**: glass, neon, brutalist, Material, terminal, Windows 95 and more. A standalone provider, an injectable service, component and template toasts, an RxJS operator, and an HTTP error interceptor.

Works with **Angular 18 to 22**, with or without zone.js. No CSS import and no `@angular/animations` needed.

- **Small:** adds 11.0 KB gzipped to an Angular build, 40% less than ngx-toastr and 56% less than ngx-sonner. [How it was measured](https://github.com/AnantDuhan/toastcraft#bundle-size)
- **Accessible:** 0 axe violations across every design in light and dark mode, screen-reader announcements and an <kbd>Alt</kbd>+<kbd>T</kbd> shortcut to reach toasts. [Full audit](https://github.com/AnantDuhan/toastcraft/blob/main/ACCESSIBILITY.md)

**[Try every design in the playground](https://toastcraft.netlify.app/)**

## Setup

```bash
ng add ngx-toastcraft
```

That's it. `ng add` installs the package, asks which design and position you'd like, and adds `provideToastcraft()` to your app, with an import for the design you picked. It works with standalone apps and with `NgModule` apps.

To choose without the prompts:

```bash
ng add ngx-toastcraft --design=glass --position=bottom-right
```

### Manual setup

If you'd rather set it up yourself, install the package and add the provider:

```bash
npm i ngx-toastcraft
```

```ts
// app.config.ts
import { provideToastcraft } from 'ngx-toastcraft';
import { glass } from 'ngx-toastcraft/designs';

export const appConfig: ApplicationConfig = {
  providers: [provideToastcraft({ designs: [glass], design: 'glass', position: 'bottom-right' })],
};
```

`provideToastcraft()` is optional. Without it, toasts use the defaults (`minimal`, top right).

## Designs

`minimal` is the default and always included. Every other design is imported from `ngx-toastcraft/designs` and passed in `designs`, so only the ones you use end up in your bundle. Each adds 0.1 to 0.5 KB gzipped.

```ts
import { brutalist, glass } from 'ngx-toastcraft/designs';

provideToastcraft({ designs: [glass, brutalist], design: 'glass' });

// later, for one toast
this.toast.error('Payment failed', { design: 'brutalist' });
```

Available: `pastel`, `glass`, `neon`, `brutalist`, `material`, `island`, `terminal`, `classic`, `gradient`, `outline`, `paper`, `neumorphic`, `stripe` and `editorial`, or `allDesigns` for all of them. If a toast asks for a design that isn't loaded, it still shows, with the plain base style, and the console says which import to add.

## Showing toasts

```ts
import { ToastService } from 'ngx-toastcraft';

export class ProfileComponent {
  private toast = inject(ToastService);

  save() {
    this.toast.success('Changes saved', { description: 'Your profile is up to date.' });
  }
}
```

| Method | |
| --- | --- |
| `show`, `success`, `error`, `warning`, `info` | Show a toast. Returns its id. |
| `loading` | Spinner toast that stays until you update or dismiss it |
| `update(id, options)` | Merge new options into a toast. Components and templates inside it keep their state. |
| `replace(id, options)` | Replace a toast's options entirely, removing any component or template |
| `dismiss(id?)` | Dismiss one toast, or all of them |
| `promise(promise, messages)` | Loading, then success or error |
| `track(messages)` | The same, as an RxJS operator |
| `component(Type, options)` | Render a component inside a toast |
| `template(templateRef, options)` | Render an `<ng-template>` inside a toast |
| `configure(config)` | Change settings at runtime |
| `active` | Signal of the toasts currently on screen |
| `events` | Observable of show, update and dismiss events |

Every option from [toastcraft](https://www.npmjs.com/package/toastcraft) works here: `design`, `position`, `duration`, `actions`, `progress`, `icon`, `accent`, `closeOnClick`, `onDismiss` and more.

### Actions

```ts
this.toast.show('Message deleted', {
  actions: [
    { label: 'Undo', onClick: () => this.restore() },
    { label: 'Dismiss', variant: 'secondary' },
  ],
});
```

## React to toasts on screen

`active()` is a signal of the toasts currently on screen, oldest first. It updates on its own as toasts are shown, updated and dismissed, with or without zone.js.

```ts
export class AppComponent {
  private toast = inject(ToastService);

  // Hide the floating action button while any toast is visible
  showFab = computed(() => this.toast.active().length === 0);

  // Count errors that are still on screen
  errorCount = computed(() => this.toast.active().filter((t) => t.type === 'error').length);
}
```

```html
@if (showFab()) {
  <button class="fab">New report</button>
}
```

Each entry has the toast's `id`, `type`, `title`, `description`, `position` and `design`. Queued toasts (with `overflow: 'queue'`) appear once they're shown, and dismissed toasts are removed right away.

## Track an Observable

`track()` shows a loading toast on subscribe, a success toast when the Observable completes, and an error toast if it fails. Unsubscribing early dismisses the loading toast. Values and errors pass through unchanged.

```ts
this.http.post('/api/reports', report).pipe(
  this.toast.track({
    loading: 'Saving report…',
    success: (saved) => `Saved ${saved.name}`,
    error: 'Could not save the report',
  }),
).subscribe();
```

## Component toasts

Inject `ToastRef` to dismiss the toast, update it, or replace it with a plain toast.

```ts
@Component({
  selector: 'app-invite-toast',
  template: `
    <strong>{{ name() }} invited you</strong>
    <button (click)="accept()">Accept</button>
  `,
})
export class InviteToast {
  name = input.required<string>();
  private toastRef = inject(ToastRef);

  accept() {
    this.toastRef.replace({ type: 'success', title: 'Joined the board' });
  }
}

this.toast.component(InviteToast, { inputs: { name: 'Priya' }, duration: 0 });
```

`toastRef.update()` changes the toast around the component, such as its type or progress bar, and the component keeps its state. `toastRef.replace()` removes the component and shows a plain toast instead.

The component is destroyed when the toast is dismissed or replaced, so `ngOnDestroy` and `DestroyRef` work as usual.

## Template toasts

`let-toast` gives you the `ToastRef`. Pass anything else through `context`.

```html
<ng-template #uploaded let-toast let-file="file">
  <strong>{{ file }} uploaded</strong>
  <button (click)="toast.dismiss()">Got it</button>
</ng-template>

<button (click)="toast.template(uploaded, { context: { file: 'report.pdf' } })">Upload</button>
```

## Toast on every failed HTTP request

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { toastcraftHttpErrors } from 'ngx-toastcraft';

provideHttpClient(withInterceptors([toastcraftHttpErrors()]));
```

- Shows a readable message per status: offline, 401, 403, 404, 429, timeouts and 5xx. It uses the server's `message` when one is sent.
- Shows one toast per status code at a time, so ten requests failing while offline produce one toast, not ten.
- Re-throws the error, so your own `catchError` and error handling keep working.

```ts
import { defaultHttpErrorMessage, toastcraftHttpErrors } from 'ngx-toastcraft';

toastcraftHttpErrors({
  // No toast for 404s from search; the page shows "no results" instead
  skip: (error, req) => error.status === 404 && req.url.includes('/search'),
  // Your auth flow handles 401s, so return null to show nothing for them
  message: (error) => (error.status === 401 ? null : defaultHttpErrorMessage(error)),
  options: { design: 'brutalist', duration: 8000 }, // load brutalist in provideToastcraft({ designs })
});
```

To skip a single request:

```ts
this.http.get(url, { context: new HttpContext().set(SKIP_ERROR_TOAST, true) });
```

## Change detection

Toast timers and animations run outside Angular's zone, so they never trigger change detection on their own. With zone.js, your callbacks (`onClick`, `onDismiss`, action handlers) run inside the zone, so updating component state from them works as normal.

### Zoneless apps

Zoneless apps (the default from Angular 21) have no zone to run outside of, so the timers simply never trigger change detection.

Callbacks work differently, though. A toast callback updates the view only if it **sets a signal** or calls `markForCheck()`. If it only changes a plain class field, the new value stays hidden until something else refreshes the view, which makes for confusing bugs. That's the normal zoneless rule for any code outside Angular's own templates.

```ts
export class InboxComponent {
  private toast = inject(ToastService);
  restored = signal(0);
  restoredCount = 0;

  delete() {
    this.toast.show('Message deleted', {
      actions: [
        // ✅ Updates the view: sets a signal
        { label: 'Undo', onClick: () => this.restored.update((n) => n + 1) },

        // ❌ In a zoneless app the view doesn't refresh until something else triggers a refresh
        { label: 'Undo (plain field)', onClick: () => this.restoredCount++ },
      ],
    });
  }
}
```

Component and template toasts aren't affected. They're attached to the application, so their own `(click)` bindings and signals update as usual. `active()` is a signal too, so it works the same way in both kinds of app.

## Accessibility

- Screen readers announce each toast once. Errors interrupt; everything else waits. Set `ariaLive: 'off'` to show a toast silently.
- <kbd>Alt</kbd>+<kbd>T</kbd> moves keyboard focus to the newest toast, which pauses it so there's time to act. Change it with `provideToastcraft({ hotkey: 'Ctrl+Shift+N' })`, or turn it off with `hotkey: false`.
- <kbd>Escape</kbd> closes the focused toast, and focus goes back to where it was.
- `prefers-reduced-motion` is respected.

Test results, fixes and known limits: [ACCESSIBILITY.md](https://github.com/AnantDuhan/toastcraft/blob/main/ACCESSIBILITY.md).

## SSR

Safe to use with server-side rendering. Toasts are only created in the browser.

## Migrating from ngx-toastr

Three commands move your app over:

```bash
npm uninstall ngx-toastr
ng add ngx-toastcraft
ng generate ngx-toastcraft:migrate
```

The migration:

- Rewrites `toastr.success(message, title)` as `toast.success(title, { description: message })`, flipping the arguments for you. It does the same for `error`, `warning`, `info` and `show`.
- Turns `provideToastr()` or `ToastrModule.forRoot()` into `provideToastcraft()` with your options mapped, merged with the one `ng add` created.
- Renames `ToastrService`, turns `clear()` and `remove()` into `dismiss()`, and converts your options objects.
- Removes ngx-toastr's stylesheet from `angular.json`.
- Keeps ngx-toastr's click-to-close and no close button, so toasts behave the same for your users.

Anything it can't convert safely is left as it is, marked with a `// TODO(ngx-toastcraft)` comment and listed with its file and line. Run it with a clean git working tree so you can review the diff. To migrate one project in a workspace, add `--project=<name>`.

### Migrating by hand

**1. Swap the packages.**

```bash
npm uninstall ngx-toastr
ng add ngx-toastcraft
```

`ng add` installs ngx-toastcraft and adds `provideToastcraft()` to your app for you.

Remove `node_modules/ngx-toastr/toastr.css` from the `styles` in `angular.json`. ngx-toastcraft ships its own styles.

**2. Move your options over and remove the old provider.**

```ts
// Before
provideToastr({ timeOut: 5000, positionClass: 'toast-bottom-right', progressBar: true, preventDuplicates: true });

// After
provideToastcraft({ duration: 5000, position: 'bottom-right', progress: true });
```

Delete `provideToastr()`, or `ToastrModule.forRoot()` in `NgModule` apps, and move its options into the `provideToastcraft()` that `ng add` created.

**3. Swap the service, and flip the arguments.** ngx-toastr takes `(message, title)`. ngx-toastcraft takes the title first, with the message as `description`:

```ts
// Before
this.toastr.success('Your profile is up to date.', 'Saved');

// After
this.toast.success('Saved', { description: 'Your profile is up to date.' });
```

If you only ever pass one argument, the call stays the same: `this.toastr.error('Failed')` becomes `this.toast.error('Failed')`.

### Option mapping

Global options go in `provideToastcraft()`. Per-toast options can also be set for every toast with `toastDefaults`, or per type with `typeDefaults`.

| ngx-toastr | ngx-toastcraft |
| --- | --- |
| `timeOut` | `duration` |
| `disableTimeOut: true` | `duration: 0` |
| `extendedTimeOut` | Not needed: toasts pause on hover and resume with the time left |
| `closeButton` | `dismissible` (on by default) |
| `tapToDismiss` (on by default) | `closeOnClick` (off by default) |
| `progressBar` | `progress` |
| `enableHtml` | `html` per toast, or `toastDefaults: { html: true }` for all toasts (trusted content only) |
| `positionClass: 'toast-top-right'` | `position: 'top-right'` (also `top-left`, `top-center`, `bottom-*`) |
| `newestOnTop` | `newestOnTop` |
| `maxOpened` | `maxVisible` |
| `autoDismiss: true` | `overflow: 'dismiss-oldest'` |
| `autoDismiss: false` | `overflow: 'queue'` |
| `preventDuplicates` | Pass the same `id`: a second toast with that id updates the first |
| `toastClass`, `titleClass`, `messageClass` | `className`, `classNames.title`, `classNames.description`, per toast or in `toastDefaults` |
| `iconClasses` | `icon` per toast, or per type with `typeDefaults: { error: { icon: '…' } }` |

### Methods and events

| ngx-toastr | ngx-toastcraft |
| --- | --- |
| `toastr.clear()` / `toastr.clear(id)` | `toast.dismiss()` / `toast.dismiss(id)` |
| `toastr.remove(id)` | `toast.dismiss(id)` |
| `activeToast.toastId` (number) | The returned id (string) |
| `activeToast.onTap` | `onClick` option |
| `activeToast.onShown` / `onHidden` | `onShow` / `onDismiss` options |
| `activeToast.onAction` | `actions` option |
| Custom toast component | `toast.component(YourComponent)` with `inject(ToastRef)` |

**Two behavior changes to check after migrating by hand** (the migration command keeps the old behavior for you):

1. Clicking a toast no longer closes it. Set `closeOnClick: true` in `provideToastcraft()` to keep the old behavior.
2. Toasts have a close button by default. Set `dismissible: false` to hide it.

## License

MIT
