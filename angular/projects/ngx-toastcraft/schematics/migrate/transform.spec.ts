import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { migrateSource } from './transform';

const run = (src: string, file = '/src/app/x.ts') => migrateSource(ts, file, src);
const todoLines = (text: string) => text.split('\n').filter((l) => l.includes('TODO(ngx-toastcraft)')).length;

describe('migrateSource', () => {
  it('converts constructor injection and flips message and title', () => {
    const out = run(`import { Component } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

@Component({ selector: 'app-profile', template: '' })
export class Profile {
  constructor(private toastr: ToastrService) {}

  save() {
    this.toastr.success('Your profile is up to date.', 'Saved');
    this.toastr.error('Upload failed');
    this.toastr.warning('Almost full', 'Storage', { timeOut: 8000, closeButton: true, positionClass: 'toast-bottom-right' });
    this.toastr.info('Just a message', '');
    this.toastr.info(undefined, 'Title only');
  }
}
`);
    expect(out.text).toBe(`import { Component } from '@angular/core';
import { ToastService } from 'ngx-toastcraft';

@Component({ selector: 'app-profile', template: '' })
export class Profile {
  constructor(private toastr: ToastService) {}

  save() {
    this.toastr.success('Saved', { description: 'Your profile is up to date.' });
    this.toastr.error('Upload failed');
    this.toastr.warning('Storage', { description: 'Almost full', dismissible: true, position: 'bottom-right', duration: 8000 });
    this.toastr.info('Just a message');
    this.toastr.info('Title only');
  }
}
`);
    expect(out.todos).toEqual([]);
    expect(out.remainingToastrImports).toEqual([]);
  });

  it('handles inject(), aliased imports and show() with a type', () => {
    const out = run(`import { inject } from '@angular/core';
import { ToastrService as Toasts } from 'ngx-toastr';

export class Notifier {
  private notify = inject(Toasts);
  ping(msg: string, title: string) {
    this.notify.show(msg, title, {}, 'toast-error');
    this.notify.show(msg);
  }
}
`);
    expect(out.text).toContain(`import { ToastService } from 'ngx-toastcraft';`);
    expect(out.text).toContain('private notify = inject(ToastService);');
    expect(out.text).toContain(`this.notify.show(title, { description: msg, type: 'error' });`);
    expect(out.text).toContain('this.notify.show(msg);');
    expect(out.text).not.toContain('ngx-toastr');
  });

  it('handles a local variable holding the service', () => {
    const out = run(`import { inject } from '@angular/core';
import { ToastrService } from 'ngx-toastr';

export function notifySaved() {
  const toastr = inject(ToastrService);
  toastr.success('Done', 'Saved');
}
`);
    expect(out.text).toContain(`toastr.success('Saved', { description: 'Done' });`);
  });

  it('turns clear() and remove() into dismiss()', () => {
    const out = run(`import { ToastrService } from 'ngx-toastr';
export class A {
  constructor(public toastr: ToastrService) {}
  reset() {
    this.toastr.clear();
    this.toastr.remove(this.lastId);
  }
}
`);
    expect(out.text).toContain('this.toastr.dismiss();');
    expect(out.text).toContain('this.toastr.dismiss(this.lastId);');
    expect(out.todos.map((t) => t.message)).toEqual(['Toast ids are strings in ngx-toastcraft. Check where this id comes from.']);
  });

  it('flags things it cannot convert safely, with a TODO comment above the line', () => {
    const out = run(`import { ToastrService, ActiveToast } from 'ngx-toastr';
export class A {
  constructor(private toastr: ToastrService) {}
  go(opts: object) {
    const ref: ActiveToast<unknown> = this.toastr.success('m', 't');
    this.toastr.error('m', 't', opts);
    console.log(this.toastr.toastrConfig);
  }
}
`);
    expect(out.text).toContain(`const ref: ActiveToast<unknown> = this.toastr.success('t', { description: 'm' });`);
    expect(out.text).toContain(`this.toastr.error('t', { description: 'm', ...opts });`);
    expect(out.text).toMatch(/\/\/ TODO\(ngx-toastcraft\): This now returns a toast id \(string\)[^\n]*\n    const ref/);
    expect(out.text).toMatch(/\/\/ TODO\(ngx-toastcraft\): Options `opts` are passed through as they are[^\n]*\n    this\.toastr\.error/);
    expect(out.text).toMatch(/\/\/ TODO\(ngx-toastcraft\): `this\.toastr\.toastrConfig` has no ngx-toastcraft equivalent/);
    // ActiveToast has no equivalent, so its import stays on ngx-toastr with a TODO
    expect(out.text).toContain(`import { ActiveToast } from 'ngx-toastr';`);
    expect(out.remainingToastrImports).toEqual(['ActiveToast']);
    expect(out.todos.length).toBe(4);
  });

  it('converts provideToastr() and keeps ngx-toastr click-to-close and no close button', () => {
    const out = run(`import { ApplicationConfig } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideToastr } from 'ngx-toastr';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAnimations(),
    provideToastr({ timeOut: 5000, positionClass: 'toast-bottom-right', progressBar: true, preventDuplicates: true, extendedTimeOut: 1000 }),
  ],
};
`);
    expect(out.text).toContain(`import { provideToastcraft } from 'ngx-toastcraft';`);
    expect(out.text).toContain(
      `provideToastcraft({ position: 'bottom-right', progress: true, duration: 5000, closeOnClick: true, dismissible: false }),`,
    );
    expect(out.text).toContain('provideAnimations(),');
    expect(out.todos.map((t) => t.message)).toEqual([
      "preventDuplicates has no global option. Give toasts that shouldn't stack the same id instead.",
    ]);
  });

  it('respects explicit tapToDismiss and closeButton settings', () => {
    const out = run(`import { provideToastr } from 'ngx-toastr';
export const p = [provideToastr({ tapToDismiss: false, closeButton: true, disableTimeOut: true })];
export const q = [provideToastr()];
`);
    expect(out.text).toContain('provideToastcraft({ closeOnClick: false, dismissible: true, duration: 0 })');
    expect(out.text).toContain('provideToastcraft({ closeOnClick: true, dismissible: false })');
  });

  it('puts per-toast-only options in toastDefaults when they are set globally', () => {
    const out = run(`import { provideToastr } from 'ngx-toastr';
export const p = [provideToastr({ enableHtml: true, toastClass: 'my-toast', titleClass: 't', messageClass: 'm', autoDismiss: false, newestOnTop: false })];
`);
    expect(out.text).toContain(
      "provideToastcraft({ overflow: 'queue', newestOnTop: false, toastDefaults: { html: true, className: 'my-toast', classNames: { title: 't', description: 'm' } }, closeOnClick: true, dismissible: false })",
    );
    expect(out.todos).toEqual([]);
  });

  it('keeps per-toast classes on the toast, and flags global-only options there', () => {
    const out = run(`import { ToastrService } from 'ngx-toastr';
export class A {
  constructor(private toastr: ToastrService) {}
  go() {
    this.toastr.info('m', 't', { enableHtml: true, messageClass: 'big', maxOpened: 2 });
  }
}
`);
    expect(out.text).toContain(`this.toastr.info('t', { description: 'm', html: true, classNames: { description: 'big' } });`);
    expect(out.todos.map((t) => t.message)).toEqual(['maxOpened only works in provideToastcraft(), not per toast.']);
  });

  it('converts typed options objects and keeps options passed by reference', () => {
    const out = run(`import { GlobalConfig, IndividualConfig, ToastrService, provideToastr } from 'ngx-toastr';
const sticky: Partial<IndividualConfig> = { disableTimeOut: true, closeButton: true };
const cfg: Partial<GlobalConfig> = { positionClass: 'toast-top-left', maxOpened: 2 };
export const providers = [provideToastr(cfg)];
export class A {
  private base: Partial<IndividualConfig> = { progressBar: true };
  constructor(private toastr: ToastrService) {}
  go(extra: object) {
    this.toastr.error('m', 't', sticky);
    this.toastr.info('m', 't', { ...this.base, timeOut: 1 });
    this.toastr.warning('m', 't', extra);
  }
}
`);
    expect(out.text).toContain('const sticky: Partial<ToastOptions> = { dismissible: true, duration: 0 };');
    expect(out.text).toContain(`const cfg: Partial<ToasterConfig> = { position: 'top-left', maxVisible: 2 };`);
    expect(out.text).toContain('private base: Partial<ToastOptions> = { progress: true };');
    // defaults first, so the spread config still wins
    expect(out.text).toContain('provideToastcraft({ closeOnClick: true, dismissible: false, ...cfg })');
    expect(out.text).toContain(`this.toastr.error('t', { description: 'm', ...sticky });`);
    expect(out.text).toContain(`this.toastr.info('t', { description: 'm', ...this.base, duration: 1 });`);
    expect(out.text).toContain(`this.toastr.warning('t', { description: 'm', ...extra });`);
    // only the object the migration didn't convert is flagged
    expect(out.todos.map((t) => t.message)).toEqual([
      expect.stringMatching(/^Options `extra` are passed through as they are/),
    ]);
  });

  it('merges with a provideToastcraft() that ng add already created, so there is only one', () => {
    const out = run(`import { ApplicationConfig } from '@angular/core';
import { provideToastr } from 'ngx-toastr';
import { provideToastcraft } from 'ngx-toastcraft';

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes), provideToastr({ positionClass: 'toast-bottom-left' }), provideToastcraft({ design: 'glass', position: 'top-right' })],
};
`);
    expect(out.text).toContain(
      `providers: [provideRouter(routes), provideToastcraft({ position: 'bottom-left', design: 'glass', closeOnClick: true, dismissible: false })],`,
    );
    expect(out.text.match(/provideToastcraft\(/g)?.length).toBe(1);
    expect(out.text.match(/from 'ngx-toastcraft'/g)?.length).toBe(1);
    expect(out.todos).toEqual([]);
  });

  it('merges ToastrModule.forRoot() into an existing provideToastcraft() in an NgModule', () => {
    const out = run(`import { NgModule } from '@angular/core';
import { ToastrModule } from 'ngx-toastr';
import { provideToastcraft } from 'ngx-toastcraft';

@NgModule({
  imports: [BrowserModule, ToastrModule.forRoot({ timeOut: 3000 })],
  providers: [AuthService, provideToastcraft()],
})
export class AppModule {}
`);
    expect(out.text).toContain('imports: [BrowserModule],');
    expect(out.text).toContain('providers: [AuthService, provideToastcraft({ duration: 3000, closeOnClick: true, dismissible: false })],');
    expect(out.text.match(/provideToastcraft\(/g)?.length).toBe(1);
  });

  it('moves ToastrModule.forRoot() from imports to providers in an NgModule', () => {
    const out = run(`import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { ToastrModule } from 'ngx-toastr';

@NgModule({
  declarations: [App],
  imports: [BrowserModule, BrowserAnimationsModule, ToastrModule.forRoot({ timeOut: 3000, maxOpened: 3, autoDismiss: true })],
  bootstrap: [App],
})
export class AppModule {}
`);
    expect(out.text).toContain('imports: [BrowserModule, BrowserAnimationsModule],');
    expect(out.text).toContain(
      `providers: [provideToastcraft({ maxVisible: 3, overflow: 'dismiss-oldest', duration: 3000, closeOnClick: true, dismissible: false })]`,
    );
    expect(out.text).toContain(`import { provideToastcraft } from 'ngx-toastcraft';`);
    expect(out.text).not.toContain('ngx-toastr');
  });

  it('adds to an existing providers array and removes ToastrModule from feature modules', () => {
    const out = run(`import { NgModule } from '@angular/core';
import { ToastrModule } from 'ngx-toastr';

@NgModule({
  imports: [ToastrModule.forRoot(), SharedModule],
  providers: [AuthService],
})
export class AppModule {}

@NgModule({ imports: [CommonModule, ToastrModule] })
export class FeatureModule {}
`);
    expect(out.text).toContain('imports: [SharedModule],');
    expect(out.text).toContain('providers: [AuthService, provideToastcraft({ closeOnClick: true, dismissible: false })],');
    expect(out.text).toContain('@NgModule({ imports: [CommonModule] })');
  });

  it('renames the service in tests and option types', () => {
    const out = run(
      `import { TestBed } from '@angular/core/testing';
import { IndividualConfig, ToastrService } from 'ngx-toastr';

const opts: Partial<IndividualConfig> = {};
TestBed.configureTestingModule({ providers: [{ provide: ToastrService, useValue: { success: () => {} } }] });
`,
      '/src/app/x.spec.ts',
    );
    expect(out.text).toContain(`import { ToastOptions, ToastService } from 'ngx-toastcraft';`);
    expect(out.text).toContain('const opts: Partial<ToastOptions> = {};');
    expect(out.text).toContain('{ provide: ToastService, useValue:');
  });

  it('adds to an existing ngx-toastcraft import instead of duplicating it', () => {
    const out = run(`import { ToastRef } from 'ngx-toastcraft';
import { ToastrService } from 'ngx-toastr';
export class A { constructor(private toastr: ToastrService, private ref: ToastRef) {} }
`);
    expect(out.text).toContain(`import { ToastRef, ToastService } from 'ngx-toastcraft';`);
    expect(out.text.match(/from 'ngx-toastcraft'/g)?.length).toBe(1);
  });

  it('does nothing to files without ngx-toastr, and nothing the second time', () => {
    const plain = `export const x = 1;\n`;
    expect(run(plain).changed).toBe(false);
    const first = run(`import { ToastrService } from 'ngx-toastr';
export class A { constructor(private t: ToastrService) {} go() { this.t.success('m', 't'); } }
`);
    expect(first.changed).toBe(true);
    const second = run(first.text);
    expect(second.changed).toBe(false);
    expect(second.text).toBe(first.text);
  });

  it('leaves calls on other objects alone', () => {
    const out = run(`import { ToastrService } from 'ngx-toastr';
export class A {
  constructor(private toastr: ToastrService, private logger: Logger) {}
  go() { this.logger.success('m', 't'); this.toastr.success('m', 't'); }
}
`);
    expect(out.text).toContain(`this.logger.success('m', 't');`);
    expect(out.text).toContain(`this.toastr.success('t', { description: 'm' });`);
    expect(todoLines(out.text)).toBe(0);
  });
});
