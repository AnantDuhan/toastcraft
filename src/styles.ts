/* Base styles and the default `minimal` design. The other designs live in ./designs and are added when
   you pass them in `designs` or to registerDesign(). Styles are injected once, at runtime. */

import type { Design } from './types';

const T = (d: string) => `.tc-toast[data-design="${d}"]`;
const D = (d: string) => `.tc-region[data-theme="dark"] .tc-toast[data-design="${d}"]`;

const BASE = `
.tc-region{
  --tc-c-default:#4b5563;--tc-c-success:#16a34a;--tc-c-error:#dc2626;--tc-c-warning:#d97706;--tc-c-info:#2563eb;--tc-c-loading:#6b7280;
  position:fixed;z-index:var(--tc-z,9999);width:var(--tc-width,360px);max-width:calc(100vw - 2 * var(--tc-offset-x,16px));
  display:flex;flex-direction:column;margin:0;padding:0;list-style:none;pointer-events:none;box-sizing:border-box;
}
.tc-region[data-theme="dark"]{--tc-c-default:#a1a1aa;--tc-c-success:#22c55e;--tc-c-error:#f87171;--tc-c-warning:#fbbf24;--tc-c-info:#60a5fa;--tc-c-loading:#a1a1aa}
.tc-region[data-position^="top"]{top:var(--tc-offset-y,16px)}
.tc-region[data-position^="bottom"]{bottom:var(--tc-offset-y,16px);flex-direction:column-reverse}
.tc-region[data-position$="left"]{left:var(--tc-offset-x,16px);--tc-sx:-110%;--tc-sy:0}
.tc-region[data-position$="right"]{right:var(--tc-offset-x,16px);--tc-sx:110%;--tc-sy:0}
.tc-region[data-position$="center"]{left:50%;transform:translateX(-50%);--tc-sx:0}
.tc-region[data-position="top-center"]{--tc-sy:-110%}
.tc-region[data-position="bottom-center"]{--tc-sy:110%}
[dir="rtl"].tc-region[data-position$="left"]{--tc-sx:-110%}

.tc-item{display:grid;grid-template-rows:1fr;transition:grid-template-rows .32s ease}
.tc-item[data-state="enter"],.tc-item[data-state="leave"]{grid-template-rows:0fr}
.tc-clip{min-height:0}
.tc-region[data-position^="top"] .tc-spacer{padding-bottom:var(--tc-gap,10px)}
.tc-region[data-position^="bottom"] .tc-spacer{padding-top:var(--tc-gap,10px)}

/* Stacked mode: newest toast at the edge, older ones tucked behind it. Expands on hover / keyboard focus.
   JS sets --tc-i (0 = newest) and --tc-h (toast height in px) on every item. */
.tc-region[data-stacked="true"]{--tc-peek:12px}
.tc-region[data-stacked="true"] .tc-item{position:relative;z-index:calc(100 - var(--tc-i,0));transition:grid-template-rows .32s ease,margin .32s ease}
.tc-region[data-stacked="true"] .tc-clip{transition:transform .32s ease}
.tc-region[data-stacked="true"] .tc-spacer{transition:padding .32s ease}
.tc-region[data-stacked="true"][data-position^="top"] .tc-clip{transform-origin:center bottom}
.tc-region[data-stacked="true"][data-position^="bottom"] .tc-clip{transform-origin:center top}
.tc-region[data-stacked="true"]:not(:hover):not(:focus-within) .tc-spacer{padding:0}
.tc-region[data-stacked="true"]:not(:hover):not(:focus-within) .tc-item:not([data-stack-i="0"]) .tc-clip{transform:scale(calc(1 - var(--tc-i,0) * .05))}
.tc-region[data-stacked="true"][data-position^="top"]:not(:hover):not(:focus-within) .tc-item:not([data-stack-i="0"]){margin-top:calc(var(--tc-peek) - var(--tc-h,0px))}
.tc-region[data-stacked="true"][data-position^="bottom"]:not(:hover):not(:focus-within) .tc-item:not([data-stack-i="0"]){margin-bottom:calc(var(--tc-peek) - var(--tc-h,0px))}
.tc-region[data-stacked="true"]:not(:hover):not(:focus-within) .tc-item:not([data-stack-i="0"]) .tc-toast > *{opacity:0;transition:opacity .2s ease}
.tc-region[data-stacked="true"]:not(:hover):not(:focus-within) .tc-item[data-stack-hidden] .tc-toast{opacity:0;pointer-events:none}

.tc-toast{
  --tc-accent:var(--tc-c-default);--tc-bg:#fff;--tc-fg:#111827;--tc-muted:#4b5563;--tc-ease:cubic-bezier(.21,1.02,.73,1);
  position:relative;display:flex;align-items:flex-start;gap:12px;box-sizing:border-box;padding:14px 16px;
  font-family:var(--tc-font,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif);
  font-size:var(--tc-font-size,14px);line-height:1.45;color:var(--tc-fg);background:var(--tc-bg);
  pointer-events:auto;overflow:hidden;touch-action:pan-y;-webkit-tap-highlight-color:transparent;
  transition:transform .4s var(--tc-ease),opacity .3s ease;
}
.tc-toast[data-type="success"]{--tc-accent:var(--tc-c-success)}
.tc-toast[data-type="error"]{--tc-accent:var(--tc-c-error)}
.tc-toast[data-type="warning"]{--tc-accent:var(--tc-c-warning)}
.tc-toast[data-type="info"]{--tc-accent:var(--tc-c-info)}
.tc-toast[data-type="loading"]{--tc-accent:var(--tc-c-loading)}
.tc-toast[data-clickable]{cursor:pointer}
.tc-toast[data-swiping]{transition:none;user-select:none;cursor:grabbing}

.tc-icon{flex:none;width:20px;height:20px;display:grid;place-items:center;color:var(--tc-accent);margin-top:1px;font-size:18px;line-height:1}
.tc-icon svg{width:100%;height:100%;display:block}
.tc-body{flex:1;min-width:0}
.tc-title{font-weight:600;overflow-wrap:anywhere}
.tc-desc{margin-top:2px;color:var(--tc-muted);overflow-wrap:anywhere}
.tc-title:empty,.tc-desc:empty{display:none}
.tc-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.tc-action{appearance:none;font:inherit;font-size:.86em;font-weight:600;line-height:1.2;padding:6px 11px;border-radius:7px;border:1px solid transparent;cursor:pointer;background:var(--tc-action-bg,var(--tc-accent));color:#fff}
/* White text on the light green and amber is under 4.5:1, so darken the button behind it */
.tc-region[data-theme="light"] .tc-toast:is([data-type="success"],[data-type="warning"]){--tc-action-bg:color-mix(in srgb,var(--tc-accent) 78%,#000)}
.tc-action[data-variant="secondary"]{background:transparent;color:inherit;border-color:color-mix(in srgb,currentColor 35%,transparent)}
.tc-action:hover{filter:brightness(1.08)}
.tc-region[data-theme="dark"] :where(.tc-action[data-variant="primary"]){color:#0b0b0e}
.tc-close{flex:none;appearance:none;display:grid;place-items:center;width:24px;height:24px;margin:-3px -6px 0 0;padding:0;border:0;border-radius:6px;background:transparent;color:inherit;opacity:.55;cursor:pointer}
.tc-close svg{width:15px;height:15px}
.tc-close:hover{opacity:1;background:color-mix(in srgb,currentColor 12%,transparent)}
[dir="rtl"] .tc-close{margin:-3px 0 0 -6px}
.tc-toast :focus-visible{outline:2px solid var(--tc-accent);outline-offset:2px}
.tc-toast:focus-visible{outline:2px solid var(--tc-accent);outline-offset:2px}

.tc-progress{position:absolute;left:0;right:0;bottom:0;height:3px;pointer-events:none}
.tc-progress-bar{height:100%;background:var(--tc-accent);transform-origin:left center;animation:tc-progress linear forwards;animation-duration:var(--tc-duration,4000ms)}
[dir="rtl"] .tc-progress-bar{transform-origin:right center}
.tc-toast[data-paused] .tc-progress-bar{animation-play-state:paused}
@keyframes tc-progress{from{transform:scaleX(1)}to{transform:scaleX(0)}}
.tc-spin{animation:tc-spin .9s linear infinite}
@keyframes tc-spin{to{transform:rotate(360deg)}}
@keyframes tc-blink{50%{opacity:0}}

/* Animations: hidden pose while entering / leaving */
.tc-item:not([data-state="visible"]) .tc-toast{opacity:0}
.tc-item:not([data-state="visible"]) .tc-toast[data-anim="slide"]{transform:translate(var(--tc-sx,0),var(--tc-sy,0))}
.tc-toast[data-anim="bounce"]{--tc-ease:cubic-bezier(.34,1.56,.64,1);transition-duration:.55s,.3s}
.tc-item:not([data-state="visible"]) .tc-toast[data-anim="bounce"]{transform:translate(var(--tc-sx,0),var(--tc-sy,0)) scale(.9)}
.tc-item:not([data-state="visible"]) .tc-toast[data-anim="pop"]{transform:scale(.82)}
.tc-toast[data-anim="pop"]{--tc-ease:cubic-bezier(.34,1.4,.64,1)}
.tc-region[data-position^="top"] .tc-toast[data-anim="flip"]{transform-origin:top center}
.tc-region[data-position^="bottom"] .tc-toast[data-anim="flip"]{transform-origin:bottom center}
.tc-item:not([data-state="visible"]) .tc-toast[data-anim="flip"]{transform:perspective(700px) rotateX(-75deg)}
.tc-region[data-position^="bottom"] .tc-item:not([data-state="visible"]) .tc-toast[data-anim="flip"]{transform:perspective(700px) rotateX(75deg)}
.tc-toast[data-anim="none"],.tc-item:has(.tc-toast[data-anim="none"]){transition:none}

@media (prefers-reduced-motion:reduce){
  .tc-toast,.tc-item{transition-duration:.01ms!important}
  .tc-item:not([data-state="visible"]) .tc-toast{transform:none!important}
  .tc-spin{animation:none}
}
`;

