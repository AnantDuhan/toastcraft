import type { Design } from '../types';

/** A bold gradient in the color of each toast type. */
export const gradient: Design = {
  name: 'gradient',
  css: `
.tc-toast[data-design="gradient"]{--tc-fg:#fff;--tc-muted:rgba(255,255,255,.93);--tc-bg:linear-gradient(135deg,color-mix(in oklch,var(--tc-accent) 78%,#000) 0%,color-mix(in oklch,var(--tc-accent) 45%,#86198f) 100%);border-radius:16px;box-shadow:0 14px 30px -10px color-mix(in srgb,var(--tc-accent) 70%,transparent)}
/* Dark-theme type colors are lighter, so darken the background more to keep white text readable */
.tc-region[data-theme="dark"] .tc-toast[data-design="gradient"]{--tc-bg:linear-gradient(135deg,color-mix(in oklch,var(--tc-accent) 58%,#000) 0%,color-mix(in oklch,var(--tc-accent) 35%,#86198f) 100%)}
.tc-toast[data-design="gradient"] .tc-icon{color:#fff}
.tc-toast[data-design="gradient"] .tc-action{background:#fff;color:color-mix(in srgb,var(--tc-accent) 80%,#000)}
.tc-region[data-theme="dark"] .tc-toast[data-design="gradient"] .tc-action[data-variant="primary"]{color:color-mix(in srgb,var(--tc-accent) 55%,#000)}
.tc-toast[data-design="gradient"] .tc-action[data-variant="secondary"]{background:rgba(0,0,0,.16);color:#fff;border-color:rgba(255,255,255,.45)}
.tc-toast[data-design="gradient"] .tc-progress-bar{background:rgba(255,255,255,.75)}`,
};
