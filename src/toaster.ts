import { closeIcon, icons } from './icons';
import { builtInDesigns, injectStyles, isDesignLoaded, registerDesign } from './styles';
import type {
  Content,
  DismissReason,
  Position,
  PromiseMessages,
  ToastContext,
  ToasterConfig,
  ToastEvent,
  ToastId,
  ToastOptions,
  ToastType,
} from './types';

type State = 'queued' | 'enter' | 'visible' | 'leave';

interface ToastRecord {
  id: ToastId;
  raw: ToastOptions;
  opts: ToastOptions & { type: ToastType; position: Position };
  item: HTMLDivElement;
  toast: HTMLDivElement;
  state: State;
  remaining: number;
  startedAt: number;
  timer?: ReturnType<typeof setTimeout>;
  pauses: Set<string>;
  /** Pending announcement. A newer one for the same toast replaces it, so quick updates are read once. */
  announceTimer?: ReturnType<typeof setTimeout>;
  /** Order in which toasts appeared, across every toaster, so the hotkey finds the newest one. */
  seq?: number;
  cleanup?: () => void;
  /** The render function currently mounted in renderBody, so updates can keep it in place. */
  renderFn?: ToastOptions['render'];
  renderBody?: HTMLElement;
  actionsEl?: HTMLElement;
  ctx: ToastContext;
  suppressClick?: boolean;
}

type ResolvedConfig = ToasterConfig &
  Required<Pick<ToasterConfig,
    | 'position' | 'design' | 'theme' | 'animation' | 'duration' | 'dismissible' | 'closeOnClick' | 'pauseOnHover'
    | 'pauseOnFocusLoss' | 'progress' | 'swipeToDismiss' | 'swipeThreshold' | 'maxVisible' | 'overflow'
    | 'newestOnTop' | 'stacked' | 'offset' | 'gap' | 'width' | 'zIndex' | 'injectStyles' | 'ariaLabel' | 'closeOnEscape' | 'hotkey'>> & {
    labels: Record<ToastType, string>;
    typeDefaults: NonNullable<ToasterConfig['typeDefaults']>;
  };

const DEFAULTS: ResolvedConfig = {
  position: 'top-right',
  design: 'minimal',
  theme: 'auto',
  animation: 'slide',
  duration: 4000,
  dismissible: true,
  closeOnClick: false,
  pauseOnHover: true,
  pauseOnFocusLoss: true,
  progress: false,
  swipeToDismiss: true,
  swipeThreshold: 80,
  maxVisible: 5,
  overflow: 'dismiss-oldest',
  newestOnTop: true,
  stacked: false,
  offset: 16,
  gap: 10,
  width: 360,
  zIndex: 9999,
  injectStyles: true,
  ariaLabel: 'Notifications',
  closeOnEscape: true,
  hotkey: 'Alt+T',
  labels: { default: 'Notice', success: 'Success', error: 'Error', warning: 'Warning', info: 'Info', loading: 'Loading' },
  typeDefaults: { error: { duration: 6000 }, loading: { duration: Infinity } },
};

const TOAST_KEYS_FROM_CONFIG = [
  'position', 'design', 'animation', 'duration', 'dismissible', 'closeOnClick', 'pauseOnHover',
  'pauseOnFocusLoss', 'progress', 'swipeToDismiss', 'swipeThreshold',
] as const;

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';
const px = (v: number | string | undefined) => (typeof v === 'number' ? `${v}px` : v);
let counter = 0;
const genId = () => `tc-${Date.now().toString(36)}-${(counter++).toString(36)}`;

/** Shallow merge that ignores `undefined`, so `{ duration: undefined }` never wipes a default. */
function merge<T extends object>(...parts: (Partial<T> | undefined)[]): T {
  const out: Record<string, unknown> = {};
  for (const p of parts) {
    if (!p) continue;
    for (const [k, v] of Object.entries(p)) if (v !== undefined) out[k] = v;
  }
  return out as T;
}

function toOptions(input: Content | ToastOptions | undefined): ToastOptions {
  if (input == null) return {};
  if (typeof input === 'string' || (typeof Node !== 'undefined' && input instanceof Node)) return { title: input as Content };
  return input as ToastOptions;
}