const DESIGNS: Record<string, string> = {
  minimal: `
${T('minimal')}{--tc-bg:#fff;--tc-fg:#111827;--tc-muted:#6b7280;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 6px 16px -4px rgba(17,24,39,.08),0 1px 2px rgba(17,24,39,.05)}
${D('minimal')}{--tc-bg:#18181b;--tc-fg:#f4f4f5;--tc-muted:#a1a1aa;border-color:#2e2e33;box-shadow:0 10px 28px -6px rgba(0,0,0,.55)}`,
  none: ``,
};

/** Names of every built-in design. `minimal` is always loaded; import the others from 'toastcraft/designs'. */
export const builtInDesigns = [
  'minimal', 'pastel', 'glass', 'neon', 'brutalist', 'material', 'island', 'terminal',
  'classic', 'gradient', 'outline', 'paper', 'neumorphic', 'stripe', 'editorial',
] as const;

const STYLE_ID = 'toastcraft-styles';
/** Designs added at runtime: built-in ones imported from 'toastcraft/designs', and your own. */
const loaded = new Map<string, string>();

export function getCss(): string {
  return BASE + Object.values(DESIGNS).join('\n') + [...loaded.values()].join('\n');
}

export function injectStyles(nonce?: string): void {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    if (nonce) el.nonce = nonce;
    // Prepend so user stylesheets win on equal specificity.
    document.head.prepend(el);
  }
  el.textContent = getCss();
}

