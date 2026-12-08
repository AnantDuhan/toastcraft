# Accessibility

This page says what toastcraft does for people using screen readers, keyboards and reduced motion, how that was tested, and what the tests found, including what was wrong before it was fixed. Results are published whether they're good or bad.

**Status for toastcraft 0.3.0 and ngx-toastcraft 0.4.0:** every automated check passes. Testing with real screen readers (VoiceOver and NVDA) **hasn't been done yet**. See [Screen reader testing](#screen-reader-testing).

## How toasts work for assistive technology

- **Announcements.** Each toast's title and description are read out by screen readers through a hidden live region that exists before the first toast appears. Many screen readers skip a live region that was created together with its content, so a first toast would often be missed. Errors interrupt (`assertive`). Everything else waits for a pause (`polite`). Set `ariaLive: 'off'` on a toast to show it without announcing it.
- **Read once.** The visible toast isn't a live region itself, so screen readers don't read it twice. When a toast changes, for example a promise toast going from "Saving…" to "Saved", the new text is announced. Several quick changes in a row are announced once, with the latest text.
- **Reaching a toast.** Press <kbd>Alt</kbd>+<kbd>T</kbd> to move focus to the newest toast's first button, or to the toast itself if it has no buttons. Change the shortcut with `hotkey: 'Ctrl+Shift+N'`, or turn it off with `hotkey: false`. The shortcut is part of each toast region's accessible name, so screen-reader users can find it. Typing in a text field never triggers it.
- **Time to act.** A toast pauses while it has keyboard focus or the mouse is over it, and resumes with the time it had left. It also pauses while the browser tab is in the background.
- **Closing.** <kbd>Escape</kbd> closes the focused toast. Focus then goes back to where it was before you moved into the toasts, or to the next toast. It doesn't fall back to the top of the page.
- **Focus during updates.** If a toast is re-rendered while a button in it has focus, focus stays on the same button.
- **Buttons.** Action buttons are real `<button>` elements. The close button is labelled "Dismiss notification".
- **Motion.** With `prefers-reduced-motion: reduce`, toasts appear and disappear without sliding, bouncing or flipping, and the terminal design's cursor stops blinking.
- **Decoration isn't read.** Icons are hidden from screen readers. Text that's only decoration, like the terminal design's `█` cursor and `>` and `$` prompts, is shown on screen but not read out.
- **Content is escaped** by default. HTML is only rendered when you set `html: true`.

## Automated results

All checks run in Chromium (Playwright). Run them yourself:

```bash
npm run build
cd bench/a11y && npm install && npx playwright install chromium && npm run audit
```

Raw results are in [`bench/a11y/results/`](bench/a11y/results).

| Check | What it covers | 0.3.0 | 0.2.1 (before) |
| --- | --- | --- | --- |
| **axe-core 4.14** | WCAG 2.2 A and AA rules plus axe best practices. 15 designs × light and dark × 6 toast types, each toast with a title, description, two action buttons and a close button | **0 violations** | 27 violations in 9 design/theme combinations, all contrast |
| **Text contrast, measured** | Every piece of text in every toast, measured against the pixels actually behind it. axe can't judge text over gradients, blur or textures, and marks about 190 such checks "incomplete", so each text run is screenshotted with the text hidden and checked against every background pixel. Pass mark: 4.5:1, or 3:1 for large text | **720 of 720 pass**, lowest 4.66:1 | 65 of 720 failed, lowest 1.73:1 |
| **Keyboard, focus and announcements** | 17 checks with real key presses: the live region exists before the first toast, errors interrupt, Alt+T, Tab order, Enter, Escape, where focus goes after closing, pausing while focused, typing in a field, updates, reduced motion | **17 of 17 pass** | 5 of 17 pass |
| **What screen readers are given** | Chromium's accessibility tree for a toast in each design: only the title, description and buttons, plus the type label for the two designs that show it as a heading | **15 of 15 designs** | 14 of 15 (terminal read out its cursor and prompts) |

The 0.2.1 keyboard result is low partly because one problem blocked several checks: with no way to reach a toast from the keyboard, the checks that start from a focused toast couldn't pass.

### What the audit found in 0.2.1, and how it was fixed