const warned = new Set<string>();
/** A toast asked for a design that hasn't been loaded: it still shows, with the base look, and says how to fix it once. */
function warnIfNotLoaded(design: string) {
  if (isDesignLoaded(design) || warned.has(design)) return;
  warned.add(design);
  const hint = (builtInDesigns as readonly string[]).includes(design)
    ? `Load it: import { ${design} } from 'toastcraft/designs', then pass designs: [${design}] to createToaster() or provideToastcraft(), or call registerDesign(${design}).`
    : `Register it with registerDesign('${design}', css) first.`;
  console.warn(`[toastcraft] The "${design}" design isn't loaded, so this toast uses the plain base style. ${hint}`);
}

/** True if a keydown matches a shortcut like 'Alt+T' or 'Ctrl+Shift+N'. */
function matchesHotkey(e: KeyboardEvent, hotkey: string): boolean {
  const parts = hotkey.toLowerCase().split('+').map((p) => p.trim());
  const key = parts.pop();
  if (!key) return false;
  const want = (m: string) => parts.includes(m);
  if (e.altKey !== want('alt') || e.shiftKey !== want('shift')) return false;
  if (e.ctrlKey !== (want('ctrl') || want('control')) || e.metaKey !== (want('meta') || want('cmd'))) return false;
  // e.code survives keyboard layouts and Option on macOS, where e.key for Alt+T is '†'
  if (key.length === 1 && /[a-z]/.test(key)) return e.code === `Key${key.toUpperCase()}` || e.key.toLowerCase() === key;
  if (key.length === 1 && /[0-9]/.test(key)) return e.code === `Digit${key}` || e.key === key;
  return e.key.toLowerCase() === key;
}

export class Toaster {
  /** Toasters on the page. One shared keydown listener serves all of them, so the hotkey goes to the newest toast anywhere. */
  private static live = new Set<Toaster>();
  private static seq = 0;
  private config: ResolvedConfig;
  private regions = new Map<Position, HTMLElement>();
  private records = new Map<ToastId, ToastRecord>();
  private queue: ToastRecord[] = [];
  private listeners = new Set<(e: ToastEvent) => void>();
  private globalBound = false;
  private darkQuery?: MediaQueryList;
  private motionQuery?: MediaQueryList;
  private focusLost = false;
  private stackHover = new Set<Position>();
  private heightObserver?: ResizeObserver;
  /** Hidden live regions that announce toasts. They exist before the first announcement, so screen readers pick it up. */
  private announcer?: { polite: HTMLElement; assertive: HTMLElement; root: HTMLElement };
  /** Where focus was before it moved into a toast, so it can go back there when the toast closes. */
  private returnFocus?: HTMLElement;

  constructor(config: ToasterConfig = {}) {
    config.designs?.forEach((d) => registerDesign(d));
    this.config = merge<ResolvedConfig>(DEFAULTS, config as Partial<ResolvedConfig>);
    this.config.labels = { ...DEFAULTS.labels, ...config.labels };
    this.config.typeDefaults = { ...DEFAULTS.typeDefaults, ...config.typeDefaults };
  }

  /* ───────────────────────── public API ───────────────────────── */

  configure(config: ToasterConfig): void {
    config.designs?.forEach((d) => registerDesign(d));
    const labels = { ...this.config.labels, ...config.labels };
    const typeDefaults = { ...this.config.typeDefaults, ...config.typeDefaults };
    this.config = merge<ResolvedConfig>(this.config, config as Partial<ResolvedConfig>);
    this.config.labels = labels;
    this.config.typeDefaults = typeDefaults;
    this.regions.forEach((r) => this.styleRegion(r));
    this.records.forEach((r) => this.render(r));
    this.regions.forEach((_, pos) => this.restack(pos));
  }

  getConfig(): Readonly<ToasterConfig> {
    return { ...this.config };
  }

  show(message: Content | ToastOptions, options?: ToastOptions): ToastId {
    const raw = merge<ToastOptions>(toOptions(message), options);
    if (!isBrowser()) return raw.id ?? genId();

    if (raw.id && this.records.has(raw.id)) {
      const existing = this.records.get(raw.id)!;
      if (existing.state !== 'leave') {
        this.update(raw.id, raw);
        return raw.id;
      }
    }

    this.ensureGlobal();
    const id = raw.id ?? genId();
    const rec = this.createRecord(id, raw);
    this.records.set(id, rec);

    const active = this.activeIn(rec.opts.position);
    const max = this.config.maxVisible;
    if (max > 0 && active.length >= max) {
      if (this.config.overflow === 'queue') {
        this.queue.push(rec);
        return id;
      }
      // Drop the oldest ones so the new toast fits.
      active.slice(0, active.length - max + 1).forEach((r) => this.dismissRecord(r, 'overflow'));
    }
    this.mount(rec);
    return id;
  }

