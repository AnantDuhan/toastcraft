import type { Design } from '../types';

/** Dark card with glowing neon edges. */
export const neon: Design = {
  name: 'neon',
  css: `
.tc-toast[data-design="neon"]{--tc-bg:#08080f;--tc-fg:#f2f2ff;--tc-muted:#a4a4c4;border:1px solid var(--tc-accent);border-radius:10px;box-shadow:0 0 0 1px color-mix(in srgb,var(--tc-accent) 35%,transparent),0 0 22px -2px color-mix(in srgb,var(--tc-accent) 60%,transparent),inset 0 0 18px -6px color-mix(in srgb,var(--tc-accent) 55%,transparent)}
.tc-toast[data-design="neon"][data-type="success"]{--tc-accent:#3dff8f}.tc-toast[data-design="neon"][data-type="error"]{--tc-accent:#ff3d71}.tc-toast[data-design="neon"][data-type="warning"]{--tc-accent:#ffd60a}.tc-toast[data-design="neon"][data-type="info"]{--tc-accent:#2ad4ff}.tc-toast[data-design="neon"][data-type="default"],.tc-toast[data-design="neon"][data-type="loading"]{--tc-accent:#c77dff}
.tc-toast[data-design="neon"] .tc-title{color:var(--tc-accent);text-shadow:0 0 10px color-mix(in srgb,var(--tc-accent) 70%,transparent)}
.tc-toast[data-design="neon"] .tc-icon{filter:drop-shadow(0 0 6px var(--tc-accent))}
.tc-toast[data-design="neon"] .tc-action{background:transparent;color:var(--tc-accent);border-color:var(--tc-accent);box-shadow:0 0 10px -2px var(--tc-accent)}
.tc-toast[data-design="neon"] .tc-progress-bar{box-shadow:0 0 10px var(--tc-accent)}`,
};
