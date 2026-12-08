import type * as TS from 'typescript';

/**
 * Rewrites one TypeScript file from ngx-toastr to ngx-toastcraft.
 * Pure: takes source text, returns new text plus what it changed and what needs a person.
 */

export interface MigrationResult {
  text: string;
  changed: boolean;
  /** Short descriptions of what was converted. */
  changes: string[];
  /** Things that need a manual look. Each also gets a TODO(ngx-toastcraft) comment in the code. */
  todos: { line: number; message: string }[];
  /** ngx-toastr names still imported after migration (the file still depends on ngx-toastr). */
  remainingToastrImports: string[];
}

const TOASTR = 'ngx-toastr';
const CRAFT = 'ngx-toastcraft';
const TODO = 'TODO(ngx-toastcraft):';
const GUIDE = 'https://toastcraft.netlify.app/migrate-from-ngx-toastr/';

const TOAST_METHODS = new Set(['success', 'error', 'warning', 'info', 'show']);
const POSITIONS: Record<string, string> = {
  'toast-top-right': 'top-right',
  'toast-top-left': 'top-left',
  'toast-top-center': 'top-center',
  'toast-bottom-right': 'bottom-right',
  'toast-bottom-left': 'bottom-left',
  'toast-bottom-center': 'bottom-center',
  'toast-top-full-width': 'top-center',
  'toast-bottom-full-width': 'bottom-center',
};
const SHOW_TYPES: Record<string, string> = {
  'toast-success': 'success',
  'toast-error': 'error',
  'toast-warning': 'warning',
  'toast-info': 'info',
  '': 'default',
};
/** Options with no equivalent that don't change behavior in a way people rely on. */
const DROPPED = new Set([
  'extendedTimeOut',
  'progressAnimation',
  'easing',
  'easeTime',
  'onActivateTick',
  'closeHtml',
  'payload',
  'countDuplicates',
  'resetTimeoutOnDuplicate',
  'includeTitleDuplicates',
]);

interface Edit {
  start: number;
  end: number;
  text: string;
}

