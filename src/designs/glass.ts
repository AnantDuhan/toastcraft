import type { Design } from '../types';

/** Frosted, see-through glass with a blurred background. */
export const glass: Design = {
  name: 'glass',
  css: `
.tc-toast[data-design="glass"]{--tc-bg:rgba(255,255,255,.58);--tc-fg:#0f172a;--tc-muted:#334155;-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);border:1px solid rgba(255,255,255,.65);border-radius:18px;box-shadow:0 10px 34px -6px rgba(15,23,42,.22),inset 0 1px 0 rgba(255,255,255,.75)}
.tc-region[data-theme="dark"] .tc-toast[data-design="glass"]{--tc-bg:rgba(30,30,36,.5);--tc-fg:#f8fafc;--tc-muted:#cbd5e1;border-color:rgba(255,255,255,.12);box-shadow:0 10px 34px -6px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.08)}
.tc-toast[data-design="glass"] .tc-progress{left:18px;right:18px;bottom:5px;height:3px;border-radius:3px;overflow:hidden;background:rgba(127,127,127,.15)}`,
};
