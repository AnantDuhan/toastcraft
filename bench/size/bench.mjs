// What each Angular toast library adds to a production build.
//
// Builds the same tiny Angular app once with no toast library, then once per library, each set up the
// way its README says, showing one success toast. The difference from the no-toast build is what the
// library costs your users: JavaScript plus any CSS it needs, minified, then gzip and brotli.
// Each build is opened in Chromium and the toast is clicked, to check it really works.
//
//   node bench.mjs              ngx-toastcraft and toastcraft built from this repo (build them first)
//   node bench.mjs --published  every library as published on npm (run `npm ci` first)
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import http from 'node:http';
import { join } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const HERE = new URL('.', import.meta.url).pathname;
const REPO = join(HERE, '../..');
const published = process.argv.includes('--published');
const run = (cmd, cwd = HERE) => execSync(cmd, { cwd, stdio: 'pipe', env: { ...process.env, NG_CLI_ANALYTICS: 'false' } }).toString();

if (!published) {
  // Use the packages as built from this repo, installed the way npm would install them.
  const core = join(REPO, 'dist/index.js');
  const ngx = join(REPO, 'angular/dist/ngx-toastcraft/package.json');
  if (!existsSync(core) || !existsSync(ngx)) {
    console.error('Build first: `npm run build` in the repo root, and `npm run build:lib` in angular/.');
    process.exit(1);
  }
  const tmp = join(HERE, '.packs');
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp);
  const a = run(`npm pack --pack-destination ${tmp}`, REPO).trim().split('\n').pop();
  const b = run(`npm pack --pack-destination ${tmp}`, join(REPO, 'angular/dist/ngx-toastcraft')).trim().split('\n').pop();
  run(`npm i --no-save --no-audit --no-fund ${join(tmp, a)} ${join(tmp, b)}`);
}

const version = (p) => JSON.parse(readFileSync(join(HERE, 'node_modules', p, 'package.json'), 'utf8')).version;

const none = { imports: '', providers: '', compImports: '', inject: '', show: "console.log('no toast')", template: '', deps: '', styles: [] };
const libraries = {
  'ngx-toastcraft': {
    ...none,
    imports: "import { provideToastcraft } from 'ngx-toastcraft';",
    providers: 'provideToastcraft(),',
    compImports: "import { ToastService } from 'ngx-toastcraft';",
    inject: 'private toast = inject(ToastService);',
    show: "this.toast.success('Saved', { description: 'Your profile is up to date.' })",
  },
  'ngx-toastr': {
    ...none,
    imports: "import { provideToastr } from 'ngx-toastr';",
    providers: 'provideToastr(),',
    compImports: "import { ToastrService } from 'ngx-toastr';",
    inject: 'private toast = inject(ToastrService);',
    show: "this.toast.success('Your profile is up to date.', 'Saved')",
    styles: ['node_modules/ngx-toastr/toastr.css'],
  },
  'ngx-sonner': {
    ...none,
    compImports: "import { NgxSonnerToaster, toast } from 'ngx-sonner';",
    deps: 'NgxSonnerToaster',
    show: "toast.success('Saved', { description: 'Your profile is up to date.' })",
    template: '<ngx-sonner-toaster />',
  },
  '@ngxpert/hot-toast': {
    ...none,
    imports: "import { provideHotToastConfig } from '@ngxpert/hot-toast';",
    providers: 'provideHotToastConfig(),',
    compImports: "import { HotToastService } from '@ngxpert/hot-toast';",
    inject: 'private toast = inject(HotToastService);',
    show: "this.toast.success('Saved: your profile is up to date.')",
    // The required base stylesheet only; themes are optional extras
    styles: ['@ngxpert/hot-toast/styles.css'],
  },
};

