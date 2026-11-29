import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createToaster, listDesigns, registerDesign, type ToastApi } from '../src';

let toast: ToastApi;
const q = (s: string) => document.querySelectorAll<HTMLElement>(s);

beforeEach(() => {
  vi.useFakeTimers();
  toast = createToaster({ animation: 'none' });
});
afterEach(() => {
  toast.toaster.destroy();
  vi.useRealTimers();
});

describe('toastcraft', () => {
  it('ships at least 10 designs', () => {
    expect(listDesigns().length).toBeGreaterThanOrEqual(10);
  });

  it('renders title, description, type and design', () => {
    toast.success('Saved', { description: 'All changes stored', design: 'neon' });
    const t = q('.tc-toast')[0];
    expect(t.dataset.type).toBe('success');
    expect(t.dataset.design).toBe('neon');
    expect(t.querySelector('.tc-title')!.textContent).toBe('Saved');
    expect(t.querySelector('.tc-desc')!.textContent).toBe('All changes stored');
    expect(t.getAttribute('role')).toBe('status');
  });

  it('escapes text unless html is enabled', () => {
    toast('<b>x</b>');
    expect(q('.tc-title')[0].innerHTML).toBe('&lt;b&gt;x&lt;/b&gt;');
    toast('<b>y</b>', { html: true });
    expect(q('.tc-title b').length).toBe(1);
  });

  it('auto-dismisses after duration and pauses on hover', () => {
    toast('Hi', { duration: 1000 });
    const t = q('.tc-toast')[0];
    vi.advanceTimersByTime(500);
    t.dispatchEvent(new Event('mouseenter'));
    vi.advanceTimersByTime(5000);
    expect(t.closest('.tc-item')!.getAttribute('data-state')).toBe('visible');
    t.dispatchEvent(new Event('mouseleave'));
    vi.advanceTimersByTime(499);
    expect(t.closest('.tc-item')!.getAttribute('data-state')).toBe('visible');
    vi.advanceTimersByTime(2);
    expect(t.closest('.tc-item')!.getAttribute('data-state')).toBe('leave');
  });

  it('updates an existing toast when reusing an id', () => {
    toast('One', { id: 'job' });
    toast('Two', { id: 'job' });
    expect(q('.tc-toast').length).toBe(1);
    expect(q('.tc-title')[0].textContent).toBe('Two');
  });

  it('respects maxVisible with dismiss-oldest', () => {
    toast.configure({ maxVisible: 2 });
    toast('a'); toast('b'); toast('c');
    expect(q('.tc-item[data-state="visible"]').length).toBe(2);
  });

  it('queues overflow when configured', () => {
    toast.configure({ maxVisible: 1, overflow: 'queue' });
    toast('a', { duration: 100 });
    toast('b');
    expect(q('.tc-toast').length).toBe(1);
    vi.advanceTimersByTime(200);
    expect(q('.tc-title')[0].textContent).toBe('b');
  });

  it('handles promises', async () => {
    const p = toast.promise(Promise.resolve(42), {
      loading: 'Uploading',
      success: (n) => `Done: ${n}`,
      error: 'Failed',
    });
    expect(q('.tc-toast')[0].dataset.type).toBe('loading');
    await p;
    await Promise.resolve();
    expect(q('.tc-toast')[0].dataset.type).toBe('success');
    expect(q('.tc-title')[0].textContent).toBe('Done: 42');
  });

  it('runs actions and dismisses', () => {
    const onClick = vi.fn();
    const onDismiss = vi.fn();
    toast('Deleted', { actions: [{ label: 'Undo', onClick }], onDismiss });
    q('.tc-action')[0].click();
    expect(onClick).toHaveBeenCalled();
    expect(onDismiss).toHaveBeenCalledWith(expect.anything(), 'action');
  });

  it('applies per-type defaults and global colors', () => {
    toast.configure({ typeDefaults: { error: { design: 'brutalist' } }, colors: { error: 'rgb(1, 2, 3)' } });
    toast.error('Nope');
    expect(q('.tc-toast')[0].dataset.design).toBe('brutalist');
    expect(q('.tc-toast')[0].getAttribute('role')).toBe('alert');
    expect(q('.tc-region')[0].style.getPropertyValue('--tc-c-error')).toBe('rgb(1, 2, 3)');
  });

  it('supports custom render with cleanup', () => {
    const cleanup = vi.fn();
    const id = toast.custom((el) => {
      el.innerHTML = '<p class="mine">custom</p>';
      return cleanup;
    });
    expect(q('.mine').length).toBe(1);
    toast.dismiss(id);
    expect(cleanup).toHaveBeenCalled();
  });

  it('registers custom designs', () => {
    registerDesign('sunset', '& { --tc-bg: orange; }');
    expect(listDesigns()).toContain('sunset');
    toast('x', { design: 'sunset' });
    expect(document.getElementById('toastcraft-styles')!.textContent).toContain('[data-design="sunset"]');
  });

  it('rejects invalid custom design names', () => {
    expect(() =>
      registerDesign('bad;body{display:none}', '.tc-item {}')
    ).toThrow('Invalid design name');

    expect(() =>
      registerDesign('bad selector', '.tc-item {}')
    ).toThrow('Invalid design name');
  });

  it('escapes HTML by default', () => {
    const toaster = createToaster();

    toaster.success('<img src=x onerror=alert(1)>');

    const item = document.querySelector('.tc-item');

    expect(item?.querySelector('img')).toBeNull();
    expect(item?.textContent).toContain('<img src=x onerror=alert(1)>');
    toaster.toaster.destroy();
  });

  describe('stacked mode', () => {
    it('keeps the newest toast at the edge with depth indices', () => {
      toast.configure({ stacked: true, newestOnTop: false });
      toast('one'); toast('two'); toast('three'); toast('four');
      const items = [...q('.tc-item')];
      expect(items[0].querySelector('.tc-title')!.textContent).toBe('four');
      expect(items.map((el) => el.dataset.stackI)).toEqual(['0', '1', '2', '3']);
      expect(items[3].hasAttribute('data-stack-hidden')).toBe(true);
      expect(items[1].style.getPropertyValue('--tc-h')).toMatch(/px$/);
    });

    it('re-indexes the stack when a toast is dismissed', () => {
      toast.configure({ stacked: true });
      const a = toast('a'); toast('b');
      toast.dismiss(toast('c'));
      const live = [...q('.tc-item:not([data-state="leave"])')];
      expect(live.map((el) => el.dataset.stackI)).toEqual(['0', '1']);
      expect(toast.isActive(a)).toBe(true);
    });

    it('pauses every toast in the stack while it is hovered', () => {
      toast.configure({ stacked: true });
      toast('back', { duration: 1000 });
      toast('front', { duration: 1000 });
      const region = q('.tc-region')[0];
      q('.tc-toast')[0].dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
      vi.advanceTimersByTime(5000);
      expect(q('.tc-item[data-state="visible"]').length).toBe(2);
      region.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
      vi.advanceTimersByTime(1001);
      expect(q('.tc-item[data-state="visible"]').length).toBe(0);
    });
  });

  describe('custom content across updates', () => {
    const mountInput = () => {
      const calls = { render: 0, cleanup: 0 };
      const render = (el: HTMLElement) => {
        calls.render++;
        el.innerHTML = '<input class="field">';
        return () => { calls.cleanup++; };
      };
      return { calls, render };
    };

    it('keeps the content, typed input and focus when the toast is updated', () => {
      const { calls, render } = mountInput();
      const id = toast.custom(render, { duration: 0 });
      const input = q('.field')[0] as HTMLInputElement;
      input.value = 'half-typed';
      input.focus();
      toast.update(id, { type: 'success', title: 'Saved' });
      expect(calls).toEqual({ render: 1, cleanup: 0 });
      expect(q('.field')[0]).toBe(input);
      expect(input.value).toBe('half-typed');
      expect(document.activeElement).toBe(input);
      expect(q('.tc-toast')[0].dataset.type).toBe('success');
    });

    it('keeps the content when the global configuration changes', () => {
      const { calls, render } = mountInput();
      toast.custom(render, { duration: 0 });
      toast.configure({ labels: { default: 'Heads up' } });
      expect(calls).toEqual({ render: 1, cleanup: 0 });
      expect(q('.field').length).toBe(1);
    });

    it('does not duplicate actions when a custom toast is updated', () => {
      const { render } = mountInput();
      const id = toast.custom(render, { duration: 0, actions: [{ label: 'Undo' }] });
      toast.update(id, { title: 'x' });
      toast.update(id, { actions: [{ label: 'Undo' }, { label: 'View' }] });
      expect([...q('.tc-action')].map((b) => b.textContent)).toEqual(['Undo', 'View']);
    });

    it('remounts when a different render function is passed', () => {
      const first = mountInput();
      const second = mountInput();
      const id = toast.custom(first.render, { duration: 0 });
      toast.update(id, { render: second.render });
      expect(first.calls).toEqual({ render: 1, cleanup: 1 });
      expect(second.calls).toEqual({ render: 1, cleanup: 0 });
    });

    it('replace() drops the custom content and shows a plain toast', () => {
      const { calls, render } = mountInput();
      const id = toast.custom(render, { duration: 0 });
      toast.replace(id, { type: 'success', title: 'Joined the board' });
      expect(calls.cleanup).toBe(1);
      expect(q('.field').length).toBe(0);
      expect(q('.tc-title')[0].textContent).toBe('Joined the board');
    });

    it('lets custom content replace its own toast through the context', () => {
      toast.custom((el, ctx) => {
        const btn = document.createElement('button');
        btn.className = 'accept';
        btn.onclick = () => ctx.replace({ type: 'success', title: 'Accepted' });
        el.appendChild(btn);
      }, { duration: 0 });
      (q('.accept')[0] as HTMLButtonElement).click();
      expect(q('.tc-title')[0].textContent).toBe('Accepted');
      expect(q('.accept').length).toBe(0);
    });
  });
});
