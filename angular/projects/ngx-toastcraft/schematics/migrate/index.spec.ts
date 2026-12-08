import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Runs against the built schematics, so build first: npm run build:lib
const collection = join(__dirname, '../../../../dist/ngx-toastcraft/schematics/collection.json');
const runner = new SchematicTestRunner('ngx-toastcraft', collection);

async function workspace(standalone: boolean): Promise<UnitTestTree> {
  let tree = await runner.runExternalSchematic('@schematics/angular', 'workspace', {
    name: 'ws',
    newProjectRoot: 'projects',
    version: '22.0.0',
  });
  tree = await runner.runExternalSchematic('@schematics/angular', 'application', { name: 'shop', standalone }, tree);
  tree = await runner.runExternalSchematic('@schematics/angular', 'application', { name: 'admin', standalone: true }, tree);
  // Add ngx-toastr styles the way its README says to
  const json = JSON.parse(tree.readText('/angular.json'));
  for (const name of ['shop', 'admin']) {
    const build = json.projects[name].architect.build.options;
    build.styles = ['node_modules/ngx-toastr/toastr.css', ...build.styles];
  }
  // ...and in a configuration, which the migration should clean too
  json.projects.shop.architect.build.configurations.development.styles = ['projects/shop/src/dev.css', 'node_modules/ngx-toastr/toastr.css'];
  tree.overwrite('/angular.json', JSON.stringify(json, null, 2));
  return tree;
}

const service = (holder: string) => `import { Component, inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

@Component({ selector: 'app-cart', template: '' })
export class Cart {
  ${holder}
  checkout() {
    this.toastr.success('Order placed', 'Thanks!');
  }
}
`;

describe('ng generate ngx-toastcraft:migrate', () => {
  it('migrates a standalone app: provider, service calls, styles', async () => {
    const tree = await workspace(true);
    tree.overwrite(
      '/projects/shop/src/app/app.config.ts',
      tree
        .readText('/projects/shop/src/app/app.config.ts')
        .replace("import {", "import { provideToastr } from 'ngx-toastr';\nimport {")
        .replace('providers: [', "providers: [provideToastr({ positionClass: 'toast-bottom-center' }), "),
    );
    tree.create('/projects/shop/src/app/cart.ts', service('constructor(private toastr: ToastrService) {}'));
    tree.create('/projects/shop/src/styles-extra.scss', "@import 'ngx-toastr/toastr';\n.a { color: red; }\n");

    const out = await runner.runSchematic('migrate', {}, tree);

    const config = out.readText('/projects/shop/src/app/app.config.ts');
    expect(config).toContain("import { provideToastcraft } from 'ngx-toastcraft';");
    expect(config).toContain("provideToastcraft({ position: 'bottom-center', closeOnClick: true, dismissible: false })");
    expect(config).not.toContain('ngx-toastr');

    const cart = out.readText('/projects/shop/src/app/cart.ts');
    expect(cart).toContain('constructor(private toastr: ToastService) {}');
    expect(cart).toContain("this.toastr.success('Thanks!', { description: 'Order placed' });");

    expect(out.readText('/projects/shop/src/styles-extra.scss')).toBe('.a { color: red; }\n');

    const json = out.readText('/angular.json');
    expect(json).not.toContain('ngx-toastr');
    const shop = JSON.parse(json).projects.shop.architect.build;
    expect(shop.options.styles).toEqual(['projects/shop/src/styles.css']);
    expect(shop.configurations.development.styles).toEqual(['projects/shop/src/dev.css']);
  });

  it('migrates an NgModule app', async () => {
    const tree = await workspace(false);
    const path = '/projects/shop/src/app/app-module.ts';
    tree.overwrite(
      path,
      tree
        .readText(path)
        .replace("import {", "import { ToastrModule } from 'ngx-toastr';\nimport {")
        .replace('imports: [', 'imports: [ToastrModule.forRoot({ timeOut: 3000 }), '),
    );
    const out = await runner.runSchematic('migrate', {}, tree);
    const module = out.readText(path);
    expect(module).not.toContain('ToastrModule');
    expect(module).toMatch(/providers: \[[\s\S]*provideToastcraft\(\{ duration: 3000, closeOnClick: true, dismissible: false \}\)/);
  });

  it('only touches the project given with --project', async () => {
    const tree = await workspace(true);
    tree.create('/projects/shop/src/app/cart.ts', service('private toastr = inject(ToastrService);'));
    tree.create('/projects/admin/src/app/cart.ts', service('private toastr = inject(ToastrService);'));
    const out = await runner.runSchematic('migrate', { project: 'admin' }, tree);
    expect(out.readText('/projects/shop/src/app/cart.ts')).toContain('ngx-toastr');
    expect(out.readText('/projects/admin/src/app/cart.ts')).not.toContain('ngx-toastr');
    const json = JSON.parse(out.readText('/angular.json'));
    expect(json.projects.shop.architect.build.options.styles).toContain('node_modules/ngx-toastr/toastr.css');
    expect(json.projects.admin.architect.build.options.styles).not.toContain('node_modules/ngx-toastr/toastr.css');
  });

  it('says to uninstall ngx-toastr only while it is still installed', async () => {
    const logs: string[] = [];
    const sub = runner.logger.subscribe((e) => logs.push(e.message));
    const tree = await workspace(true);
    tree.create('/projects/shop/src/app/cart.ts', service('private toastr = inject(ToastrService);'));
    await runner.runSchematic('migrate', {}, tree);
    expect(logs.join('\n')).not.toContain('npm uninstall ngx-toastr');

    logs.length = 0;
    const withToastr = await workspace(true);
    withToastr.create('/projects/shop/src/app/cart.ts', service('private toastr = inject(ToastrService);'));
    const pkg = JSON.parse(withToastr.readText('/package.json'));
    pkg.dependencies['ngx-toastr'] = '^20.0.5';
    withToastr.overwrite('/package.json', JSON.stringify(pkg));
    await runner.runSchematic('migrate', {}, withToastr);
    sub.unsubscribe();
    expect(logs.join('\n')).toContain('1. Remove the old package: npm uninstall ngx-toastr');
  });

  it('fails clearly for an unknown project', async () => {
    await expect(runner.runSchematic('migrate', { project: 'nope' }, await workspace(true))).rejects.toThrow(/nope/);
  });

  it('changes nothing on a second run', async () => {
    const tree = await workspace(true);
    tree.create('/projects/shop/src/app/cart.ts', service('private toastr = inject(ToastrService);'));
    const once = await runner.runSchematic('migrate', {}, tree);
    const snapshot = once.files.map((f) => [f, once.read(f)?.toString('base64')]);
    const twice = await runner.runSchematic('migrate', {}, once);
    expect(twice.files.map((f) => [f, twice.read(f)?.toString('base64')])).toEqual(snapshot);
  });
});
