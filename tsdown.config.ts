import { defineConfig } from 'tsdown';

export default defineConfig([
  {
    // npm package: ESM + CommonJS with bundled type definitions
    // `designs` is a separate entry so apps only bundle the designs they import
    entry: { index: 'src/index.ts', designs: 'src/designs/index.ts' },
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
    // Every design included: script-tag users can't import them one by one
    entry: { toastcraft: 'src/global.ts' },
    format: 'iife',
    globalName: 'Toastcraft',
    minify: true,
    target: 'es2020',
    platform: 'browser',
    clean: false,
    outputOptions: { entryFileNames: '[name].global.js' },
  },
]);
