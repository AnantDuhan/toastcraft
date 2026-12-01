import { defineConfig } from 'tsdown';

export default defineConfig([
  {
    // npm package: ESM + CommonJS with bundled type definitions
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    minify: true,
    sourcemap: true,
    target: 'es2020',
    platform: 'neutral',
  },
  {
    // <script> tag build: exposes window.Toastcraft
    entry: { toastcraft: 'src/index.ts' },
    format: 'iife',
    globalName: 'Toastcraft',
    minify: true,
    target: 'es2020',
    platform: 'browser',
    clean: false,
    outputOptions: { entryFileNames: '[name].global.js' },
  },
]);
