// What Chromium exposes to screen readers for a toast in each design (the accessibility tree, including CSS
// generated content). Decoration like terminal's cursor and prompts must not be read out.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.setContent('<!doctype html><html lang="en"><body><main><h1>x</h1></main></body></html>');
  await p.addScriptTag({ content: fs.readFileSync(process.argv[2] || path.join(__dirname, '../../dist/toastcraft.global.js'), 'utf8') });
  const cdp = await p.context().newCDPSession(p);
  const designs = await p.evaluate(() => Toastcraft.listDesigns());
  const rows = [];
  for (const design of designs) {
    await p.evaluate((design) => {
      Toastcraft.toast.dismiss();
      Toastcraft.toast.configure({ design, duration: 0 });
      Toastcraft.toast.success('Saved', { description: 'Your profile is up to date.', actions: [{ label: 'Undo' }] });
    }, design);
    await p.waitForTimeout(500);
    // Collect the text the accessibility tree exposes inside the toast, in order
    const { node } = await cdp.send('DOM.describeNode', { objectId: (await cdp.send('Runtime.evaluate', { expression: 'document.querySelector(".tc-toast")' })).result.objectId });
    const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { backendNodeId: node.backendNodeId, fetchRelatives: false });
    const toast = nodes[0];
    const role = toast.role?.value;
    const all = (await cdp.send('Accessibility.getFullAXTree')).nodes;
    const byId = new Map(all.map((n) => [n.nodeId, n]));
    const root = all.find((n) => n.backendDOMNodeId === node.backendNodeId);
    const parts = [];
    const walk = (n) => {
      if (!n || n.ignored) { n?.childIds?.forEach((c) => walk(byId.get(c))); return; }
      const r = n.role?.value;
      if (r === 'StaticText' || r === 'InlineTextBox') { if (r === 'StaticText') parts.push(n.name.value); return; }
      if (r === 'button') { parts.push(`[button: ${n.name?.value}]`); return; }
      n.childIds?.forEach((c) => walk(byId.get(c)));
    };
    walk(root);
    // Allowed: the title, description and buttons, plus the type label that classic and editorial show as a heading
    const expected = ['Saved', 'Your profile is up to date.', '[button: Undo]', '[button: Dismiss notification]'];
    const said = parts.filter((p) => p !== 'Success');
    const ok = JSON.stringify(said) === JSON.stringify(expected);
    rows.push({ design, ok, spoken: parts.join(' · ') });
    console.error(`${ok ? 'PASS' : 'FAIL'}  ${design.padEnd(11)} ${parts.join(' · ')}`);
  }
  await b.close();
  fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'results/spoken.json'), JSON.stringify(rows, null, 2) + '\n');
  console.log(`spoken: ${rows.filter((r) => r.ok).length} of ${rows.length} designs expose only the toast's text and buttons`);
  process.exitCode = rows.every((r) => r.ok) ? 0 : 1;
})();