/**
 * Add a design, so toasts can use it by name.
 *
 * A built-in design, imported from 'toastcraft/designs':
 *
 *   import { glass } from 'toastcraft/designs';
 *   registerDesign(glass);
 *
 * Or your own. Use `&` for the toast root, and `.tc-dark &` for dark-theme overrides:
 *
 *   registerDesign('sunset', `
 *     & { --tc-bg: #ffedd5; --tc-fg: #7c2d12; border-radius: 20px; }
 *     & .tc-title { font-weight: 800; }
 *     .tc-dark & { --tc-bg: #431407; --tc-fg: #fed7aa; }
 *   `)
 */
export function registerDesign(design: Design): void;
export function registerDesign(name: string, css: string): void;
export function registerDesign(nameOrDesign: string | Design, css?: string): void {
  let name: string;
  let scoped: string;
  if (typeof nameOrDesign === 'string') {
    name = nameOrDesign;
    if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw new Error('Invalid design name');
    scoped = (css ?? '').replace(/\.tc-dark\s*&/g, D(name)).replace(/&/g, T(name));
  } else {
    // Built-in designs come already scoped to their name
    name = nameOrDesign.name;
    scoped = nameOrDesign.css;
    if (loaded.get(name) === scoped) return;
  }
  loaded.set(name, scoped);
  if (typeof document !== 'undefined' && document.getElementById(STYLE_ID)) injectStyles();
}

/** True if toasts can use this design: `minimal`, `none`, or one added with `designs` or registerDesign(). */
export function isDesignLoaded(name: string): boolean {
  return name in DESIGNS || loaded.has(name);
}

/** Designs ready to use right now. */
export function listDesigns(): string[] {
  return ['minimal', ...loaded.keys()];
}