function writeApp(v) {
  mkdirSync(join(HERE, 'src/app'), { recursive: true });
  writeFileSync(
    join(HERE, 'src/app/app.config.ts'),
    `import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
${v.imports}

export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), ${v.providers}],
};
`,
  );
  writeFileSync(
    join(HERE, 'src/app/app.ts'),
    `import { Component, inject } from '@angular/core';
${v.compImports}

@Component({
  selector: 'app-root',
  imports: [${v.deps}],
  template: \`<button id="go" (click)="go()">Save</button>${v.template}\`,
})
export class App {
  ${v.inject}
  go() {
    ${v.show};
  }
}
`,
  );
  const ng = JSON.parse(readFileSync(join(HERE, 'angular.json'), 'utf8'));
  ng.projects.bench.architect.build.options.styles = ['src/styles.css', ...v.styles];
  writeFileSync(join(HERE, 'angular.json'), JSON.stringify(ng, null, 2) + '\n');
}

function measure(dir) {
  const out = { js: { min: 0, gzip: 0, brotli: 0 }, css: { min: 0, gzip: 0, brotli: 0 } };
  for (const f of readdirSync(dir)) {
    const kind = f.endsWith('.js') ? 'js' : f.endsWith('.css') ? 'css' : null;
    if (!kind) continue;
    const buf = readFileSync(join(dir, f));
    out[kind].min += buf.length;
    out[kind].gzip += gzipSync(buf, { level: 9 }).length;
    out[kind].brotli += brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
  }
  return out;
}

async function toastShows(dir) {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    return 'not checked';
  }
  const server = http
    .createServer((req, res) => {
      let p = join(dir, req.url.split('?')[0]);
      if (!existsSync(p) || statSync(p).isDirectory()) p = join(dir, 'index.html');
      res.setHeader('content-type', p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html');
      res.end(readFileSync(p));
    })
    .listen(0);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://localhost:${server.address().port}/`);
    await page.click('#go');
    const shown = await page.getByText('Saved').first().waitFor({ timeout: 3000 }).then(() => true, () => false);
    return shown && !errors.length ? 'yes' : `NO${errors.length ? ` (${errors.join('; ')})` : ''}`;
  } finally {
    await browser.close();
    server.close();
  }
}

function build(v) {
  writeApp(v);
  run('npx ng build');
  return join(HERE, 'dist/bench/browser');
}

const base = measure(build(none));
const rows = [];
for (const [name, v] of Object.entries(libraries)) {
  const dir = build(v);
  const m = measure(dir);
  const added = (k) => m.js[k] + m.css[k] - base.js[k] - base.css[k];
  rows.push({
    name,
    version: version(name),
    js: m.js.min - base.js.min,
    css: m.css.min - base.css.min,
    gzip: added('gzip'),
    brotli: added('brotli'),
    shows: await toastShows(dir),
  });
  console.error(`${name}: ${JSON.stringify(rows.at(-1))}`);
}
writeApp(none);

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const env = {
  date: new Date().toISOString().slice(0, 10),
  angular: version('@angular/core'),
  toastcraft: version('toastcraft'),
  source: published ? 'npm' : 'this repo',
};
rows.sort((a, b) => a.gzip - b.gzip);
const md = [
  `| Library | Version | JS added (minified) | CSS added | Total added, gzip | Total added, brotli | Toast works |`,
  `| --- | --- | ---: | ---: | ---: | ---: | --- |`,
  ...rows.map(
    (r) =>
      `| ${r.name} | ${r.version}${r.name === 'ngx-toastcraft' ? ` (toastcraft ${env.toastcraft}, from ${env.source})` : ''} | ${kb(r.js)} | ${r.css ? kb(r.css) : '0 (none needed)'} | **${kb(r.gzip)}** | ${kb(r.brotli)} | ${r.shows} |`,
  ),
  '',
  `Angular ${env.angular} production build, measured ${env.date}.`,
].join('\n');
writeFileSync(join(HERE, 'results.json'), JSON.stringify({ ...env, baseline: base, rows }, null, 2) + '\n');
writeFileSync(join(HERE, 'results.md'), md + '\n');
console.log(md);
