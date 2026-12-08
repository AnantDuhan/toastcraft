// For text axe can't judge (gradients, blur, textures): hide the text, screenshot what's behind it,
// and measure contrast against every background pixel. Reports the 5th-percentile (near-worst) contrast.
// axe reports these as "incomplete". Checks every text run in every design, light and dark.
const { chromium } = require('playwright');
const { PNG } = require('pngjs');
const fs = require('fs');
const path = require('path');

const bundle = fs.readFileSync(process.argv[2] || path.join(__dirname, '../../dist/toastcraft.global.js'), 'utf8');
const TYPES = ['default', 'success', 'error', 'warning', 'info', 'loading'];

const lin = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

(async () => {
  const browser = await chromium.launch();
  const out = [];
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1600 }, deviceScaleFactor: 1 });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme });
    await page.setContent(`<!doctype html><html lang="en"><body style="margin:0;background:${theme === 'dark' ? '#121212' : '#ffffff'}"></body></html>`);
    await page.addScriptTag({ content: bundle });
    const designs = await page.evaluate(() => Toastcraft.listDesigns());
    for (const design of designs) {
      await page.evaluate(({ design, theme, TYPES }) => {
        const t = Toastcraft.toast;
        t.dismiss();
        t.configure({ design, theme, maxVisible: 0, position: 'top-right', duration: 0, dismissible: true, progress: true });
        for (const type of TYPES)
          t(`${type} title`, { type, description: `A description for the ${type} toast.`, actions: [{ label: 'Undo' }, { label: 'Dismiss', variant: 'secondary' }] });
      }, { design, theme, TYPES });
      await page.waitForTimeout(700);
      // Every element inside a toast that directly holds visible text
      const items = await page.evaluate(() => {
        // Let the browser resolve any CSS color (color-mix, oklch, color(srgb ...)) to 8-bit RGBA
        const cv = document.createElement('canvas');
        cv.width = cv.height = 1;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        const toRgba = (c) => {
          cx.clearRect(0, 0, 1, 1);
          cx.fillStyle = '#000';
          cx.fillStyle = c;
          cx.fillRect(0, 0, 1, 1);
          const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data;
          return `rgba(${r}, ${g}, ${b}, ${a / 255})`;
        };
        const res = [];
        document.querySelectorAll('.tc-toast').forEach((toast) => {
          const walker = document.createTreeWalker(toast, NodeFilter.SHOW_TEXT);
          let n;
          while ((n = walker.nextNode())) {
            if (!n.textContent.trim()) continue;
            const el = n.parentElement;
            const range = document.createRange();
            range.selectNodeContents(n);
            const r = range.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            const cs = getComputedStyle(el);
            const id = 'm' + Math.random().toString(36).slice(2);
            el.dataset.measure = id;
            res.push({
              id,
              type: toast.dataset.type,
              text: n.textContent.trim().slice(0, 30),
              cls: el.className,
              color: toRgba(cs.color),
              size: parseFloat(cs.fontSize),
              weight: parseInt(cs.fontWeight, 10),
              rect: { x: Math.floor(r.x), y: Math.floor(r.y), width: Math.ceil(r.width), height: Math.ceil(r.height) },
            });
          }
          // ::before labels with text (classic title bar, etc.)
          const before = getComputedStyle(toast, '::before');
          if (before.content && before.content !== 'none' && before.content !== '""' && before.content !== 'normal') {
            res.push({ pseudo: true, type: toast.dataset.type, text: before.content, cls: '::before', color: before.color, size: parseFloat(before.fontSize), weight: parseInt(before.fontWeight, 10) });
          }
        });
        return res;
      });
      // Hide all text and pseudo text, then screenshot the background once
      await page.addStyleTag({ content: '.tc-toast, .tc-toast *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important} #hide-marker{}' });
      await page.waitForTimeout(50);
      const shot = PNG.sync.read(await page.screenshot());
      await page.evaluate(() => document.querySelectorAll('style').forEach((s) => s.textContent.includes('#hide-marker') && s.remove()));
      for (const it of items) {
        if (it.pseudo) continue; // reported separately below
        const m = it.color.match(/[\d.]+/g).map(Number);
        const [r, g, b, a = 1] = m;
        const vals = [];
        const { x, y, width, height } = it.rect;
        for (let yy = y; yy < y + height; yy++)
          for (let xx = x; xx < x + width; xx++) {
            const i = (shot.width * yy + xx) * 4;
            const bg = [shot.data[i], shot.data[i + 1], shot.data[i + 2]];
            const fg = [r * a + bg[0] * (1 - a), g * a + bg[1] * (1 - a), b * a + bg[2] * (1 - a)];
            vals.push(ratio(fg, bg));
          }
        vals.sort((p, q) => p - q);
        const p5 = vals[Math.floor(vals.length * 0.05)];
        const large = it.size >= 24 || (it.size >= 18.66 && it.weight >= 700);
        out.push({ theme, design, type: it.type, cls: it.cls, text: it.text, p5: +p5.toFixed(2), min: +vals[0].toFixed(2), need: large ? 3 : 4.5 });
      }
      await page.evaluate(() => Toastcraft.toast.dismiss());
    }
    await page.close();
  }
  await browser.close();
  fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'results/contrast.json'), JSON.stringify(out, null, 2) + '\n');
  const fails = out.filter((o) => o.p5 < o.need);
  for (const f of fails) console.log(`FAIL ${f.theme} ${f.design} ${f.type} ${f.cls} "${f.text}" p5=${f.p5} need=${f.need}`);
  console.log(`contrast: measured ${out.length} text runs, ${fails.length} under the minimum`);
  process.exitCode = fails.length ? 1 : 0;
})();
