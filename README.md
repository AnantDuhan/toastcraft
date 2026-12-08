<img src="https://raw.githubusercontent.com/AnantDuhan/toastcraft/main/docs/favicon.svg" alt="" width="72" height="72">

# toastcraft

### Toast notifications without locking you into one visual style.

**15 built-in designs. Zero runtime dependencies. Framework-agnostic. Fully typed.**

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
  design: 'brutalist',
});
```

No CSS import is required. Styles are injected on first use.

## 15 built-in designs

`minimal` · `pastel` · `glass` · `neon` · `brutalist` · `material` · `island` · `terminal` · `classic` · `gradient` · `outline` · `paper` · `neumorphic` · `stripe` · `editorial`

**One API. Completely different visual systems.**

## Why toastcraft?

- **15 built-in designs** instead of one fixed look
- **Framework agnostic** — Angular, React, Vue, vanilla JS and SSR
- **Zero runtime dependencies**
- **Deep configuration** — position, animation, duration, themes, queueing, stacking, actions and progress
- **Promise support** for loading → success/error flows
- **Accessible** — ARIA roles, keyboard dismissal and reduced-motion support
- **Custom designs** through `registerDesign()`
- **Fully typed** with TypeScript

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
  design: 'glass',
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
toast.configure({
  position: 'bottom-center',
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
providers: [provideToastcraft({ design: 'glass' })]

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
  Toastcraft.toast.success('Hello');
</script>
```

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

- `role="status"` for normal notifications and `role="alert"` for errors
- keyboard focus pauses timers
- `Escape` dismisses the focused toast
- `prefers-reduced-motion` is respected
- content is escaped by default
- timers pause when the tab/window loses focus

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