export function migrateSource(ts: typeof TS, fileName: string, source: string): MigrationResult {
  const result: MigrationResult = { text: source, changed: false, changes: [], todos: [], remainingToastrImports: [] };
  if (!source.includes(TOASTR)) return result;

  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const edits: Edit[] = [];
  const todoAt = new Map<number, string[]>(); // insert position -> messages

  // ── 1. Imports from ngx-toastr ───────────────────────────────────────────
  const toastrImports = sf.statements.filter(
    (s): s is TS.ImportDeclaration =>
      ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier) && s.moduleSpecifier.text === TOASTR,
  );
  if (!toastrImports.length) return result;

  const local: Record<string, string> = {}; // ngx-toastr export name -> local name
  const keep: string[] = []; // specifier texts that stay on ngx-toastr
  for (const imp of toastrImports) {
    const named = imp.importClause?.namedBindings;
    if (!named || !ts.isNamedImports(named)) {
      addTodo(imp, `Namespace or default import from ngx-toastr isn't converted automatically. See ${GUIDE}`);
      keep.push('*');
      continue;
    }
    for (const el of named.elements) {
      const exported = (el.propertyName ?? el.name).text;
      local[exported] = el.name.text;
      if (!['ToastrService', 'provideToastr', 'ToastrModule', 'IndividualConfig', 'GlobalConfig'].includes(exported)) {
        keep.push(el.getText());
      }
    }
  }

  const needed = new Set<string>();
  const serviceName = local['ToastrService'];

  // ── 2. Walk the file ─────────────────────────────────────────────────────
  const toastrMembers = new Set<string>(); // this.<name>
  const toastrLocals = new Set<string>(); // <name>
  const convertedOptions = new Set<string>(); // options objects this migration rewrote: 'name' or 'this.name'

  // First pass: find where the service lives.
  const findServices = (node: TS.Node): void => {
    if (serviceName) {
      if (ts.isParameter(node) && isServiceType(node.type) && ts.isIdentifier(node.name)) {
        const isProperty = ts.getModifiers?.(node)?.some((m) =>
          [ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.PublicKeyword, ts.SyntaxKind.ProtectedKeyword, ts.SyntaxKind.ReadonlyKeyword].includes(m.kind),
        );
        (isProperty ? toastrMembers : toastrLocals).add(node.name.text);
        toastrLocals.add(node.name.text);
      }
      if (ts.isPropertyDeclaration(node) && ts.isIdentifier(node.name) && (isServiceType(node.type) || isInjectOfService(node.initializer))) {
        toastrMembers.add(node.name.text);
      }
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && (isServiceType(node.type) || isInjectOfService(node.initializer))) {
        toastrLocals.add(node.name.text);
      }
    }
    // const opts: Partial<IndividualConfig> = { timeOut: 1000 }  ->  { duration: 1000 }
    if ((ts.isVariableDeclaration(node) || ts.isPropertyDeclaration(node)) && ts.isIdentifier(node.name) && node.type && node.initializer) {
      const scope = configScope(node.type);
      if (scope && ts.isObjectLiteralExpression(node.initializer)) {
        const init = node.initializer;
        edits.push({ start: init.getStart(), end: init.getEnd(), text: objectText(mapOptions(init, scope, node)) });
        convertedOptions.add(ts.isPropertyDeclaration(node) ? `this.${node.name.text}` : node.name.text);
        result.changes.push('Converted an options object');
      }
    }
    ts.forEachChild(node, findServices);
  };
  findServices(sf);

  const visit = (node: TS.Node): void => {
    // Calls on the service: this.toastr.success(...), toastr.error(...)
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && isServiceRef(node.expression.expression)) {
      if (convertServiceCall(node, node.expression)) return; // its arguments were rewritten as text
    } else if (ts.isPropertyAccessExpression(node) && isServiceRef(node.expression) && !isCallee(node)) {
      addTodo(node, `\`${node.getText()}\` has no ngx-toastcraft equivalent. See ${GUIDE}`);
    }

    // provideToastr({...}) -> provideToastcraft({...})
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && local['provideToastr'] && node.expression.text === local['provideToastr']) {
      result.changes.push('provideToastr() → provideToastcraft()');
      const arr = ts.isArrayLiteralExpression(node.parent) ? node.parent : undefined;
      const existing = arr && existingProvider(arr);
      if (arr && existing) removeArrayElement(arr, existing);
      edits.push({ start: node.getStart(), end: node.getEnd(), text: providerCall(node.arguments[0], node, existing) });
      needed.add('provideToastcraft');
      return;
    }

    // ToastrModule in NgModule / standalone imports arrays
    if (local['ToastrModule'] && ts.isArrayLiteralExpression(node)) {
      for (const el of node.elements) {
        const forRoot =
          ts.isCallExpression(el) &&
          ts.isPropertyAccessExpression(el.expression) &&
          ts.isIdentifier(el.expression.expression) &&
          el.expression.expression.text === local['ToastrModule'] &&
          el.expression.name.text === 'forRoot';
        const bare = ts.isIdentifier(el) && el.text === local['ToastrModule'];
        if (!forRoot && !bare) continue;
        removeArrayElement(node, el);
        if (forRoot) {
          const call = el as TS.CallExpression;
          result.changes.push('ToastrModule.forRoot() → provideToastcraft() in providers');
          addProvider(node, call);
          needed.add('provideToastcraft');
        } else {
          result.changes.push('Removed ToastrModule from imports');
        }
      }
    }

    // Type and class name references
    if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName)) {
      const n = node.typeName.text;
      if (n === local['IndividualConfig']) {
        edits.push({ start: node.getStart(), end: node.getEnd(), text: 'ToastOptions' });
        needed.add('ToastOptions');
        return;
      }
      if (n === local['GlobalConfig']) {
        edits.push({ start: node.getStart(), end: node.getEnd(), text: 'ToasterConfig' });
        needed.add('ToasterConfig');
        return;
      }
    }
    if (serviceName && ts.isIdentifier(node) && node.text === serviceName && !isInImport(node)) {
      edits.push({ start: node.getStart(), end: node.getEnd(), text: 'ToastService' });
      needed.add('ToastService');
    }

    ts.forEachChild(node, visit);
  };
  visit(sf);

  if (needed.has('ToastService')) result.changes.push('ToastrService → ToastService');

  // ── 3. Rewrite the import statements ─────────────────────────────────────
  const craftImport = sf.statements.find(
    (s): s is TS.ImportDeclaration => ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier) && s.moduleSpecifier.text === CRAFT,
  );
  const existing = new Set<string>();
  const craftNamed = craftImport?.importClause?.namedBindings;
  if (craftNamed && ts.isNamedImports(craftNamed)) craftNamed.elements.forEach((e) => existing.add(e.name.text));
  const toAdd = [...needed].filter((n) => !existing.has(n)).sort();

  const first = toastrImports[0];
  toastrImports.forEach((imp, i) => {
    let text = '';
    if (i === 0) {
      if (toAdd.length && !(craftNamed && ts.isNamedImports(craftNamed))) text += `import { ${toAdd.join(', ')} } from '${CRAFT}';`;
      const kept = keep.filter((k) => k !== '*');
      if (kept.length) {
        text += `${text ? '\n' : ''}// ${TODO} these ngx-toastr imports have no direct equivalent. See ${GUIDE}\nimport { ${kept.join(', ')} } from '${TOASTR}';`;
        result.remainingToastrImports.push(...kept);
        result.todos.push({ line: lineOf(first), message: `ngx-toastr imports left in place: ${kept.join(', ')}` });
      }
    }
    if (keep.includes('*') && i === 0) {
      text = imp.getText() + (text ? '\n' + text : '');
      result.remainingToastrImports.push('*');
    }
    edits.push({ start: imp.getStart(), end: removeLineEnd(imp), text: text ? text + '\n' : '' });
  });
  if (toAdd.length && craftNamed && ts.isNamedImports(craftNamed)) {
    const last = craftNamed.elements[craftNamed.elements.length - 1];
    edits.push({ start: last.getEnd(), end: last.getEnd(), text: `, ${toAdd.join(', ')}` });
  }

  // ── 4. Apply ─────────────────────────────────────────────────────────────
  for (const [pos, messages] of todoAt) {
    const lineStart = source.lastIndexOf('\n', pos - 1) + 1;
    const indent = /^[ \t]*/.exec(source.slice(lineStart))![0];
    edits.push({ start: lineStart, end: lineStart, text: messages.map((m) => `${indent}// ${TODO} ${m}\n`).join('') });
  }
  result.text = applyEdits(source, edits);
  result.changed = result.text !== source;
  result.changes = [...new Set(result.changes)];
  return result;

  // ── helpers ──────────────────────────────────────────────────────────────

  /** 'toast' if the type mentions IndividualConfig, 'global' for GlobalConfig. */
  function configScope(type: TS.TypeNode): 'toast' | 'global' | undefined {
    let found: 'toast' | 'global' | undefined;
    const walk = (n: TS.Node): void => {
      if (ts.isTypeReferenceNode(n) && ts.isIdentifier(n.typeName)) {
        if (n.typeName.text === local['IndividualConfig']) found ??= 'toast';
        if (n.typeName.text === local['GlobalConfig']) found ??= 'global';
      }
      ts.forEachChild(n, walk);
    };
    walk(type);
    return found;
  }

  function objectText(entries: string[]): string {
    return entries.length ? `{ ${entries.join(', ')} }` : '{}';
  }

  /** Options passed by reference are kept as a spread. Flags them unless this migration converted them. */
  function passThrough(expr: TS.Expression, at: TS.Node): string {
    const text = expr.getText();
    if (!convertedOptions.has(text)) {
      addTodo(at, `Options \`${text}\` are passed through as they are. Check they use ngx-toastcraft option names: ${GUIDE}`);
    }
    return `...${text}`;
  }

  function isServiceType(type: TS.TypeNode | undefined): boolean {
    return !!type && ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName) && type.typeName.text === serviceName;
  }

  function isInjectOfService(init: TS.Expression | undefined): boolean {
    return (
      !!init &&
      ts.isCallExpression(init) &&
      ts.isIdentifier(init.expression) &&
      init.expression.text === 'inject' &&
      !!init.arguments[0] &&
      ts.isIdentifier(init.arguments[0]) &&
      init.arguments[0].text === serviceName
    );
  }

  function isServiceRef(expr: TS.Expression): boolean {
    if (ts.isPropertyAccessExpression(expr) && expr.expression.kind === ts.SyntaxKind.ThisKeyword) return toastrMembers.has(expr.name.text);
    if (ts.isIdentifier(expr)) return toastrLocals.has(expr.text);
    return false;
  }

  function isCallee(node: TS.PropertyAccessExpression): boolean {
    return ts.isCallExpression(node.parent) && node.parent.expression === node;
  }

  function isInImport(node: TS.Node): boolean {
    for (let n: TS.Node | undefined = node; n; n = n.parent) if (ts.isImportDeclaration(n)) return true;
    return false;
  }

  function convertServiceCall(call: TS.CallExpression, access: TS.PropertyAccessExpression): boolean {
    const method = access.name.text;
    const target = access.expression.getText();

    if (method === 'clear' || method === 'remove') {
      const id = call.arguments[0] ? call.arguments[0].getText() : '';
      edits.push({ start: call.getStart(), end: call.getEnd(), text: `${target}.dismiss(${id})` });
      result.changes.push(`${method}() → dismiss()`);
      if (id) addTodo(call, 'Toast ids are strings in ngx-toastcraft. Check where this id comes from.');
      return true;
    }
    if (!TOAST_METHODS.has(method)) {
      addTodo(call, `\`${method}()\` has no ngx-toastcraft equivalent. See ${GUIDE}`);
      return false;
    }

    const [message, title, override, type] = call.arguments;
    const hasTitle = !!title && !isEmptyArg(title);
    const hasMessage = !!message && !isEmptyArg(message);
    const options: string[] = [];
    let newTitle: string;
    if (hasTitle) {
      newTitle = title.getText();
      if (hasMessage) options.push(`description: ${message.getText()}`);
    } else {
      newTitle = hasMessage ? message.getText() : "''";
    }
    if (override && !isEmptyArg(override)) options.push(...mapOptions(override, 'toast', call));
    if (method === 'show' && type && !isEmptyArg(type)) {
      if (ts.isStringLiteralLike(type) && type.text in SHOW_TYPES) {
        if (SHOW_TYPES[type.text] !== 'default') options.push(`type: '${SHOW_TYPES[type.text]}'`);
      } else {
        addTodo(call, `Toast type ${type.getText()} wasn't converted. Use type: 'success' | 'error' | 'warning' | 'info'.`);
      }
    }

    const args = options.length ? `${newTitle}, { ${options.join(', ')} }` : newTitle;
    edits.push({ start: call.getStart(), end: call.getEnd(), text: `${target}.${method}(${args})` });
    result.changes.push(hasTitle && hasMessage ? `${method}(message, title) → ${method}(title, { description })` : `${method}() call`);

    if (usesReturnValue(call)) {
      addTodo(call, 'This now returns a toast id (string), not an ActiveToast. Use the onClick / onDismiss options instead of onTap / onHidden.');
    }
    return true;
  }

  function usesReturnValue(call: TS.CallExpression): boolean {
    const p = call.parent;
    if (ts.isExpressionStatement(p) || ts.isVoidExpression(p)) return false;
    if (ts.isArrowFunction(p) && p.body === call) return false; // () => this.toastr.success('x')
    return true;
  }

  function isEmptyArg(arg: TS.Expression): boolean {
    return (
      (ts.isIdentifier(arg) && arg.text === 'undefined') ||
      arg.kind === ts.SyntaxKind.NullKeyword ||
      (ts.isStringLiteralLike(arg) && arg.text === '')
    );
  }

  /** Maps an ngx-toastr options object literal to ngx-toastcraft option entries. */
  function mapOptions(arg: TS.Expression | undefined, scope: 'toast' | 'global', at: TS.Node): string[] {
    if (!arg) return [];
    if (!ts.isObjectLiteralExpression(arg)) return [passThrough(arg, at)];
    const out: string[] = [];
    // html, className and classNames only exist per toast, so globally they go in toastDefaults
    const perToast: string[] = [];
    const classNames: string[] = [];
    let timeOut: string | undefined;
    let disableTimeOut: string | undefined;
    for (const prop of arg.properties) {
      if (ts.isSpreadAssignment(prop)) {
        out.push(passThrough(prop.expression, at));
        continue;
      }
      if (!ts.isPropertyAssignment(prop) && !ts.isShorthandPropertyAssignment(prop)) {
        addTodo(at, `\`${prop.getText()}\` in these options wasn't converted. Map it by hand: ${GUIDE}`);
        continue;
      }
      const key = prop.name && (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) ? prop.name.text : prop.name?.getText() ?? '';
      const value = ts.isPropertyAssignment(prop) ? prop.initializer : prop.name;
      const v = value.getText();
      switch (key) {
        case 'timeOut': timeOut = v; break;
        case 'disableTimeOut': disableTimeOut = v; break;
        case 'closeButton': out.push(`dismissible: ${v}`); break;
        case 'progressBar': out.push(`progress: ${v}`); break;
        case 'enableHtml': perToast.push(`html: ${v}`); break;
        case 'tapToDismiss': out.push(`closeOnClick: ${v}`); break;
        case 'newestOnTop':
        case 'maxOpened':
        case 'autoDismiss':
          if (scope === 'toast') {
            addTodo(at, `${key} only works in provideToastcraft(), not per toast.`);
            break;
          }
          if (key === 'newestOnTop') out.push(`newestOnTop: ${v}`);
          else if (key === 'maxOpened') out.push(`maxVisible: ${v}`);
          else if (value.kind === ts.SyntaxKind.TrueKeyword) out.push(`overflow: 'dismiss-oldest'`);
          else if (value.kind === ts.SyntaxKind.FalseKeyword) out.push(`overflow: 'queue'`);
          else addTodo(at, `autoDismiss: ${v} wasn't converted. Use overflow: 'dismiss-oldest' or 'queue'.`);
          break;
        case 'toastClass': perToast.push(`className: ${v}`); break;
        case 'titleClass': classNames.push(`title: ${v}`); break;
        case 'messageClass': classNames.push(`description: ${v}`); break;
        case 'positionClass':
          if (ts.isStringLiteralLike(value) && value.text in POSITIONS) {
            out.push(`position: '${POSITIONS[value.text]}'`);
            if (value.text.includes('full-width')) addTodo(at, `${value.text} has no full-width equivalent. Set a wider width in provideToastcraft({ width }) if you need it.`);
          } else addTodo(at, `positionClass ${v} wasn't converted. Use position: 'top-right' and similar.`);
          break;
        case 'preventDuplicates':
          addTodo(at, 'preventDuplicates has no global option. Give toasts that shouldn\'t stack the same id instead.');
          break;
        case 'toastComponent':
          addTodo(at, 'Custom toast components: use toast.component(YourComponent) and inject(ToastRef) instead.');
          break;
        case 'iconClasses':
          addTodo(at, 'iconClasses: set icon per toast, or per type with typeDefaults: { error: { icon: ... } }.');
          break;
        default:
          if (!DROPPED.has(key)) addTodo(at, `Option \`${key}\` wasn't converted. See ${GUIDE}`);
      }
    }
    if (disableTimeOut !== undefined && disableTimeOut !== 'false') {
      out.push(disableTimeOut === 'true' ? 'duration: 0' : `duration: ${disableTimeOut} ? 0 : ${timeOut ?? (scope === 'global' ? '5000' : 'undefined')}`);
    } else if (timeOut !== undefined) {
      out.push(`duration: ${timeOut}`);
    }
    if (classNames.length) perToast.push(`classNames: { ${classNames.join(', ')} }`);
    if (scope === 'toast') out.push(...perToast);
    else if (perToast.length) out.push(`toastDefaults: { ${perToast.join(', ')} }`);
    return out;
  }

  /** provideToastcraft(...) text for provideToastr(cfg) / ToastrModule.forRoot(cfg). Keeps ngx-toastr's visible defaults. */
  function providerCall(arg: TS.Expression | undefined, at: TS.Node, existing?: TS.CallExpression): string {
    const entries = mapOptions(arg, 'global', at);
    // Merge with a provideToastcraft() already there (for example from ng add). ngx-toastr's settings win.
    if (existing) {
      result.changes.push('Merged with the existing provideToastcraft()');
      const prev = existing.arguments[0];
      if (prev && ts.isObjectLiteralExpression(prev)) {
        const keys = new Set(entries.map((e) => /^([A-Za-z_$][\w$]*)\s*:/.exec(e)?.[1]));
        for (const prop of prev.properties) {
          const key = prop.name && ts.isIdentifier(prop.name) ? prop.name.text : undefined;
          if (!key || !keys.has(key)) entries.push(prop.getText());
        }
      } else if (prev) {
        entries.push(`...${prev.getText()}`);
      }
    }
    // ngx-toastr closes toasts on click and hides the close button by default; keep that.
    const defaults: string[] = [];
    if (!entries.some((e) => e.startsWith('closeOnClick:'))) defaults.push('closeOnClick: true');
    if (!entries.some((e) => e.startsWith('dismissible:'))) defaults.push('dismissible: false');
    // Before any spread, so settings in a spread object still win
    const all = entries.some((e) => e.startsWith('...')) ? [...defaults, ...entries] : [...entries, ...defaults];
    return `provideToastcraft(${objectText(all)})`;
  }

  /** A provideToastcraft(...) call in this array, if there is one. */
  function existingProvider(arr: TS.ArrayLiteralExpression): TS.CallExpression | undefined {
    const name = craftLocal('provideToastcraft');
    return arr.elements.find(
      (el): el is TS.CallExpression => ts.isCallExpression(el) && ts.isIdentifier(el.expression) && el.expression.text === name,
    );
  }

  function craftLocal(exported: string): string {
    for (const s of sf.statements) {
      if (!ts.isImportDeclaration(s) || !ts.isStringLiteral(s.moduleSpecifier) || s.moduleSpecifier.text !== CRAFT) continue;
      const named = s.importClause?.namedBindings;
      if (named && ts.isNamedImports(named)) {
        const el = named.elements.find((e) => (e.propertyName ?? e.name).text === exported);
        if (el) return el.name.text;
      }
    }
    return exported;
  }

  function addProvider(importsArray: TS.ArrayLiteralExpression, forRoot: TS.CallExpression): void {
    const objectLiteral = importsArray.parent?.parent;
    const providers =
      objectLiteral && ts.isObjectLiteralExpression(objectLiteral)
        ? objectLiteral.properties.find(
            (p): p is TS.PropertyAssignment => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 'providers',
          )
        : undefined;
    const existing = providers && ts.isArrayLiteralExpression(providers.initializer) ? existingProvider(providers.initializer) : undefined;
    const providerText = providerCall(forRoot.arguments[0], forRoot, existing);
    if (!objectLiteral || !ts.isObjectLiteralExpression(objectLiteral)) {
      addTodo(importsArray, `Add ${providerText} to your providers.`);
      return;
    }
    if (providers && ts.isArrayLiteralExpression(providers.initializer)) {
      const arr = providers.initializer;
      if (existing) {
        edits.push({ start: existing.getStart(), end: existing.getEnd(), text: providerText });
      } else if (arr.elements.length) {
        const last = arr.elements[arr.elements.length - 1];
        edits.push({ start: last.getEnd(), end: last.getEnd(), text: `, ${providerText}` });
      } else {
        edits.push({ start: arr.getStart() + 1, end: arr.getEnd() - 1, text: providerText });
      }
    } else if (providers) {
      addTodo(providers, `Add ${providerText} to these providers.`);
    } else {
      const importsProp = importsArray.parent;
      edits.push({ start: importsProp.getEnd(), end: importsProp.getEnd(), text: `,\n  providers: [${providerText}]` });
    }
  }

  function removeArrayElement(arr: TS.ArrayLiteralExpression, el: TS.Expression): void {
    const i = arr.elements.indexOf(el);
    const next = arr.elements[i + 1];
    const prev = arr.elements[i - 1];
    if (next) edits.push({ start: el.getStart(), end: next.getStart(), text: '' });
    else if (prev) edits.push({ start: prev.getEnd(), end: el.getEnd(), text: '' });
    else edits.push({ start: el.getStart(), end: arr.elements.hasTrailingComma ? source.indexOf(',', el.getEnd()) + 1 : el.getEnd(), text: '' });
  }

  function addTodo(node: TS.Node, message: string): void {
    let stmt: TS.Node = node;
    while (stmt.parent && !ts.isSourceFile(stmt.parent) && !ts.isBlock(stmt.parent) && !ts.isClassElement(stmt) && !ts.isStatement(stmt)) {
      stmt = stmt.parent;
    }
    const pos = stmt.getStart();
    const list = todoAt.get(pos) ?? [];
    if (!list.includes(message)) list.push(message);
    todoAt.set(pos, list);
    result.todos.push({ line: lineOf(stmt), message });
  }

  function lineOf(node: TS.Node): number {
    return sf.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  }

  function removeLineEnd(node: TS.Node): number {
    let end = node.getEnd();
    if (source[end] === '\r') end++;
    if (source[end] === '\n') end++;
    return end;
  }
}

/**
 * Applies edits from the end of the file backwards.
 * A replacement nested inside a larger replacement is dropped (the outer one already rewrote that text),
 * and so is an insertion strictly inside a replacement.
 */
function applyEdits(source: string, edits: Edit[]): string {
  const ranges = edits.filter((e) => e.end > e.start);
  const kept = edits.filter((e) => {
    if (e.end > e.start) {
      return !ranges.some((r) => r !== e && r.start <= e.start && e.end <= r.end && r.end - r.start > e.end - e.start);
    }
    return !ranges.some((r) => r.start < e.start && e.start < r.end);
  });
  // Later positions first. At the same position, replacements go before insertions,
  // so an insertion (like a TODO comment) ends up in front of the replaced text.
  kept.sort((a, b) => b.start - a.start || (b.end - b.start) - (a.end - a.start));
  let out = source;
  for (const e of kept) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}
