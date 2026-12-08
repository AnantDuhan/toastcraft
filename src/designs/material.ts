import type { Design } from '../types';

/** A Material Design snackbar. */
export const material: Design = {
  name: 'material',
  css: `
.tc-toast[data-design="material"]{--tc-bg:#313033;--tc-fg:#f4eff4;--tc-muted:rgba(244,239,244,.72);border-radius:4px;align-items:center;padding:12px 14px 12px 16px;font-family:Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:.01em;box-shadow:0 3px 5px -1px rgba(0,0,0,.2),0 6px 10px rgba(0,0,0,.14),0 1px 18px rgba(0,0,0,.12)}
.tc-region[data-theme="dark"] .tc-toast[data-design="material"]{--tc-bg:#e6e1e5;--tc-fg:#1c1b1f;--tc-muted:rgba(28,27,31,.7)}
.tc-toast[data-design="material"] .tc-title{font-weight:500}
.tc-toast[data-design="material"] .tc-icon{color:color-mix(in srgb,var(--tc-accent) 55%,#fff)}
.tc-region[data-theme="dark"] .tc-toast[data-design="material"] .tc-icon{color:color-mix(in srgb,var(--tc-accent) 60%,#000)}
.tc-toast[data-design="material"] .tc-action{background:transparent;color:color-mix(in srgb,var(--tc-accent) 50%,#fff);padding:6px 8px;border-radius:4px;letter-spacing:.06em;font-weight:500}
.tc-region[data-theme="dark"] .tc-toast[data-design="material"] .tc-action{color:color-mix(in srgb,var(--tc-accent) 45%,#000)}
.tc-toast[data-design="material"] .tc-action:hover{background:color-mix(in srgb,currentColor 10%,transparent);filter:none}
.tc-toast[data-design="material"] .tc-close{margin:0 -4px 0 0}`,
};
