import { defineConfig } from 'vitest/config';
// Schematic tests run in Node against the built schematics (npm run build:lib first).
export default defineConfig({ test: { environment: 'node', include: ['projects/ngx-toastcraft/schematics/**/*.spec.ts'] } });
