import type { Design } from '../types';

/** Clean card with a colored stripe on the left. */
export const stripe: Design = {
  name: 'stripe',
  css: `
.tc-toast[data-design="stripe"]{--tc-bg:#fff;--tc-fg:#1f2937;--tc-muted:#6b7280;border-radius:8px;border-inline-start:5px solid var(--tc-accent);box-shadow:0 1px 3px rgba(0,0,0,.08),0 10px 26px -8px rgba(0,0,0,.16)}
.tc-region[data-theme="dark"] .tc-toast[data-design="stripe"]{--tc-bg:#1d1e22;--tc-fg:#f3f4f6;--tc-muted:#9ca3af;box-shadow:0 10px 26px -8px rgba(0,0,0,.6)}
.tc-toast[data-design="stripe"] .tc-progress-bar{opacity:.45}`,
};
