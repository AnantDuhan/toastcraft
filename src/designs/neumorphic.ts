import type { Design } from '../types';

/** Soft extruded shapes with inner and outer shadows. */
export const neumorphic: Design = {
  name: 'neumorphic',
  css: `
.tc-toast[data-design="neumorphic"]{--tc-bg:#e6e9ef;--tc-fg:#2d3748;--tc-muted:#5a6578;--tc-sd:#c3c7cf;--tc-sl:#fff;border-radius:20px;padding:16px 18px;box-shadow:9px 9px 18px var(--tc-sd),-9px -9px 18px var(--tc-sl);margin:4px 10px 10px}
.tc-region[data-theme="dark"] .tc-toast[data-design="neumorphic"]{--tc-bg:#2a2d33;--tc-fg:#e2e8f0;--tc-muted:#a0aec0;--tc-sd:#1c1e22;--tc-sl:#383c44}
.tc-toast[data-design="neumorphic"] .tc-icon{width:36px;height:36px;padding:9px;box-sizing:border-box;margin:-4px 0;border-radius:50%;box-shadow:inset 3px 3px 6px var(--tc-sd),inset -3px -3px 6px var(--tc-sl)}
.tc-toast[data-design="neumorphic"] .tc-action{background:var(--tc-bg);color:var(--tc-accent);border-radius:12px;box-shadow:4px 4px 8px var(--tc-sd),-4px -4px 8px var(--tc-sl)}
.tc-region[data-theme="light"] .tc-toast[data-design="neumorphic"] .tc-action[data-variant="primary"]{color:color-mix(in srgb,var(--tc-accent) 70%,#000)}
.tc-toast[data-design="neumorphic"] .tc-action:active{box-shadow:inset 3px 3px 6px var(--tc-sd),inset -3px -3px 6px var(--tc-sl)}
.tc-toast[data-design="neumorphic"] .tc-action[data-variant="secondary"]{color:var(--tc-muted);border-color:transparent}
.tc-toast[data-design="neumorphic"] .tc-close{border-radius:50%}
.tc-toast[data-design="neumorphic"] .tc-progress{left:20px;right:20px;bottom:6px;height:4px;border-radius:4px;overflow:hidden;box-shadow:inset 1px 1px 2px var(--tc-sd),inset -1px -1px 2px var(--tc-sl)}`,
};
