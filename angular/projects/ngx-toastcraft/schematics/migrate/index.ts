import { Rule, SchematicContext, SchematicsException, Tree, chain } from '@angular-devkit/schematics';
import { readWorkspace, updateWorkspace } from '@schematics/angular/utility';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type * as TS from 'typescript';
import { MigrationResult, migrateSource } from './transform';

export interface MigrateOptions {
  project?: string;
}

const GUIDE = 'https://toastcraft.netlify.app/migrate-from-ngx-toastr/';

/** `ng generate ngx-toastcraft:migrate`: rewrites ngx-toastr code to ngx-toastcraft. */
export function migrate(options: MigrateOptions): Rule {
  const results: { path: string; result: MigrationResult }[] = [];
  let styleChanges: string[] = [];
  let angularJsonChanged = false;

  const migrateCode: Rule = async (tree: Tree) => {
    const ts = loadTypeScript();
    const workspace = await readWorkspace(tree);
    const projects = [...workspace.projects.entries()].filter(([name]) => !options.project || name === options.project);
    if (options.project && !projects.length) throw new SchematicsException(`Project "${options.project}" doesn't exist in this workspace.`);

    const roots = new Set(projects.map(([, p]) => p.sourceRoot ?? (p.root ? `${p.root}/src` : 'src')));
    const seen = new Set<string>();
    for (const root of roots) {
      tree.getDir(root).visit((path) => {
        if (seen.has(path) || !path.endsWith('.ts') || path.endsWith('.d.ts') || path.includes('/node_modules/')) return;
        seen.add(path);
        const result = migrateSource(ts, path, tree.readText(path));
        if (result.changed) tree.overwrite(path, result.text);
        if (result.changed || result.todos.length) results.push({ path, result });
      });
    }
    styleChanges = removeToastrStyles(tree, roots);
  };

  const cleanAngularJson = updateWorkspace((ws) => {
    for (const [name, project] of ws.projects) {
      if (options.project && name !== options.project) continue;
      for (const target of project.targets.values()) {
        for (const opts of [target.options, ...Object.values(target.configurations ?? {})]) {
          const styles = opts?.['styles'];
          if (!Array.isArray(styles)) continue;
          const kept = styles.filter((s) => !JSON.stringify(s).includes('ngx-toastr'));
          if (kept.length !== styles.length) {
            opts!['styles'] = kept;
            angularJsonChanged = true;
          }
        }
      }
    }
  });

  return chain([
    migrateCode,
    cleanAngularJson,
    (tree: Tree, context: SchematicContext) => report(context, results, styleChanges, angularJsonChanged, toastrInstalled(tree)),
  ]);
}

function toastrInstalled(tree: Tree): boolean {
  if (!tree.exists('/package.json')) return true;
  try {
    const pkg = JSON.parse(tree.readText('/package.json'));
    return ['dependencies', 'devDependencies'].some((k) => pkg[k]?.['ngx-toastr']);
  } catch {
    return true;
  }
}

/** Removes `@import`/`@use` of ngx-toastr's stylesheet from global style files. */
function removeToastrStyles(tree: Tree, roots: Set<string>): string[] {
  const changed: string[] = [];
  for (const root of roots) {
    tree.getDir(root).visit((path) => {
      if (!/\.(css|scss|sass|less)$/.test(path) || path.includes('/node_modules/')) return;
      const text = tree.readText(path);
      const next = text.replace(/^[ \t]*@(import|use)\s+['"][^'"]*ngx-toastr[^'"]*['"][^;\n]*;?[ \t]*\r?\n?/gm, '');
      if (next !== text) {
        tree.overwrite(path, next);
        changed.push(path);
      }
    });
  }
  return changed;
}

function report(
  context: SchematicContext,
  results: { path: string; result: MigrationResult }[],
  styleChanges: string[],
  angularJsonChanged: boolean,
  installed: boolean,
): void {
  const log = context.logger;
  const changedFiles = results.filter((r) => r.result.changed);
  const todos = results.flatMap((r) => r.result.todos.map((t) => ({ ...t, path: r.path })));
  const stillUsesToastr = results.some((r) => r.result.remainingToastrImports.length);

  log.info('');
  if (!changedFiles.length && !styleChanges.length && !angularJsonChanged && !todos.length) {
    log.info('No ngx-toastr code found. Nothing to migrate.');
    return;
  }
  log.info(`✔ Migrated ${changedFiles.length} file${changedFiles.length === 1 ? '' : 's'} from ngx-toastr to ngx-toastcraft.`);
  for (const { path, result } of changedFiles) {
    log.info(`  ${path.replace(/^\//, '')}`);
    for (const c of result.changes) log.info(`    • ${c}`);
  }
  if (angularJsonChanged) log.info('  angular.json\n    • Removed the ngx-toastr stylesheet');
  for (const path of styleChanges) log.info(`  ${path.replace(/^\//, '')}\n    • Removed the ngx-toastr stylesheet import`);

  if (todos.length) {
    log.info('');
    log.warn(`${todos.length} thing${todos.length === 1 ? '' : 's'} need${todos.length === 1 ? 's' : ''} a manual look. Each is marked with a TODO(ngx-toastcraft) comment:`);
    for (const t of todos) log.warn(`  ${t.path.replace(/^\//, '')}:${t.line}  ${t.message}`);
  }

  log.info('');
  const steps: string[] = [];
  if (stillUsesToastr) {
    steps.push('Resolve the TODO(ngx-toastcraft) comments. Some code still imports ngx-toastr.');
    if (installed) steps.push('Once nothing imports ngx-toastr, remove it: npm uninstall ngx-toastr');
  } else {
    if (installed) steps.push('Remove the old package: npm uninstall ngx-toastr');
    if (todos.length) steps.push('Resolve the TODO(ngx-toastcraft) comments.');
  }
  steps.push('Run your app and tests to check everything looks right.');
  log.info('Next steps:');
  steps.forEach((step, i) => log.info(`  ${i + 1}. ${step}`));
  log.info('');
  log.info('Toasts keep ngx-toastr\'s click-to-close and no close button. Change that any time in provideToastcraft().');
  if (changedFiles.some((r) => /provideAnimations(Async)?\(|BrowserAnimationsModule/.test(r.result.text))) {
    log.info('ngx-toastcraft doesn\'t need @angular/animations. If nothing else in your app uses it, you can remove provideAnimations() or BrowserAnimationsModule.');
  }
  log.info(`Guide: ${GUIDE}`);
}

/**
 * Uses the TypeScript copy bundled with Angular's schematics when present (Angular 18 to 21),
 * otherwise the TypeScript installed in the project.
 */
function loadTypeScript(): typeof TS {
  const candidates = ['@schematics/angular/third_party/github.com/Microsoft/TypeScript/lib/typescript', 'typescript'];
  for (const id of candidates) {
    try {
      return require(id);
    } catch {
      // try the next one
    }
  }
  try {
    return createRequire(join(process.cwd(), 'package.json'))('typescript');
  } catch {
    throw new SchematicsException('ngx-toastcraft migrate needs TypeScript. Run it inside an Angular project.');
  }
}
