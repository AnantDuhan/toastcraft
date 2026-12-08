import type { Design } from '../types';

/** Soft tinted cards in the color of each toast type. */
export const pastel: Design = {
  name: 'pastel',
  css: `
.tc-toast[data-design="pastel"]{--tc-bg:color-mix(in srgb,var(--tc-accent) 11%,#fff);--tc-fg:color-mix(in srgb,var(--tc-accent) 62%,#000);--tc-muted:color-mix(in srgb,var(--tc-accent) 48%,#2b2b2b);border:1px solid color-mix(in srgb,var(--tc-accent) 26%,transparent);border-radius:14px}
.tc-region[data-theme="dark"] .tc-toast[data-design="pastel"]{--tc-bg:color-mix(in srgb,var(--tc-accent) 16%,#121214);--tc-fg:color-mix(in srgb,var(--tc-accent) 30%,#fff);--tc-muted:color-mix(in srgb,var(--tc-accent) 22%,#c9c9cf)}
.tc-toast[data-design="pastel"] .tc-action[data-variant="secondary"]{border-color:color-mix(in srgb,var(--tc-accent) 40%,transparent)}`,
};
