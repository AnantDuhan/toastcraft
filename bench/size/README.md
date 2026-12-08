# Bundle size bench

What each Angular toast library adds to a production build. The results are in the [main README](../../README.md#bundle-size).

## Method

1. Build a tiny Angular 22 app with no toast library. This is the baseline.
2. For each library, build the same app showing one success toast, set up the way that library's README says, including any CSS file it asks you to add to `angular.json`.
3. Report the difference from the baseline: JavaScript and CSS, minified, then gzip (level 9) and brotli (quality 11).
4. Open each build in Chromium and click the button, to check the toast really appears.

Competitor versions are pinned in `package.json`. ngx-toastr 20.0.5 declares support for Angular 21 only, so `.npmrc` sets `legacy-peer-deps` to install it next to Angular 22. For hot-toast, only its required base stylesheet is counted, not a theme.

## Run it

```bash
npm run build                        # in the repo root
cd angular && npm run build:lib      # ngx-toastcraft
cd ../bench/size && npm install
node bench.mjs                       # ngx-toastcraft built from this repo
node bench.mjs --published           # every library as published on npm (run `npm ci` first)
```

It writes `results.md` (the table) and `results.json` (all the numbers, including the baseline).
