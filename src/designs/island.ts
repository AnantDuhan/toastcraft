import type { Design } from '../types';

/** A dark pill, like a phone's dynamic island. */
export const island: Design = {
  name: 'island',
  css: `
.tc-toast[data-design="island"]{--tc-bg:#000;--tc-fg:#fff;--tc-muted:rgba(255,255,255,.62);border-radius:30px;align-items:center;padding:10px 14px 10px 10px;box-shadow:0 14px 34px -8px rgba(0,0,0,.45);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}
.tc-region[data-theme="dark"] .tc-toast[data-design="island"]{box-shadow:0 0 0 1px rgba(255,255,255,.1),0 14px 34px -8px rgba(0,0,0,.7)}
.tc-toast[data-design="island"] .tc-icon{width:36px;height:36px;padding:8px;box-sizing:border-box;margin:0;border-radius:50%;background:color-mix(in srgb,var(--tc-accent) 24%,transparent);color:color-mix(in srgb,var(--tc-accent) 70%,#fff)}
.tc-toast[data-design="island"] .tc-title{font-weight:600}
.tc-toast[data-design="island"] .tc-desc{margin-top:0;font-size:.93em}
.tc-toast[data-design="island"] .tc-action{border-radius:999px;background:#fff;color:#000}
.tc-toast[data-design="island"] .tc-action[data-variant="secondary"]{background:rgba(255,255,255,.14);color:#fff;border-color:transparent}
.tc-toast[data-design="island"] .tc-close{margin:0;border-radius:50%;background:rgba(255,255,255,.12)}
.tc-toast[data-design="island"] .tc-progress{left:28px;right:28px;bottom:3px;height:2px;border-radius:2px;overflow:hidden}`,
};
