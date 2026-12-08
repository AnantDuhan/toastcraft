import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Runs against the built schematics, so build first: npm run build:lib
const collection = join(__dirname, '../../../../dist/ngx-toastcraft/schematics/collection.json');
const runner = new SchematicTestRunner('ngx-toastcraft', collection);

async function workspace(app: { standalone: boolean }, withLibrary = false): Promise<UnitTestTree> {
  let tree = await runner.runExternalSchematic('@schematics/angular', 'workspace', {
    name: 'ws',
    newProjectRoot: 'projects',
    version: '22.0.0',
  });
  tree = await runner.runExternalSchematic('@schematics/angular', 'application', { name: 'shop', ...app }, tree);
  if (withLibrary) tree = await runner.runExternalSchematic('@schematics/angular', 'library', { name: 'ui' }, tree);
  return tree;
}

const count = (text: string, part: string) => text.split(part).length - 1;

describe('ng add ngx-toastcraft', () => {
  it('adds provideToastcraft() to a standalone app config', async () => {
    const tree = await runner.runSchematic('ng-add', { project: 'shop' }, await workspace({ standalone: true }));
    const config = tree.readText('/projects/shop/src/app/app.config.ts');
    expect(config).toContain("import { provideToastcraft } from 'ngx-toastcraft';");
    expect(config).toMatch(/providers: \[[\s\S]*provideToastcraft\(\)/);
  });

  it('writes only the options that differ from the defaults', async () => {
    const tree = await runner.runSchematic(
      'ng-add',
      { project: 'shop', design: 'glass', position: 'bottom-center' },
      await workspace({ standalone: true }),
    );
    const config = tree.readText('/projects/shop/src/app/app.config.ts');
    // The chosen design is imported, so only it ends up in the bundle
    expect(config).toContain("import { glass } from 'ngx-toastcraft/designs';");
    expect(config).toContain("provideToastcraft({ designs: [glass], design: 'glass', position: 'bottom-center' })");
  });

  it('imports no design for the default one', async () => {
    const tree = await runner.runSchematic('ng-add', { project: 'shop', position: 'bottom-left' }, await workspace({ standalone: true }));
    const config = tree.readText('/projects/shop/src/app/app.config.ts');
    expect(config).toContain("provideToastcraft({ position: 'bottom-left' })");
    expect(config).not.toContain('ngx-toastcraft/designs');
  });

  it('adds the provider to an NgModule app', async () => {
    const tree = await runner.runSchematic('ng-add', { project: 'shop', design: 'paper' }, await workspace({ standalone: false }));
    const module = tree.readText('/projects/shop/src/app/app-module.ts');
    expect(module).toContain("import { provideToastcraft } from 'ngx-toastcraft';");
    expect(module).toContain("import { paper } from 'ngx-toastcraft/designs';");
    expect(module).toMatch(/providers: \[[\s\S]*provideToastcraft\(\{ designs: \[paper\], design: 'paper' \}\)/);
  });

  it('picks the first application when no project is given', async () => {
    const tree = await runner.runSchematic('ng-add', {}, await workspace({ standalone: true }, true));
    expect(tree.readText('/projects/shop/src/app/app.config.ts')).toContain('provideToastcraft()');
  });

  it('does nothing the second time', async () => {
    let tree = await runner.runSchematic('ng-add', { project: 'shop' }, await workspace({ standalone: true }));
    tree = await runner.runSchematic('ng-add', { project: 'shop', design: 'neon' }, tree);
    const config = tree.readText('/projects/shop/src/app/app.config.ts');
    expect(count(config, 'provideToastcraft(')).toBe(1);
    expect(count(config, "from 'ngx-toastcraft'")).toBe(1);
  });

  it('refuses to run on a library', async () => {
    await expect(runner.runSchematic('ng-add', { project: 'ui' }, await workspace({ standalone: true }, true))).rejects.toThrow(
      /is a library/,
    );
  });

  it('explains a project name that does not exist', async () => {
    await expect(runner.runSchematic('ng-add', { project: 'nope' }, await workspace({ standalone: true }))).rejects.toThrow(
      /doesn't exist/,
    );
  });
});