| Problem in 0.2.1 | Fix in 0.3.0 |
| --- | --- |
| Action buttons with too little contrast: white on green and amber in light mode (3.2:1), black on the darker colors in `brutalist`, colored text in `neumorphic`, `material` in dark mode | Darker button backgrounds, or white text where black failed |
| `gradient`: white text on light gradients, worst in dark mode (1.7:1) | Darker gradients and a more opaque description. The design is now a little less bright |
| `terminal` in light mode: accent-colored text on the black window (2.6:1) | Lighter accent colors inside the terminal window |
| The first toast after a page load could be missed by screen readers, because its live region was created at the same moment | A hidden live region created before the first announcement, which receives the text 100 ms later |
| Nested live regions, so some screen readers could read a toast twice | The visible toast isn't a live region. Announcements only come from the hidden region |
| No way to reach a toast from the keyboard except tabbing through the whole page, often taking longer than the toast stays up | <kbd>Alt</kbd>+<kbd>T</kbd> moves focus to the newest toast, which pauses it |
| Closing a focused toast (Undo, Escape, close button) dropped focus to the top of the page | Focus goes back to where it was |
| `terminal` read out "full block", "greater than" and "dollar" | That text is shown but not read |

## Screen reader testing

Automated checks can show that the right attributes are there and that text reaches the live region. They can't show what a screen reader actually says. That needs a person.

| Test | VoiceOver + Safari (macOS) | NVDA + Firefox (Windows) | NVDA + Chrome (Windows) |
| --- | --- | --- | --- |
| 1. First toast after load is read | Not tested yet | Not tested yet | Not tested yet |
| 2. Error interrupts | Not tested yet | Not tested yet | Not tested yet |
| 3. Promise toast: loading, then result, each read once | Not tested yet | Not tested yet | Not tested yet |
| 4. Alt+T reaches the toast, and it stays up | Not tested yet | Not tested yet | Not tested yet |
| 5. Undo or Escape returns focus | Not tested yet | Not tested yet | Not tested yet |
| 6. Terminal design reads cleanly | Not tested yet | Not tested yet | Not tested yet |

### How to test (about 15 minutes per screen reader)

Use the [playground](https://toastcraft.netlify.app/). Turn on the screen reader: <kbd>Cmd</kbd>+<kbd>F5</kbd> for VoiceOver, <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>N</kbd> for NVDA. Then:

1. **Reload the page**, pick the `success` type and press **Show toast**. Expect to hear the title and description once, after the button name.
2. Pick the `error` type and press **Show toast**. Expect it read straight away, without waiting.
3. Press **Promise toast**. Expect "Publishing 3 posts", then the result, each read once.
4. Turn on actions, show a toast, then press <kbd>Alt</kbd>+<kbd>T</kbd> (<kbd>Option</kbd>+<kbd>T</kbd> on a Mac). Expect focus on the first action button, with its name read. Wait 10 seconds: the toast should still be there.
5. Press <kbd>Enter</kbd> on the action. Expect the toast to close and focus to return to the **Show toast** button. Repeat with <kbd>Escape</kbd>.
6. Pick the `terminal` design and show a toast. Expect no "full block", "greater than" or "dollar".

Note what you heard in each cell: "Pass", or what went wrong. If a test fails, please [open an issue](https://github.com/AnantDuhan/toastcraft/issues/new/choose) with the screen reader and browser versions.

## Known limits

- **Contrast was measured on plain white and near-black pages.** `glass` is see-through, so a busy or colorful page behind it can lower its contrast. Use a more solid design over images or videos.
- **Your own colors and designs are your responsibility.** `colors`, `accent`, `style`, `registerDesign()` and `html` content aren't covered by these results. Check them with a contrast checker.
- **The type isn't read out**, only the text. Icons are decorative, so write the meaning into the title: "Upload failed", not just "Failed".
- **Pausing on hover needs the mouse over the toast.** Touch-screen users can't pause a toast this way. For toasts people must act on, use a longer `duration`, or `duration: 0` so they stay until closed.
- **Swipe to dismiss** has keyboard alternatives (Escape, and the close button when `dismissible` is on), but no screen-reader gesture of its own.

Found something these checks missed? [Open an issue](https://github.com/AnantDuhan/toastcraft/issues/new/choose). Accessibility bugs are treated as bugs, not feature requests.