  update(id: ToastId, options: ToastOptions, replace = false): void {
    const rec = this.records.get(id);
    if (!rec || rec.state === 'leave') return;
    const typeChanged = options.type !== undefined && options.type !== rec.opts.type;
    rec.raw = replace ? { ...options, id } : merge(rec.raw, options);
    const position = rec.opts.position; // toasts never jump between regions
    rec.opts = { ...this.resolve(rec.raw), position };
    if (rec.state === 'queued') return;
    this.render(rec);
    if (typeChanged || options.duration !== undefined || replace) this.startTimer(rec);
    if (typeChanged || replace || 'title' in options || 'description' in options) this.announce(rec);
    this.emit({ type: 'update', id, options: rec.opts });
  }

  /** Replace a toast's options entirely instead of merging them. Drops any custom `render` content. */
  replace(id: ToastId, options: ToastOptions): void {
    this.update(id, options, true);
  }

  dismiss(id?: ToastId): void {
    if (id === undefined) {
      this.queue.forEach((r) => this.records.delete(r.id));
      this.queue = [];
      this.records.forEach((r) => this.dismissRecord(r, 'programmatic'));
      return;
    }
    const rec = this.records.get(id);
    if (rec) this.dismissRecord(rec, 'programmatic');
  }

  isActive(id: ToastId): boolean {
    const r = this.records.get(id);
    return !!r && r.state !== 'leave';
  }

  promise<T>(promise: Promise<T> | (() => Promise<T>), messages: PromiseMessages<T>, options: ToastOptions = {}): Promise<T> {
    const p = typeof promise === 'function' ? promise() : promise;
    const id = this.show(merge<ToastOptions>(options, toOptions(messages.loading as Content | ToastOptions), { type: 'loading' }));
    const finish = (type: ToastType, msg: unknown) =>
      this.update(id, merge<ToastOptions>(options, toOptions(msg as Content | ToastOptions), { type }), true);
    p.then(
      (data) => finish('success', typeof messages.success === 'function' ? messages.success(data) : messages.success),
      (err) => finish('error', typeof messages.error === 'function' ? messages.error(err) : messages.error),
    );
    return p;
  }

