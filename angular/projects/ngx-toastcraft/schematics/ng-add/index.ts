import { Rule, SchematicContext, SchematicsException, Tree, chain } from '@angular-devkit/schematics';
import { addRootProvider, readWorkspace } from '@schematics/angular/utility';

export interface NgAddOptions {
  project?: string;
  design?: string;
  position?: string;
}

const DEFAULTS = { design: 'minimal', position: 'top-right' };

/** `ng add ngx-toastcraft`: adds provideToastcraft() to a standalone app's config or an NgModule app. */
export function ngAdd(options: NgAddOptions): Rule {
  return async (tree: Tree, context: SchematicContext) => {
    const workspace = await readWorkspace(tree);
    const applications = [...workspace.projects.entries()].filter(([, p]) => p.extensions['projectType'] === 'application');
    const projectName = options.project ?? applications[0]?.[0];
    const project = projectName ? workspace.projects.get(projectName) : undefined;

    if (!projectName || !project) {
      throw new SchematicsException(
        options.project ? `Project "${options.project}" doesn't exist in this workspace.` : 'No Angular application was found in this workspace.',
      );
    }
    if (project.extensions['projectType'] !== 'application') {
      throw new SchematicsException(`"${projectName}" is a library. Run ng add in an application project.`);
    }

    const sourceRoot = project.sourceRoot ?? `${project.root ? `${project.root}/` : ''}src`;
    if (alreadySetUp(tree, sourceRoot)) {
      context.logger.info(`ngx-toastcraft is already set up in "${projectName}". Nothing to change.`);
      return;
    }

    const design = options.design && options.design !== DEFAULTS.design ? options.design : undefined;
    const config = configText(options);
    return chain([
      addRootProvider(projectName, ({ code, external }) =>
        design
          ? // Designs other than minimal are imported, so only the one you pick ends up in your bundle
            code`${external('provideToastcraft', 'ngx-toastcraft')}({ designs: [${external(design, 'ngx-toastcraft/designs')}], ${config} })`
          : code`${external('provideToastcraft', 'ngx-toastcraft')}(${config ? `{ ${config} }` : ''})`,
      ),
      () => logNextSteps(context, projectName),
    ]);
  };
}

/** Only writes the options that differ from the defaults, so the generated code stays short. */
function configText(options: NgAddOptions): string {
  const entries: string[] = [];
  if (options.design && options.design !== DEFAULTS.design) entries.push(`design: '${options.design}'`);
  if (options.position && options.position !== DEFAULTS.position) entries.push(`position: '${options.position}'`);
  return entries.join(', ');
}

function alreadySetUp(tree: Tree, sourceRoot: string): boolean {
  let found = false;
  tree.getDir(sourceRoot).visit((path) => {
    if (found || !path.endsWith('.ts') || path.endsWith('.spec.ts')) return;
    if (tree.readText(path).includes('provideToastcraft(')) found = true;
  });
  return found;
}

function logNextSteps(context: SchematicContext, projectName: string): void {
  context.logger.info('');
  context.logger.info(`✔ Added provideToastcraft() to "${projectName}".`);
  context.logger.info('');
  context.logger.info('Show your first toast from any component:');
  context.logger.info('');
  context.logger.info("  private toast = inject(ToastService);   // from 'ngx-toastcraft'");
  context.logger.info("  this.toast.success('Changes saved');");
  context.logger.info('');
  context.logger.info('Docs: https://github.com/AnantDuhan/toastcraft/tree/main/angular/projects/ngx-toastcraft#readme');
}
