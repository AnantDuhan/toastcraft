import type { Design } from '../types';

/** Newspaper-style type with small-caps labels. */
export const editorial: Design = {
  name: 'editorial',
  css: `
.tc-toast[data-design="editorial"]{--tc-bg:#fbfaf6;--tc-fg:#1b1a17;--tc-muted:#57544c;font-family:"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;font-size:15px;line-height:1.55;border-radius:0;border:1px solid #1b1a17;padding:16px 18px 18px;box-shadow:0 18px 36px -18px rgba(27,26,23,.4)}
.tc-region[data-theme="dark"] .tc-toast[data-design="editorial"]{--tc-bg:#191814;--tc-fg:#efebe1;--tc-muted:#b3ad9f;border-color:#efebe1}
.tc-toast[data-design="editorial"] .tc-icon{display:none}
.tc-toast[data-design="editorial"] .tc-body::before{content:var(--tc-label,"Notice");display:block;margin-bottom:3px;font-variant:small-caps;letter-spacing:.06em;font-size:.86em;color:var(--tc-accent)}
.tc-toast[data-design="editorial"] .tc-title{font-weight:600;font-size:1.08em;line-height:1.3}
.tc-toast[data-design="editorial"] .tc-desc{font-style:italic;margin-top:4px}
.tc-toast[data-design="editorial"] .tc-action{border-radius:0;background:var(--tc-fg);color:var(--tc-bg);font-weight:500;font-size:.85em}
.tc-toast[data-design="editorial"] .tc-action[data-variant="secondary"]{background:transparent;color:var(--tc-fg);border-color:var(--tc-fg)}
.tc-toast[data-design="editorial"] .tc-progress{height:2px}`,
};
