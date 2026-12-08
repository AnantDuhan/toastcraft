import type { Design } from '../types';

/** White card with a colored outline. */
export const outline: Design = {
  name: 'outline',
  css: `
.tc-toast[data-design="outline"]{--tc-bg:#fff;--tc-fg:color-mix(in srgb,var(--tc-accent) 72%,#000);--tc-muted:color-mix(in srgb,var(--tc-accent) 45%,#444);border:1.5px solid var(--tc-accent);border-radius:10px}
.tc-region[data-theme="dark"] .tc-toast[data-design="outline"]{--tc-bg:#0f0f12;--tc-fg:color-mix(in srgb,var(--tc-accent) 55%,#fff);--tc-muted:color-mix(in srgb,var(--tc-accent) 30%,#bbb)}
.tc-toast[data-design="outline"] .tc-action{background:transparent;color:var(--tc-fg);border-color:var(--tc-accent)}
.tc-toast[data-design="outline"] .tc-action[data-variant="primary"]{background:var(--tc-action-bg,var(--tc-accent));color:var(--tc-bg)}`,
};
