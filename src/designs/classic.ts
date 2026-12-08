import type { Design } from '../types';

/** A Windows 95 dialog. */
export const classic: Design = {
  name: 'classic',
  css: `
.tc-toast[data-design="classic"]{--tc-bg:#c0c0c0;--tc-fg:#000;--tc-muted:#1a1a1a;--tc-bevel:inset -1px -1px #0a0a0a,inset 1px 1px #fff,inset -2px -2px #808080,inset 2px 2px #dfdfdf;font-family:"Microsoft Sans Serif","MS Sans Serif",Tahoma,Geneva,Verdana,sans-serif;font-size:12px;border-radius:0;padding:32px 12px 14px;box-shadow:var(--tc-bevel),4px 4px 0 rgba(0,0,0,.25)}
.tc-toast[data-design="classic"]::before{content:var(--tc-label,"Message");position:absolute;top:3px;left:3px;right:3px;height:20px;padding-left:6px;box-sizing:border-box;line-height:20px;font-weight:700;color:#fff;background:linear-gradient(90deg,#000080,#1084d0)}
.tc-toast[data-design="classic"] .tc-icon{width:28px;height:28px}
.tc-toast[data-design="classic"] .tc-title{font-weight:700}
.tc-toast[data-design="classic"] .tc-action{background:#c0c0c0;color:#000;border:0;border-radius:0;min-width:74px;padding:5px 10px;font-weight:400;box-shadow:var(--tc-bevel)}
.tc-toast[data-design="classic"] .tc-action:active{box-shadow:inset 1px 1px #0a0a0a,inset -1px -1px #fff,inset 2px 2px #808080}
.tc-toast[data-design="classic"] .tc-action:hover{filter:none}
.tc-toast[data-design="classic"] .tc-close{position:absolute;top:6px;right:6px;width:18px;height:15px;margin:0;border-radius:0;opacity:1;background:#c0c0c0;color:#000;box-shadow:var(--tc-bevel)}
.tc-toast[data-design="classic"] .tc-close svg{width:10px;height:10px;stroke-width:3.5}
.tc-toast[data-design="classic"] .tc-close:hover{background:#c0c0c0}
.tc-toast[data-design="classic"] .tc-progress{left:12px;right:12px;bottom:5px;height:7px;background:#fff;box-shadow:inset 1px 1px #808080,inset -1px -1px #dfdfdf;padding:1px}
.tc-toast[data-design="classic"] .tc-progress-bar{background:repeating-linear-gradient(90deg,#000080 0 7px,transparent 7px 9px)}`,
};