  /** Listen to show / update / dismiss events (handy for framework adapters and analytics). */
  subscribe(listener: (e: ToastEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Remove every toast and DOM node created by this toaster. */
  destroy(): void {
    this.records.forEach((r) => {
      clearTimeout(r.timer);
      r.cleanup?.();
    });
    this.records.clear();
    this.queue = [];
    this.heightObserver?.disconnect();
    this.heightObserver = undefined;
    this.stackHover.clear();
    this.regions.forEach((r) => r.remove());
    this.regions.clear();
    this.announcer?.root.remove();
    this.announcer = undefined;
    this.returnFocus = undefined;
    if (this.globalBound) {
      Toaster.live.delete(this);
      if (!Toaster.live.size) document.removeEventListener('keydown', Toaster.onHotkey);
      document.removeEventListener('visibilitychange', this.onVisibility);
      window.removeEventListener('blur', this.onBlur);
      window.removeEventListener('focus', this.onFocus);
      this.darkQuery?.removeEventListener?.('change', this.onScheme);
      this.globalBound = false;
    }
  }

  /* ───────────────────────── internals ───────────────────────── */

  private resolve(raw: ToastOptions): ToastRecord['opts'] {
    const c = this.config;
    const fromConfig: ToastOptions = {};
    for (const k of TOAST_KEYS_FROM_CONFIG) (fromConfig as Record<string, unknown>)[k] = c[k];
    const type = raw.type ?? c.toastDefaults?.type ?? 'default';
    return merge(fromConfig, c.toastDefaults, c.typeDefaults?.[type], raw, { type }) as ToastRecord['opts'];
  }

  private createRecord(id: ToastId, raw: ToastOptions): ToastRecord {
    const item = document.createElement('div');
    item.className = 'tc-item';
    item.innerHTML = '<div class="tc-clip"><div class="tc-spacer"></div></div>';
    const toast = document.createElement('div');
    item.firstElementChild!.firstElementChild!.appendChild(toast);

    const rec = { id, raw, item, toast, state: 'queued', remaining: 0, startedAt: 0, pauses: new Set() } as unknown as ToastRecord;
    rec.opts = this.resolve(raw);
    rec.ctx = {
      id,
      element: toast,
      dismiss: () => this.dismissRecord(rec, 'programmatic'),
      update: (o) => this.update(id, o),
      replace: (o) => this.update(id, o, true),
    };
    this.bindToast(rec);
    return rec;
  }

  private mount(rec: ToastRecord): void {
    if (this.config.injectStyles) injectStyles(this.config.nonce);
    const region = this.region(rec.opts.position);
    this.render(rec);
    rec.item.dataset.state = 'enter';
    // A stack only makes sense with the newest toast at the edge, so stacked mode always prepends.
    if (this.config.newestOnTop || this.config.stacked) region.prepend(rec.item);
    else region.append(rec.item);
    rec.state = 'enter';
    void rec.item.offsetHeight; // commit the hidden pose so the transition runs
    rec.state = 'visible';
    rec.item.dataset.state = 'visible';
    rec.seq = ++Toaster.seq;
    if (this.focusLost && rec.opts.pauseOnFocusLoss) this.pause(rec, 'focus-loss');
    if (this.config.stacked && rec.opts.pauseOnHover && this.stackHover.has(rec.opts.position)) this.pause(rec, 'stack-hover');
    this.observeHeight(rec);
    this.restack(rec.opts.position);
    this.startTimer(rec);
    this.announce(rec);
    rec.opts.onShow?.(rec.ctx);
    this.emit({ type: 'show', id: rec.id, options: rec.opts });
  }

  private render(rec: ToastRecord): void {
    const o = rec.opts;
    const t = rec.toast;
    const cn = o.classNames ?? {};
    // Custom content stays mounted when its render function hasn't changed, so updating the
    // title, type or any setting doesn't reset a component's state, focus or typed input.
    const keep = o.render && o.render === rec.renderFn && rec.renderBody ? rec.renderBody : undefined;
    // Rebuilding the toast would drop keyboard focus, so remember which button had it
    const focusedIndex = t.contains(document.activeElement) ? this.focusables(t).indexOf(document.activeElement as HTMLElement) : -2;
    if (!keep) {
      rec.cleanup?.();
      rec.cleanup = undefined;
      rec.renderFn = undefined;
      rec.renderBody = undefined;
    }

    t.className = ['tc-toast', o.className, cn.toast].filter(Boolean).join(' ');
    t.removeAttribute('style');
    t.dataset.design = o.design!;
    warnIfNotLoaded(o.design!);
    t.dataset.type = o.type;
    t.dataset.anim = o.animation!;
    // Announcements go through the hidden live regions (see announce), so the visible toast isn't a
    // live region itself. Otherwise some screen readers would read it twice.
    t.tabIndex = -1;
    t.toggleAttribute('data-clickable', !!(o.closeOnClick || o.onClick));
    t.style.setProperty('--tc-label', JSON.stringify(this.config.labels[o.type] ?? o.type));
    if (o.accent) t.style.setProperty('--tc-accent', o.accent);
    for (const [k, v] of Object.entries(o.style ?? {})) {
      if (k.startsWith('--')) t.style.setProperty(k, v);
      else (t.style as unknown as Record<string, string>)[k] = v;
    }
    if (keep) {
      for (const child of [...t.children]) if (child !== keep) child.remove();
      rec.actionsEl?.remove();
    } else t.textContent = '';
    rec.actionsEl = undefined;

    // Icon
    const iconSrc = o.icon === undefined ? icons[o.type] : o.icon;
    if (iconSrc !== false && iconSrc !== null && iconSrc !== '') {
      const icon = this.el('div', 'tc-icon', cn.icon);
      if (typeof iconSrc === 'string') {
        if (iconSrc.trim().startsWith('<')) icon.innerHTML = iconSrc;
        else icon.textContent = iconSrc; // emoji / text
      } else icon.appendChild(iconSrc);
      t.prepend(icon);
    }

    // Body
    let body: HTMLElement;
    if (keep) {
      body = keep;
      body.className = cn.body ? `tc-body ${cn.body}` : 'tc-body';
    } else {
      body = this.el('div', 'tc-body', cn.body);
      t.appendChild(body);
    }
    if (keep) {
      // Already mounted; nothing to do.
    } else if (o.render) {
      rec.renderFn = o.render;
      rec.renderBody = body;
      const c = o.render(body, rec.ctx);
      if (typeof c === 'function') rec.cleanup = c;
    } else {
      const title = this.el('div', 'tc-title', cn.title);
      const desc = this.el('div', 'tc-desc', cn.description);
      this.setContent(title, o.title, o.html);
      this.setContent(desc, o.description, o.html);
      body.append(title, desc);
    }

    // Actions
    if (o.actions?.length) {
      const wrap = this.el('div', 'tc-actions', cn.actions);
      for (const a of o.actions) {
        const btn = this.el('button', 'tc-action', cn.action) as HTMLButtonElement;
        btn.type = 'button';
        btn.textContent = a.label;
        btn.dataset.variant = a.variant ?? 'primary';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          a.onClick?.(rec.ctx, e);
          if (a.dismiss !== false) this.dismissRecord(rec, 'action');
        });
        wrap.appendChild(btn);
      }
      body.appendChild(wrap);
      rec.actionsEl = wrap;
    }

    // Close button
    if (o.dismissible) {
      const close = this.el('button', 'tc-close', cn.close) as HTMLButtonElement;
      close.type = 'button';
      close.setAttribute('aria-label', 'Dismiss notification');
      close.innerHTML = closeIcon;
      close.addEventListener('click', (e) => {
        e.stopPropagation();
        this.dismissRecord(rec, 'close-button');
      });
      t.appendChild(close);
    }

    // Progress bar (only when there is a countdown)
    if (o.progress && this.isTimed(o)) {
      const prog = this.el('div', 'tc-progress', cn.progress);
      prog.innerHTML = '<div class="tc-progress-bar"></div>';
      t.style.setProperty('--tc-duration', `${o.duration}ms`);
      t.appendChild(prog);
    }
    t.toggleAttribute('data-paused', rec.pauses.size > 0);
    if (rec.item.isConnected) this.measure(rec);
    if (focusedIndex > -2 && !t.contains(document.activeElement)) (this.focusables(t)[focusedIndex] ?? t).focus();
  }

