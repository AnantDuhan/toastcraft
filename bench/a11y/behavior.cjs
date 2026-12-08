// Keyboard, focus, announcements and reduced motion in a real browser (Chromium), with real key presses.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setContent('<!doctype html><html lang="en"><body><main><h1>App</h1><button id="delete">Delete message</button><input id="search" aria-label="Search"></main></body></html>');
  await page.addScriptTag({ content: fs.readFileSync(process.argv[2] || path.join(__dirname, '../../dist/toastcraft.global.js'), 'utf8') });
  const cdp = await page.context().newCDPSession(page);
  const liveText = () =>
    page.evaluate(() => [...document.querySelectorAll('.tc-announcer [aria-live]')].map((r) => `${r.getAttribute('aria-live')}:${r.textContent}`).join(' | '));

  // 1. The first toast on the page is announced, from a live region that existed before the text
  await page.evaluate(() => {
    window.__liveBefore = null;
    const mo = new MutationObserver(() => {
      const r = document.querySelector('.tc-announcer [aria-live="polite"]');
      if (r && window.__liveBefore === null) window.__liveBefore = r.textContent;
    });
    mo.observe(document.body, { childList: true, subtree: true });
    Toastcraft.toast.success('Saved', { description: 'Your profile is up to date.' });
  });
  check('live region exists and is empty when the first toast appears', (await page.evaluate(() => window.__liveBefore)) === '');
  await page.waitForTimeout(250);
  check('first toast text lands in the polite live region', (await liveText()).includes('polite:Saved. Your profile is up to date.'), await liveText());
  // What Chromium exposes: the live region node in the accessibility tree
  const tree = (await cdp.send('Accessibility.getFullAXTree')).nodes;
  const liveNodes = tree.filter((n) => (n.properties || []).some((p) => p.name === 'live' && p.value.value !== 'off'));
  check('accessibility tree has the polite and assertive live regions', liveNodes.some((n) => (n.properties || []).find((p) => p.name === 'live')?.value.value === 'assertive') && liveNodes.length >= 2, `${liveNodes.length} live nodes`);
  const toastNode = tree.find((n) => n.role?.value === 'status' || n.role?.value === 'alert');
  check('visible toast is not itself a live region (no double reading)', !toastNode);

  await page.evaluate(() => Toastcraft.toast.error('Upload failed'));
  await page.waitForTimeout(250);
  check('errors go to the assertive live region', (await liveText()).includes('assertive:Upload failed'), await liveText());
  await page.evaluate(() => Toastcraft.toast.dismiss());
  await page.waitForTimeout(600);

  // 2. Keyboard: reach a toast with Alt+T, act on it, focus comes back
  await page.focus('#delete');
  await page.evaluate(() => Toastcraft.toast('Message deleted', { duration: 4000, actions: [{ label: 'Undo' }, { label: 'Keep', variant: 'secondary' }] }));
  await page.waitForTimeout(100);
  await page.keyboard.press('Alt+KeyT');
  check('Alt+T moves focus to the newest toast\'s first button', (await page.evaluate(() => document.activeElement?.textContent)) === 'Undo');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check('focused button shows a visible focus outline', outline !== 'none', outline);
  check('toast timer pauses while focused', await page.evaluate(() => document.querySelector('.tc-toast').hasAttribute('data-paused')));
  await page.waitForTimeout(4500);
  check('paused toast stays past its duration', (await page.$$('.tc-toast')).length === 1);
  await page.keyboard.press('Tab');
  check('Tab moves to the next button in the toast', (await page.evaluate(() => document.activeElement?.textContent)) === 'Keep');
  await page.keyboard.press('Tab');
  check('Tab reaches the close button', (await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))) === 'Dismiss notification');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(50);
  check('Enter on Undo closes the toast and returns focus to the page', (await page.evaluate(() => document.activeElement?.id)) === 'delete');
  await page.waitForTimeout(600);

  await page.evaluate(() => Toastcraft.toast('Saved draft', { actions: [{ label: 'Open' }] }));
  await page.keyboard.press('Alt+KeyT');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(50);
  check('Escape closes the focused toast and returns focus', (await page.evaluate(() => document.activeElement?.id)) === 'delete');
  await page.waitForTimeout(600);

  // 3. Typing in a field never triggers the shortcut by accident
  await page.evaluate(() => Toastcraft.toast('Background sync', { actions: [{ label: 'View' }] }));
  await page.focus('#search');
  await page.keyboard.type('tttT');
  check('typing "t" in an input keeps focus in the input', (await page.evaluate(() => document.activeElement?.id)) === 'search');
  await page.evaluate(() => Toastcraft.toast.dismiss());
  await page.waitForTimeout(600);

  // 4. Promise toast: focus survives the loading -> success update, and the result is announced
  await page.evaluate(() => {
    window.__done = null;
    Toastcraft.toast.promise(new Promise((r) => (window.__done = r)), { loading: 'Uploading…', success: 'Uploaded', error: 'Failed' }, { actions: [{ label: 'Cancel', dismiss: false }] });
  });
  await page.keyboard.press('Alt+KeyT');
  await page.evaluate(() => window.__done('ok'));
  await page.waitForTimeout(250);
  const focused = await page.evaluate(() => document.activeElement?.closest('.tc-toast') !== null);
  check('focus stays in the toast when it updates', focused);
  check('update is announced', (await liveText()).includes('Uploaded'), await liveText());
  await page.evaluate(() => Toastcraft.toast.dismiss());
  await page.waitForTimeout(600);

  // 5. Reduced motion
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => Toastcraft.toast('Calm'));
  await page.waitForTimeout(50);
  const motion = await page.evaluate(() => {
    const t = document.querySelector('.tc-toast');
    const item = t.closest('.tc-item');
    const d = (s) => s.split(',').map((x) => parseFloat(x) * (x.includes('ms') ? 1 : 1000));
    const all = [getComputedStyle(t), getComputedStyle(item)].flatMap((c) => [...d(c.transitionDuration), ...d(c.animationDuration)]);
    return Math.max(...all);
  });
  check('with reduced motion, toasts have no movement animation (<= 10ms)', motion <= 10, `${motion}ms`);

  await browser.close();
  fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'results/behavior.json'), JSON.stringify(checks, null, 2) + '\n');
  console.log(`behavior: ${checks.filter((c) => c.ok).length} of ${checks.length} checks pass`);
  process.exit(checks.every((c) => c.ok) ? 0 : 1);
})();
