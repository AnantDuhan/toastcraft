import type { Design } from '../types';

/** Hand-drawn paper note. */
export const paper: Design = {
  name: 'paper',
  css: `
.tc-toast[data-design="paper"]{--tc-bg:#fff59d;--tc-fg:#3b3100;--tc-muted:#5a4c08;font-family:"Segoe Print","Bradley Hand","Chalkboard SE","Comic Sans MS","Marker Felt",cursive;font-size:14.5px;border-radius:2px 2px 2px 22px / 2px 2px 2px 14px;overflow:visible;rotate:-1.2deg;box-shadow:0 1px 1px rgba(0,0,0,.08),0 12px 18px -8px rgba(60,45,0,.35)}
.tc-item:nth-child(even) .tc-toast[data-design="paper"]{rotate:1deg}
.tc-toast[data-design="paper"][data-type="success"]{--tc-bg:#c9f2c7;--tc-fg:#0f3d12;--tc-muted:#24532a}
.tc-toast[data-design="paper"][data-type="error"]{--tc-bg:#ffcfd2;--tc-fg:#4d0a10;--tc-muted:#6b1f26}
.tc-toast[data-design="paper"][data-type="info"]{--tc-bg:#c4e1ff;--tc-fg:#0b2f57;--tc-muted:#24476e}
.tc-toast[data-design="paper"][data-type="loading"],.tc-toast[data-design="paper"][data-type="default"]{--tc-bg:#f5f0e6;--tc-fg:#2f2a20;--tc-muted:#55503f}
.tc-toast[data-design="paper"]::before{content:"";position:absolute;top:-9px;left:50%;width:76px;height:20px;translate:-50% 0;rotate:-3deg;background:rgba(255,255,255,.5);box-shadow:0 1px 2px rgba(0,0,0,.08)}
.tc-toast[data-design="paper"] .tc-icon{color:var(--tc-fg)}
.tc-toast[data-design="paper"] .tc-action{background:var(--tc-fg);color:var(--tc-bg);border-radius:3px 9px 4px 10px}
.tc-toast[data-design="paper"] .tc-action[data-variant="secondary"]{background:transparent;color:var(--tc-fg);border:1.5px dashed var(--tc-fg)}
.tc-toast[data-design="paper"] .tc-progress{left:14px;right:14px;bottom:5px;height:2px}
.tc-toast[data-design="paper"] .tc-progress-bar{background:var(--tc-fg);opacity:.35}`,
};