  private setContent(el: HTMLElement, value: Content | undefined, html?: boolean) {
    if (value == null) return;
    if (typeof value === 'string') {
      if (html) el.innerHTML = value;
      else el.textContent = value;
    } else el.appendChild(value);
  }

  private el(tag: string, base: string, extra?: string): HTMLElement {
    const e = document.createElement(tag);
    e.className = extra ? `${base} ${extra}` : base;
    return e;
  }

  private isTimed(o: ToastOptions) {
    return typeof o.duration === 'number' && o.duration > 0 && Number.isFinite(o.duration);
  }

  /* ── timers ── */

  private startTimer(rec: ToastRecord) {
    clearTimeout(rec.timer);
    rec.timer = undefined;
    if (!this.isTimed(rec.opts)) return;
    rec.remaining = rec.opts.duration!;
    // Restart the progress animation.
    const bar = rec.toast.querySelector('.tc-progress-bar');
    if (bar) bar.replaceWith(bar.cloneNode());
    if (rec.pauses.size === 0) this.runTimer(rec);
  }

  private runTimer(rec: ToastRecord) {
    rec.startedAt = Date.now();
    rec.timer = setTimeout(() => this.dismissRecord(rec, 'timeout'), rec.remaining);
  }

  private pause(rec: ToastRecord, reason: string) {
    if (rec.pauses.size === 0 && rec.timer !== undefined) {
      clearTimeout(rec.timer);
      rec.timer = undefined;
      rec.remaining = Math.max(0, rec.remaining - (Date.now() - rec.startedAt));
    }
    rec.pauses.add(reason);
    rec.toast.toggleAttribute('data-paused', true);
  }

  private resume(rec: ToastRecord, reason: string) {
    if (!rec.pauses.delete(reason) || rec.pauses.size > 0) return;
    rec.toast.toggleAttribute('data-paused', false);
    if (rec.state === 'visible' && this.isTimed(rec.opts)) this.runTimer(rec);
  }

  /* ── dismissal ── */

