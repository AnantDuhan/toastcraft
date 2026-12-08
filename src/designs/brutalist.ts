import type { Design } from '../types';

/** Thick black borders, hard shadows and monospace type. */
export const brutalist: Design = {
  name: 'brutalist',
  css: `
.tc-toast[data-design="brutalist"]{--tc-bg:#fffdf2;--tc-fg:#000;--tc-muted:#1f1f1f;--tc-ink:#000;border:2.5px solid var(--tc-ink);border-radius:0;box-shadow:6px 6px 0 var(--tc-ink);font-family:ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;font-size:13px;margin:0 6px 6px 0}
.tc-region[data-theme="dark"] .tc-toast[data-design="brutalist"]{--tc-bg:#141414;--tc-fg:#fff;--tc-muted:#d8d8d8;--tc-ink:#f2f2f2}
.tc-toast[data-design="brutalist"] .tc-title{font-family:"Arial Black","Helvetica Neue",Arial,sans-serif;font-weight:900;font-size:15px;letter-spacing:-.01em}
.tc-toast[data-design="brutalist"] .tc-icon{width:30px;height:30px;padding:5px;box-sizing:border-box;margin:-2px 0;background:var(--tc-accent);color:#000;border:2px solid var(--tc-ink)}
.tc-toast[data-design="brutalist"] .tc-action{border-radius:0;border:2px solid var(--tc-ink);background:var(--tc-accent);color:#000;box-shadow:3px 3px 0 var(--tc-ink);font-family:inherit}
.tc-toast[data-design="brutalist"] .tc-action[data-variant="secondary"]{background:var(--tc-bg);color:var(--tc-fg)}
.tc-region[data-theme="light"] .tc-toast[data-design="brutalist"]:is([data-type="default"],[data-type="error"],[data-type="info"],[data-type="loading"]) :is(.tc-icon,.tc-action[data-variant="primary"]){color:#fff}
.tc-toast[data-design="brutalist"] .tc-action:active{transform:translate(3px,3px);box-shadow:none}
.tc-toast[data-design="brutalist"] .tc-close{opacity:1;border:2px solid var(--tc-ink);border-radius:0;margin:-4px -6px 0 0}
.tc-toast[data-design="brutalist"] .tc-progress{height:5px;border-top:2px solid var(--tc-ink)}`,
};
