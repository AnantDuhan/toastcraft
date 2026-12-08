// axe-core (WCAG 2.2 A and AA, plus best practices) on every design x light/dark x toast type,
// each toast with a title, description, two action buttons and a close button.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const bundle = fs.readFileSync(process.argv[2] || path.join(__dirname, '../../dist/toastcraft.global.js'), 'utf8');
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const TYPES = ['default', 'success', 'error', 'warning', 'info', 'loading'];

(async () => {
  const browser = await chromium.launch();
  const results = [];
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1600 } });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme });
    await page.setContent(
      `<!doctype html><html lang="en"><head><title>audit</title></head><body style="margin:0;background:${theme === 'dark' ? '#121212' : '#ffffff'};color:${theme === 'dark' ? '#eee' : '#111'}"><main><h1>Page</h1></main></body></html>`,
    );
    await page.addScriptTag({ content: bundle });
    await page.addScriptTag({ content: axe });
    const designs = await page.evaluate(() => Toastcraft.listDesigns());
    for (const design of designs) {
      await page.evaluate(
        ({ design, theme, TYPES }) => {
          const t = Toastcraft.toast;
          t.dismiss();
          t.configure({ design, theme, maxVisible: 0, position: 'top-right', duration: 0, dismissible: true, progress: true });
          for (const type of TYPES) {
            t(`${type} title`, {
              type,
              description: `A description for the ${type} toast.`,
              actions: [{ label: 'Undo' }, { label: 'Dismiss', variant: 'secondary' }],
            });
          }
        },
        { design, theme, TYPES },
      );
      await page.waitForTimeout(700);
      const count = await page.$$eval('.tc-toast', (e) => e.length);
      if (count !== TYPES.length) throw new Error(`${design}/${theme}: expected ${TYPES.length} toasts, got ${count}`);
      const r = await page.evaluate(async (TAGS) => {
        const res = await axe.run(document.querySelectorAll('.tc-region'), { runOnly: { type: 'tag', values: TAGS } });
        return {
          violations: res.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            help: v.help,
            nodes: v.nodes.map((n) => ({ target: n.target.join(' '), summary: n.failureSummary, data: n.any.concat(n.all).map((c) => c.data).filter(Boolean)[0] })),
          })),
          incomplete: res.incomplete.map((v) => ({ id: v.id, count: v.nodes.length })),
          passes: res.passes.length,
        };
      }, TAGS);
      results.push({ design, theme, ...r });
      const n = r.violations.reduce((a, v) => a + v.nodes.length, 0);
      console.error(`${theme.padEnd(5)} ${design.padEnd(11)} violations=${r.violations.map((v) => `${v.id}x${v.nodes.length}`).join(',') || 0} incomplete=${r.incomplete.map((v) => `${v.id}x${v.count}`).join(',') || 0}`);
    }
    await page.close();
  }
  await browser.close();
  fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'results/axe.json'), JSON.stringify(results, null, 2) + '\n');
  const failing = results.reduce((n, r) => n + r.violations.reduce((m, v) => m + v.nodes.length, 0), 0);
  console.log(`axe: ${results.length} design/theme combinations, ${failing} violations`);
  process.exitCode = failing ? 1 : 0;
})();