  private dismissRecord(rec: ToastRecord, reason: DismissReason) {
    if (rec.state === 'leave') return;
    if (rec.state === 'queued') {
      this.queue = this.queue.filter((r) => r !== rec);
      this.records.delete(rec.id);
      return;
    }
    clearTimeout(rec.timer);
    const hadFocus = rec.toast.contains(document.activeElement);
    rec.state = 'leave';
    rec.item.dataset.state = 'leave';
    if (hadFocus) this.restoreFocus(rec);
    this.heightObserver?.unobserve(rec.toast);
    this.restack(rec.opts.position);
    if (reason !== 'swipe') {
      rec.toast.style.transform = '';
      rec.toast.style.opacity = '';
    }
    rec.cleanup?.();
    rec.cleanup = undefined;
    this.records.delete(rec.id);
    rec.opts.onDismiss?.(rec.ctx, reason);
    this.emit({ type: 'dismiss', id: rec.id, reason });

    const anim = rec.opts.animation;
    const reduced = this.motionQuery?.matches;
    const wait = anim === 'none' || reduced ? 0 : anim === 'bounce' ? 560 : 420;
    setTimeout(() => {
      rec.item.remove();
      this.pump(rec.opts.position);
    }, wait);
  }

  private pump(position: Position) {
    const max = this.config.maxVisible;
    while (this.queue.length) {
      const idx = this.queue.findIndex((r) => r.opts.position === position);
      if (idx < 0) return;
      if (max > 0 && this.activeIn(position).length >= max) return;
      const [next] = this.queue.splice(idx, 1);
      this.mount(next);
    }
  }

  private activeIn(position: Position): ToastRecord[] {
    // Oldest first
    return [...this.records.values()].filter(
      (r) => r.opts.position === position && (r.state === 'visible' || r.state === 'enter'),
    );
  }

  /* ── interaction ── */

