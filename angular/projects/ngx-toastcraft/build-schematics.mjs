// Compiles the schematics into dist/ngx-toastcraft/schematics after `ng build ngx-toastcraft`.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '../../dist/ngx-toastcraft/schematics');
if (!existsSync(join(here, '../../dist/ngx-toastcraft/package.json'))) {
  throw new Error('Build the library first: ng build ngx-toastcraft');
}

execFileSync(process.execPath, [join(here, '../../node_modules/typescript/bin/tsc'), '-p', join(here, 'tsconfig.schematics.json')], { stdio: 'inherit' });

mkdirSync(join(out, 'ng-add'), { recursive: true });
cpSync(join(here, 'schematics/collection.json'), join(out, 'collection.json'));
cpSync(join(here, 'schematics/ng-add/schema.json'), join(out, 'ng-add/schema.json'));
mkdirSync(join(out, 'migrate'), { recursive: true });
cpSync(join(here, 'schematics/migrate/schema.json'), join(out, 'migrate/schema.json'));
// The package is ESM ("type": "module"); the Angular CLI loads schematics as CommonJS.
writeFileSync(join(out, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2) + '\n');
console.log('Built schematics into dist/ngx-toastcraft/schematics');
