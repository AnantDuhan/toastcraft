<img src="https://raw.githubusercontent.com/AnantDuhan/toastcraft/main/docs/favicon.svg" alt="" width="72" height="72">

# toastcraft

### Toast notifications without locking you into one visual style.

**15 built-in designs. Zero runtime dependencies. Framework-agnostic. Fully typed. [Measured, not claimed](#proof-size-and-accessibility).**

[![npm version](https://img.shields.io/npm/v/toastcraft?style=flat-square)](https://www.npmjs.com/package/toastcraft)
[![npm downloads](https://img.shields.io/npm/dm/toastcraft?style=flat-square)](https://www.npmjs.com/package/toastcraft)
[![bundle size](https://img.shields.io/bundlephobia/minzip/toastcraft?style=flat-square)](https://bundlephobia.com/package/toastcraft)
[![license](https://img.shields.io/npm/l/toastcraft?style=flat-square)](https://github.com/AnantDuhan/toastcraft/blob/main/LICENSE)

**[Live Playground →](https://toastcraft.netlify.app/)** · **[npm](https://www.npmjs.com/package/toastcraft)** · **[GitHub](https://github.com/AnantDuhan/toastcraft)** · **[Contributing](https://github.com/AnantDuhan/toastcraft/blob/main/CONTRIBUTING.md)**

> Using Angular? Install [`ngx-toastcraft`](https://www.npmjs.com/package/ngx-toastcraft) for a provider, an injectable service, component toasts and an HTTP error interceptor. Coming from ngx-toastr? `ng generate ngx-toastcraft:migrate` moves your app over. See the [migration guide](https://toastcraft.netlify.app/migrate-from-ngx-toastr/).

![toastcraft designs](https://raw.githubusercontent.com/AnantDuhan/toastcraft/main/docs/showcase.svg)

## Install

```bash
npm i toastcraft
```

## Quick start

```ts
import { toast } from 'toastcraft';

toast.success('Changes saved');

toast.error('Upload failed', {
  description: 'The file is larger than 10 MB.',
});
```

No CSS import is required. Styles are injected on first use.

## 15 built-in designs

`minimal` · `pastel` · `glass` · `neon` · `brutalist` · `material` · `island` · `terminal` · `classic` · `gradient` · `outline` · `paper` · `neumorphic` · `stripe` · `editorial`

**One API. Completely different visual systems.** [See them all in the playground](https://toastcraft.netlify.app/).

`minimal` is the default and always included. Import any other design you use, so only those end up in your bundle:

```ts
import { createToaster } from 'toastcraft';
import { brutalist, glass } from 'toastcraft/designs';

const toast = createToaster({ designs: [glass, brutalist], design: 'glass' });

toast.error('Upload failed', { design: 'brutalist' });
```

You can also load a design into the default `toast` with `toast.configure({ designs: [glass] })` or `registerDesign(glass)`. Each design adds 0.1 to 0.5 KB gzipped. If a toast asks for a design that isn't loaded, it still shows, with the plain base style, and the console says which import to add.

## Why toastcraft?

- **15 built-in designs** instead of one fixed look
- **Framework agnostic** — Angular, React, Vue, vanilla JS and SSR
- **Zero runtime dependencies**
- **Deep configuration** — position, animation, duration, themes, queueing, stacking, actions and progress
- **Promise support** for loading → success/error flows
- **Small** — about 9.4 KB gzipped on its own, and the [smallest Angular toast library we measured](#proof-size-and-accessibility)
- **Accessible** — screen-reader announcements, a keyboard shortcut to reach toasts, focus that returns where it was, and reduced-motion support. [Audited](ACCESSIBILITY.md)
- **Custom designs** through `registerDesign()`
- **Fully typed** with TypeScript

## Proof: size and accessibility

Numbers you can check and re-run yourself, published whether they look good or bad.

### Bundle size

What each Angular toast library adds to an Angular 22 production build, with the CSS it needs, showing one success toast. Every library is set up the way its own README says.

| Library | JS added (minified) | CSS added | Total added, gzip | Total added, brotli |
| --- | ---: | ---: | ---: | ---: |
| **ngx-toastcraft 0.4.0** (toastcraft 0.3.0) | 33.7 KB | none needed | **11.0 KB** | 9.8 KB |
| ngx-toastr 20.0.5 | 52.1 KB | 5.2 KB | 18.4 KB | 16.0 KB |
| ngx-sonner 3.1.0 | 87.0 KB | none needed | 25.2 KB | 22.0 KB |
| @ngxpert/hot-toast 7.0.0 | 96.1 KB | 18.4 KB | 31.2 KB | 27.0 KB |

ngx-toastcraft is 40% smaller than ngx-toastr, 56% smaller than ngx-sonner and 65% smaller than hot-toast. That's with the default `minimal` design: each extra design you import adds 0.1 to 0.5 KB. Measured on 3 December 2026 with Angular 22.3. Method, code and raw numbers: [`bench/size`](bench/size).

### Accessibility

Every design was audited in light and dark mode. Toastcraft 0.2.1 had real problems, and they're fixed in 0.3.0:

| Check | 0.3.0 | 0.2.1 |
| --- | --- | --- |
| axe-core, WCAG 2.2 AA, 15 designs × 2 themes × 6 types | **0 violations** | 27 |
| Text contrast measured against the pixels behind it | **720 of 720 pass** | 65 fail |
| Keyboard, focus and screen-reader announcements | **17 of 17 pass** | 5 of 17 |
| VoiceOver and NVDA | **Not tested yet** | |

Automated checks can't hear what a screen reader says, so the VoiceOver and NVDA rows stay "not tested yet" until a person has done it. [ACCESSIBILITY.md](ACCESSIBILITY.md) has the full results, the fixes, known limits and a 15-minute test script if you'd like to help.

## Common patterns

### Loading and promises

```ts
await toast.promise(saveReport(), {
  loading: 'Saving report…',
  success: (report) => `Saved ${report.name}`,
  error: (err) => ({ title: 'Save failed', description: String(err) }),
});
```

### Actions

```ts
toast('Message deleted', {
  actions: [
    { label: 'Undo', onClick: () => restore() },
    { label: 'Dismiss', variant: 'secondary' },
  ],
});
```

### Stacked mode

```ts
toast.configure({
  stacked: true,
  maxVisible: 4,
});
```

Toasts collapse into a compact stack with the newest one at the screen edge and up to two older ones peeking out behind it. Hovering the stack, or moving keyboard focus into it, expands it and pauses every toast in it. Stacked mode always places the newest toast at the edge, regardless of `newestOnTop`. Adjust how far older toasts peek out with the `--tc-peek` CSS variable (default `12px`).

### Deduplication

```ts
toast.warning('You are offline', {
  id: 'network',
  duration: Infinity,
});
```

Calling the same `id` again updates the existing toast instead of creating another one.

### Custom content, update and replace

```ts
const id = toast.custom((el, ctx) => {
  el.innerHTML = '<strong>Priya invited you</strong> <button>Accept</button>';
  el.querySelector('button')!.onclick = () =>
    ctx.replace({ type: 'success', title: 'Joined the board', duration: 3000 });
  return () => {
    // runs when the content is removed: unmount framework components here
  };
});

toast.update(id, { type: 'info' }); // merges options; the custom content stays as it is
toast.replace(id, { title: 'Done' }); // replaces all options; the custom content is removed
```

`update()` keeps custom content mounted, including its state, focus and anything typed into it. It's only rendered again if you pass a different `render` function. Use `replace()`, on the toast or on the `ctx` passed to `render`, to turn an interactive toast into a plain one.

## Configuration

```ts
import { island } from 'toastcraft/designs';

toast.configure({
  position: 'bottom-center',
  designs: [island],
  design: 'island',
  theme: 'auto',
  animation: 'bounce',
  duration: 5000,
  progress: true,
  stacked: true,
  maxVisible: 3,
  overflow: 'queue',
});
```

Per-toast options can override the global configuration.

## Framework usage

toastcraft uses the DOM directly, so the same API works from Angular, React, Vue, vanilla JavaScript and other browser-based environments.

### Angular

Use the official adapter, [`ngx-toastcraft`](https://www.npmjs.com/package/ngx-toastcraft). It adds `provideToastcraft()`, an injectable `ToastService`, component and template toasts, an RxJS `track()` operator and an HTTP error interceptor. It supports Angular 18 to 22, and moving from ngx-toastr takes one command: `ng generate ngx-toastcraft:migrate`. See the [migration guide](https://toastcraft.netlify.app/migrate-from-ngx-toastr/).

```bash
ng add ngx-toastcraft
```

```ts
// app.config.ts
import { glass } from 'ngx-toastcraft/designs';

providers: [provideToastcraft({ designs: [glass], design: 'glass' })]

// any component
private toast = inject(ToastService);
save() { this.toast.success('Changes saved'); }
```

### React

```tsx
import { toast } from 'toastcraft';

toast.success('Saved');
```

For framework components inside a toast, use `toast.custom()` and return a cleanup function.

### Script tag

```html
<script src="https://unpkg.com/toastcraft"></script>
<script>
  Toastcraft.toast.success('Hello', { design: 'glass' });
</script>
```

The script-tag build includes every design, since there's nothing to import them with.

## Custom designs

Register a design without changing the library:

```ts
import { registerDesign } from 'toastcraft';

registerDesign('sunset', `
  & {
    --tc-bg: #ffedd5;
    --tc-fg: #7c2d12;
    border-radius: 20px;
  }

  & .tc-title {
    font-weight: 800;
  }
`);

toast.success('Looks warm', { design: 'sunset' });
```

## Theming

Every design uses CSS custom properties, so you can customize colors, typography and layout without creating a new design.

Available controls include:

- light / dark / system theme
- six positions
- six animations
- custom colors
- RTL
- custom width, gap and offsets
- custom classes and inline styles

## Accessibility

- Screen readers announce each toast once, through a live region that exists before the first toast. Errors interrupt; everything else waits. Set `ariaLive: 'off'` to show a toast silently.
- <kbd>Alt</kbd>+<kbd>T</kbd> moves keyboard focus to the newest toast. Change it with `hotkey`, or turn it off with `hotkey: false`.
- A toast pauses while it has keyboard focus or the mouse is over it, and while the tab is in the background.
- <kbd>Escape</kbd> closes the focused toast, and focus goes back to where it was.
- `prefers-reduced-motion` is respected.
- Content is escaped by default.

What was tested, the results and the known limits are in [ACCESSIBILITY.md](ACCESSIBILITY.md).

## SSR

Importing toastcraft is safe on the server. Calls made during SSR are no-ops until the browser is available.

## Browser support

Current Chrome, Edge, Firefox and Safari. toastcraft uses modern CSS features including `color-mix()`, `:has()` and grid transitions.

## Roadmap

- [x] 15 built-in designs
- [x] Framework-agnostic core
- [x] Promise API
- [x] Actions
- [x] Queue / overflow control
- [x] Stacked mode
- [x] Custom design registration
- [x] Angular adapter ([`ngx-toastcraft`](https://www.npmjs.com/package/ngx-toastcraft))
- [ ] React and Vue adapters
- [ ] More examples and integrations

## Contributing

Contributions are welcome, from typo fixes to new designs and framework adapters. Start with [CONTRIBUTING.md](https://github.com/AnantDuhan/toastcraft/blob/main/CONTRIBUTING.md), or pick an issue labelled [`good first issue`](https://github.com/AnantDuhan/toastcraft/labels/good%20first%20issue).

- Have a question? [Ask in Discussions](https://github.com/AnantDuhan/toastcraft/discussions/categories/q-a).
- Found a bug? [Open a bug report](https://github.com/AnantDuhan/toastcraft/issues/new/choose).
- Have an idea? [Suggest a feature](https://github.com/AnantDuhan/toastcraft/issues/new/choose).
- Found a security problem? Follow [SECURITY.md](https://github.com/AnantDuhan/toastcraft/blob/main/SECURITY.md) and report it privately.

Everyone taking part is expected to follow the [Code of Conduct](https://github.com/AnantDuhan/toastcraft/blob/main/CODE_OF_CONDUCT.md).

## License

MIT