  private bindToast(rec: ToastRecord) {
    const t = rec.toast;
    t.addEventListener('mouseenter', () => rec.opts.pauseOnHover && this.pause(rec, 'hover'));
    t.addEventListener('mouseleave', () => this.resume(rec, 'hover'));
    t.addEventListener('focusin', () => this.pause(rec, 'focus'));
    t.addEventListener('focusout', (e) => {
      if (!t.contains(e.relatedTarget as Node)) this.resume(rec, 'focus');
    });
    t.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.config.closeOnEscape) {
        e.stopPropagation();
        this.dismissRecord(rec, 'escape');
      }
    });
    t.addEventListener('click', (e) => {
      if (rec.suppressClick) return void (rec.suppressClick = false);
      if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
      rec.opts.onClick?.(rec.ctx, e);
      if (rec.opts.closeOnClick) this.dismissRecord(rec, 'click');
    });

    // Swipe / drag to dismiss
    let startX = 0;
    let startT = 0;
    let dx = 0;
    let dragging = false;
    let pointerId = -1;
    t.addEventListener('pointerdown', (e) => {
      if (!rec.opts.swipeToDismiss || e.button !== 0) return;
      if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
      pointerId = e.pointerId;
      startX = e.clientX;
      startT = Date.now();
      dx = 0;
      dragging = false;
    });
    t.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointerId) return;
      dx = e.clientX - startX;
      if (!dragging && Math.abs(dx) > 6) {
        dragging = true;
        t.setPointerCapture?.(e.pointerId);
        t.toggleAttribute('data-swiping', true);
        this.pause(rec, 'drag');
      }
      if (dragging) {
        t.style.transform = `translateX(${dx}px)`;
        t.style.opacity = String(Math.max(0, 1 - Math.abs(dx) / (t.offsetWidth || 300)));
      }
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      pointerId = -1;
      if (!dragging) return;
      dragging = false;
      rec.suppressClick = true;
      setTimeout(() => (rec.suppressClick = false), 0);
      t.toggleAttribute('data-swiping', false);
      const velocity = Math.abs(dx) / Math.max(1, Date.now() - startT);
      if (Math.abs(dx) >= (rec.opts.swipeThreshold ?? 80) || velocity > 0.6) {
        t.style.transform = `translateX(${dx > 0 ? 120 : -120}%)`;
        t.style.opacity = '0';
        this.dismissRecord(rec, 'swipe');
      } else {
        t.style.transform = '';
        t.style.opacity = '';
        this.resume(rec, 'drag');
      }
    };
    t.addEventListener('pointerup', end);
    t.addEventListener('pointercancel', end);
  }

  /* ── regions & global listeners ── */

  /** Recompute each toast's depth in its stack (0 = newest, at the screen edge). */
  private restack(position: Position) {
    const region = this.regions.get(position);
    if (!region) return;
    const items = [...region.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.dataset.state !== 'leave',
    );
    items.forEach((el, i) => {
      el.style.setProperty('--tc-i', String(i));
      el.dataset.stackI = String(i);
      el.toggleAttribute('data-stack-hidden', i >= 3);
    });
  }

  private measure(rec: ToastRecord) {
    rec.item.style.setProperty('--tc-h', `${rec.toast.offsetHeight}px`);
  }

  private observeHeight(rec: ToastRecord) {
    this.measure(rec);
    if (typeof ResizeObserver === 'undefined') return;
    if (!this.heightObserver) {
      this.heightObserver = new ResizeObserver((entries) => {
        for (const e of entries) {
          const item = (e.target as HTMLElement).closest('.tc-item') as HTMLElement | null;
          if (item) item.style.setProperty('--tc-h', `${(e.target as HTMLElement).offsetHeight}px`);
        }
      });
    }
    this.heightObserver.observe(rec.toast);
  }

  /** In stacked mode, hovering anywhere on the stack expands it and pauses every toast in it. */
  private setStackHover(position: Position, hovered: boolean) {
    if (hovered === this.stackHover.has(position)) return;
    if (hovered) this.stackHover.add(position);
    else this.stackHover.delete(position);
    if (!this.config.stacked) return;
    this.records.forEach((r) => {
      if (r.opts.position !== position || r.state !== 'visible' || !r.opts.pauseOnHover) return;
      if (hovered) this.pause(r, 'stack-hover');
      else this.resume(r, 'stack-hover');
    });
  }

  private region(position: Position): HTMLElement {
    let r = this.regions.get(position);
    if (r && r.isConnected) return r;
    r = document.createElement('section');
    r.className = 'tc-region';
    r.dataset.position = position;
    this.styleRegion(r);
    const region = r;
    r.addEventListener('focusin', (e) => {
      const from = e.relatedTarget as HTMLElement | null;
      if (from && !this.inRegion(from)) this.returnFocus = from;
    });
    r.addEventListener('mouseover', () => this.setStackHover(position, true));
    r.addEventListener('mouseout', (e) => {
      if (!region.contains(e.relatedTarget as Node | null)) this.setStackHover(position, false);
    });
    const c = this.config.container;
    const parent = (typeof c === 'string' ? document.querySelector(c) : c) ?? document.body;
    parent.appendChild(r);
    this.regions.set(position, r);
    return r;
  }

  private styleRegion(r: HTMLElement) {
    const c = this.config;
    const where = r.dataset.position?.replace('-', ' ');
    r.setAttribute('aria-label', c.hotkey ? `${c.ariaLabel} (${where}, ${c.hotkey})` : `${c.ariaLabel} (${where})`);
    if (c.dir) r.setAttribute('dir', c.dir);
    else r.removeAttribute('dir');
    r.dataset.theme = this.resolvedTheme();
    r.dataset.stacked = String(!!c.stacked);
    const off = typeof c.offset === 'object' && c.offset !== null ? c.offset : { x: c.offset, y: c.offset };
    const vars: Record<string, string | undefined> = {
      '--tc-z': String(c.zIndex),
      '--tc-width': px(c.width),
      '--tc-gap': px(c.gap),
      '--tc-offset-x': px(off.x ?? 16),
      '--tc-offset-y': px(off.y ?? 16),
      '--tc-font': c.font,
    };
    for (const [type, color] of Object.entries(c.colors ?? {})) vars[`--tc-c-${type}`] = color;
    for (const [k, v] of Object.entries(vars)) {
      if (v) r.style.setProperty(k, v);
      else r.style.removeProperty(k);
    }
  }

  private resolvedTheme(): 'light' | 'dark' {
    const t = this.config.theme;
    if (t === 'auto') return this.darkQuery?.matches ? 'dark' : 'light';
    return t ?? 'light';
  }

  private onScheme = () => this.regions.forEach((r) => (r.dataset.theme = this.resolvedTheme()));
  private setFocusLost(lost: boolean) {
    this.focusLost = lost;
    this.records.forEach((r) => {
      if (!r.opts.pauseOnFocusLoss || r.state === 'queued') return;
      if (lost) this.pause(r, 'focus-loss');
      else this.resume(r, 'focus-loss');
    });
  }
  private onVisibility = () => this.setFocusLost(document.hidden);
  private onBlur = () => this.setFocusLost(true);
  private onFocus = () => this.setFocusLost(false);

  private ensureGlobal() {
    this.ensureAnnouncer();
    if (this.globalBound) return;
    this.globalBound = true;
    if (window.matchMedia) {
      this.darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
      this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.darkQuery.addEventListener?.('change', this.onScheme);
    }
    if (!Toaster.live.size) document.addEventListener('keydown', Toaster.onHotkey);
    Toaster.live.add(this);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('focus', this.onFocus);
  }

  /* ── screen readers and keyboard ── */

  private ensureAnnouncer() {
    if (this.announcer?.root.isConnected) return;
    const root = document.createElement('div');
    root.className = 'tc-announcer';
    // Visually hidden but read by screen readers. Inline so it works with injectStyles: false too.
    root.style.cssText =
      'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0';
    const make = (live: 'polite' | 'assertive') => {
      const el = document.createElement('div');
      el.setAttribute('aria-live', live);
      el.setAttribute('aria-relevant', 'additions text');
      root.appendChild(el);
      return el;
    };
    const polite = make('polite');
    const assertive = make('assertive');
    document.body.appendChild(root);
    this.announcer = { root, polite, assertive };
  }

  /** What a screen reader should hear for a toast: its title and description, not its buttons. */
  private spokenText(rec: ToastRecord): string {
    const body = rec.toast.querySelector('.tc-body');
    if (!body) return '';
    const parts: string[] = [];
    body.childNodes.forEach((n) => {
      if (n instanceof HTMLElement && n.classList.contains('tc-actions')) return;
      const text = n.textContent?.replace(/\s+/g, ' ').trim();
      if (text) parts.push(text);
    });
    return parts.map((p, i) => (i < parts.length - 1 && !/[.!?…:]$/.test(p) ? `${p}.` : p)).join(' ');
  }

  private announce(rec: ToastRecord) {
    const live = rec.opts.ariaLive ?? (rec.opts.type === 'error' ? 'assertive' : 'polite');
    if (live === 'off') return;
    this.ensureAnnouncer();
    const target = this.announcer![live];
    clearTimeout(rec.announceTimer);
    // Wait a moment: a live region that just appeared, or content added in the same frame as
    // other changes, is often skipped. Read the text then, so component toasts have rendered.
    rec.announceTimer = setTimeout(() => {
      if (!target.isConnected || rec.state === 'leave') return;
      const text = this.spokenText(rec);
      if (!text) return;
      const line = document.createElement('div');
      line.textContent = text;
      target.appendChild(line);
      // Clear old lines later; removals aren't announced
      setTimeout(() => line.remove(), 7000);
    }, 100);
  }

  private focusables(root: HTMLElement): HTMLElement[] {
    return [...root.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
      (el) => !(el as HTMLButtonElement).disabled,
    );
  }

  private inRegion(el: Element): boolean {
    for (const r of this.regions.values()) if (r.contains(el)) return true;
    return false;
  }

  /** A toast that had focus is closing: put focus back where the user was, or on the next toast. */
  private restoreFocus(closing: ToastRecord) {
    const back = this.returnFocus;
    if (back?.isConnected && !closing.toast.contains(back) && !this.inRegion(back)) {
      back.focus();
      return;
    }
    const next = this.newest((r) => r !== closing);
    if (next) (this.focusables(next.toast)[0] ?? next.toast).focus();
  }

  private newest(filter: (r: ToastRecord) => boolean = () => true): ToastRecord | undefined {
    let last: ToastRecord | undefined;
    this.records.forEach((r) => {
      if ((r.state === 'visible' || r.state === 'enter') && filter(r) && (!last || (r.seq ?? 0) > (last.seq ?? 0))) last = r;
    });
    return last;
  }

  private static onHotkey = (e: KeyboardEvent) => {
    let best: { toaster: Toaster; rec: ToastRecord } | undefined;
    Toaster.live.forEach((toaster) => {
      const hotkey = toaster.config.hotkey;
      if (!hotkey || !matchesHotkey(e, hotkey)) return;
      const rec = toaster.newest();
      if (rec && (!best || (rec.seq ?? 0) > (best.rec.seq ?? 0))) best = { toaster, rec };
    });
    if (!best) return;
    e.preventDefault();
    const { toaster, rec } = best;
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body && !toaster.inRegion(active)) toaster.returnFocus = active;
    (toaster.focusables(rec.toast)[0] ?? rec.toast).focus();
  };

  private emit(e: ToastEvent) {
    this.listeners.forEach((l) => l(e));
  }
}
