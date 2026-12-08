import type { Design } from '../types';

/** A terminal window with a blinking cursor. */
export const terminal: Design = {
  name: 'terminal',
  css: `
.tc-toast[data-design="terminal"]{--tc-bg:#0d0d0d;--tc-fg:#d6d6d6;--tc-muted:#8b8b8b;font-family:ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;font-size:12.5px;line-height:1.55;border:1px solid #2b2b2b;border-radius:7px;padding:34px 14px 14px;box-shadow:0 16px 36px -10px rgba(0,0,0,.6)}
.tc-toast[data-design="terminal"]{--tc-ta:var(--tc-accent)}
/* The terminal is dark in both themes, so lighten the light theme's darker type colors */
.tc-region[data-theme="light"] .tc-toast[data-design="terminal"]{--tc-ta:color-mix(in srgb,var(--tc-accent) 60%,#fff)}
.tc-toast[data-design="terminal"]::before{content:"";position:absolute;inset:0 0 auto 0;height:24px;background:#1d1d1d;border-bottom:1px solid #2b2b2b}
.tc-toast[data-design="terminal"]::after{content:"";position:absolute;top:8px;left:11px;width:9px;height:9px;border-radius:50%;background:#ff5f57;box-shadow:14px 0 #febc2e,28px 0 #28c840}
.tc-toast[data-design="terminal"] .tc-icon{display:none}
.tc-toast[data-design="terminal"] .tc-title::before{content:"[" var(--tc-label,"log") "] ";content:"[" var(--tc-label,"log") "] "/"";color:var(--tc-ta)}
.tc-toast[data-design="terminal"] .tc-title{font-weight:600;color:#f0f0f0}
.tc-toast[data-design="terminal"] .tc-desc{color:var(--tc-muted)}
.tc-toast[data-design="terminal"] .tc-desc::before{content:"> ";content:"> "/"";color:var(--tc-ta)}
.tc-toast[data-design="terminal"] .tc-title::after{content:"\\2588";content:"\\2588"/"";margin-left:4px;font-size:.85em;color:var(--tc-ta);animation:tc-blink 1.1s steps(1) infinite}
.tc-toast[data-design="terminal"] .tc-action{background:transparent;color:var(--tc-ta);border:1px dashed var(--tc-ta);border-radius:3px;font-weight:500}
.tc-toast[data-design="terminal"] .tc-action::before{content:"$ ";content:"$ "/""}
.tc-toast[data-design="terminal"] .tc-close{position:absolute;top:1px;right:6px;margin:0;width:22px;height:22px}
.tc-toast[data-design="terminal"] .tc-progress{height:2px}
@media (prefers-reduced-motion:reduce){.tc-toast[data-design="terminal"] .tc-title::after{animation:none}}`,
};
