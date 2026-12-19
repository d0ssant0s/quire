// Tooltip's journeys, the same in Chromium, Firefox and WebKit, where hover,
// focus and touch events differ: on the documentation page's copy buttons,
// the hint on keyboard focus, Escape putting it away without moving focus or
// bringing it back, Enter then activating the button; the hint on hover, the
// pointer moving onto it, and closing once neither hover nor focus remains;
// each control's own name, its own descriptions and its own hint, by
// instance; a bubble that holds nothing focusable and never covers its
// control; a tap that activates on the first try and shows no hint; long
// translations at the screen's edges on a phone; and the tokens in both themes.
import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

export async function checkTooltip(browser, base) {
  const contexts = [];
  const open = async (path, { width = 1280, height = 900, scheme = 'light', touch = false } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, hasTouch: touch });
    contexts.push(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.errors = errors;
    await page.goto(`${base}${path}`);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    return page;
  };
  const bubbles = (page) => page.locator('[data-quire-tooltip]');
  const shown = async (page, text, what) => {
    try {
      await page.locator('[data-quire-tooltip]', { hasText: text }).waitFor({ state: 'visible', timeout: 3000 });
    } catch {
      assert.fail(`${what} does not show the hint “${text.slice(0, 40)}”`);
    }
    assert.equal(await bubbles(page).count(), 1, `${what} shows one hint`);
  };
  const hidden = async (page, what) => {
    try {
      await bubbles(page).first().waitFor({ state: 'detached', timeout: 3000 });
    } catch {
      assert.fail(`${what} does not close the hint`);
    }
  };
  // Long enough for a hover delay, or a hint that comes back, to show.
  const settle = (page) => page.waitForTimeout(600);
  const stillHidden = async (page, what) => {
    await settle(page);
    assert.equal(await bubbles(page).count(), 0, `${what}: the hint stays away`);
  };
  const stillShown = async (page, what) => {
    await settle(page);
    assert.equal(await bubbles(page).count(), 1, `${what}: the hint stays`);
  };
  const focused = (page, selector) => page.evaluate((target) => document.activeElement?.matches(target) ?? false, selector);
  // Tab from the top of the page to the control, as a reader does.
  const tabTo = async (page, selector) => {
    for (let step = 0; step < 100; step += 1) {
      await page.keyboard.press('Tab');
      if (await focused(page, selector)) return;
    }
    assert.fail(`Tab never reaches ${selector}`);
  };
  const box = (page, selector) => page.locator(selector).first().evaluate((element) => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  });
  const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const away = (page) => page.mouse.move(5, 600, { steps: 6 });
  const command = '[data-copy-import]';
  const config = '[data-copy-config]';
  const commandHint = 'Copies the import line, to paste into the script of a Vue component.';
  const configHint = "Copies the integration's option that turns on Vue.";

  try {
    // Names and descriptions: each button keeps its name, gets its own hint,
    // and keeps the description it had; the bubble repeats neither.
    const docs = await open('/tooltip/');
    await expect(docs.getByRole('button', { name: 'Copy import line', exact: true })).toHaveAccessibleDescription(commandHint);
    await expect(docs.getByRole('button', { name: 'Copy Vue option', exact: true })).toHaveAccessibleDescription(`Paste it into astro.config.mjs. ${configHint}`);
    const ids = await docs.locator('button[aria-describedby]').evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-describedby')));
    assert.equal(new Set(ids.flatMap((value) => value.split(' '))).size, ids.flatMap((value) => value.split(' ')).length, `each control has its own hint id: ${ids}`);
    assert.equal(await docs.locator(`${command}[title], ${config}[title]`).count(), 0, 'no control carries a title, the browser’s own hint');

    // The keyboard: focus shows the hint, Escape puts it away and leaves focus,
    // the hint does not come back, and Enter then activates the button.
    await tabTo(docs, command);
    await shown(docs, commandHint, 'keyboard focus');
    const bubble = bubbles(docs);
    assert.equal(await bubble.getAttribute('aria-hidden'), 'true', 'the bubble is hidden from assistive technology, which reads the description');
    assert.equal(await bubble.locator('a[href], button, input, select, textarea, [tabindex]').count(), 0, 'the bubble holds nothing focusable');
    assert(!overlaps(await box(docs, '[data-quire-tooltip]'), await box(docs, command)), 'the bubble does not cover its control');
    await expect(docs.getByRole('button', { name: 'Copy import line', exact: true })).toHaveAccessibleDescription(commandHint);
    // A pointer passing over the focused control and leaving keeps the hint.
    const at = await box(docs, command);
    await docs.mouse.move(at.left + at.width / 2, at.top + at.height / 2, { steps: 4 });
    await away(docs);
    await stillShown(docs, 'the pointer leaving while the control has focus');
    await docs.keyboard.press('Escape');
    await hidden(docs, 'Escape');
    assert(await focused(docs, command), 'Escape leaves focus on the control');
    await stillHidden(docs, 'after Escape');
    await docs.mouse.move(at.left + at.width / 2, at.top + at.height / 2, { steps: 4 });
    await stillHidden(docs, 'the pointer arriving on the control after Escape');
    await docs.keyboard.press('Enter');
    await expect(docs.locator('[data-copy-status]')).toContainText(/Import line copied|Copy was blocked/);
    assert(await focused(docs, command), 'Enter leaves focus on the control');
    await stillHidden(docs, 'activating after Escape');
    await away(docs);
    // Tab to the next control: its own hint, and the first one's is gone.
    await docs.keyboard.press('Tab');
    assert(await focused(docs, config), 'Tab moves on to the next control');
    await shown(docs, configHint, 'focusing the next control');
    await docs.keyboard.press('Tab');
    await hidden(docs, 'focus leaving the control');
    assert.deepEqual(docs.errors, [], 'the documentation page raises no error');

    // The pointer: hovering shows the hint, the pointer moves onto it and it
    // stays, and it closes once the pointer has left both.
    const hover = await open('/tooltip/');
    const button = await box(hover, command);
    await hover.mouse.move(button.left + button.width / 2, button.top + button.height / 2, { steps: 4 });
    await shown(hover, commandHint, 'hovering the control');
    assert.equal(await focused(hover, command), false, 'hovering does not move focus');
    const hint = await box(hover, '[data-quire-tooltip]');
    await hover.mouse.move(hint.left + hint.width / 2, hint.top + hint.height / 2, { steps: 8 });
    await stillShown(hover, 'the pointer on the hint');
    await away(hover);
    await hidden(hover, 'the pointer leaving the control and the hint');
    // The hint never takes the press: a click on the hovered control activates it.
    await hover.mouse.move(button.left + button.width / 2, button.top + button.height / 2, { steps: 4 });
    await shown(hover, commandHint, 'hovering the control again');
    assert(await hover.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('[data-copy-import]')), { x: button.left + button.width / 2, y: button.top + button.height / 2 }),
      'the control is on top under the pointer');
    await hover.mouse.down();
    await hover.mouse.up();
    await expect(hover.locator('[data-copy-status]')).toContainText(/Import line copied|Copy was blocked/);
    await hidden(hover, 'pressing the control');
    await stillHidden(hover, 'the pointer resting after a press');
    // Moving to another control: one hint at a time, its own.
    const other = await box(hover, config);
    await hover.mouse.move(other.left + other.width / 2, other.top + other.height / 2, { steps: 8 });
    await shown(hover, configHint, 'hovering the next control');
    await away(hover);
    await hidden(hover, 'leaving the next control');
    assert.deepEqual(hover.errors, [], 'hovering raises no error');

    // A touch screen: the first tap activates and shows no hint.
    for (const path of ['/tooltip/', '/fixtures/tooltip/']) {
      const touch = await open(path, { width: 390, height: 844, touch: true });
      if (path === '/tooltip/') {
        await touch.tap(command);
        await expect(touch.locator('[data-copy-status]')).toContainText(/Import line copied|Copy was blocked/);
      } else {
        await touch.tap('[data-edge="left"]');
        await expect(touch.locator('[data-presses]')).toHaveText('1');
      }
      await stillHidden(touch, `a tap on ${path}`);
      assert.deepEqual(touch.errors, [], `tapping on ${path} raises no error`);
    }

    // A phone: a long translation wraps inside the screen at both edges and
    // at the top, where the hint goes below its control.
    const width = 320;
    const phone = await open('/fixtures/tooltip/', { width, height: 640 });
    for (const edge of ['left', 'right']) {
      const control = `[data-edge="${edge}"]`;
      await tabTo(phone, control);
      await bubbles(phone).waitFor({ timeout: 3000 });
      const [hintBox, controlBox] = [await box(phone, '[data-quire-tooltip]'), await box(phone, control)];
      const fits = await bubbles(phone).evaluate((element) => ({
        wraps: element.scrollWidth <= element.clientWidth,
        lines: element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      assert(hintBox.left >= 7.5 && hintBox.right <= width - 7.5, `the ${edge} edge's hint stays 8px inside a ${width}px screen: ${JSON.stringify(hintBox)}`);
      assert(fits.wraps && fits.lines > 2, `the ${edge} edge's long hint wraps onto lines of its own: ${JSON.stringify(fits)}`);
      assert.equal(fits.overflow, 0, 'the page does not scroll sideways');
      assert(hintBox.top >= controlBox.bottom, `with no room above, the ${edge} edge's hint goes below its control`);
      await phone.keyboard.press('Escape');
      await hidden(phone, `Escape at the ${edge} edge`);
    }
    // A link is a control too.
    await tabTo(phone, '[data-edge="link"]');
    await shown(phone, 'Opens the page about quire', 'focusing a link');
    await expect(phone.getByRole('link', { name: 'Tokens' })).toHaveAccessibleDescription("Opens the page about quire's tokens.");
    assert.deepEqual(phone.errors, [], 'the fixture raises no error');

    // The tokens, in both themes: the page's text colour behind the page's background colour.
    for (const scheme of ['light', 'dark']) {
      const themed = await open('/tooltip/', { scheme });
      await tabTo(themed, command);
      await bubbles(themed).waitFor({ timeout: 3000 });
      const colours = await bubbles(themed).evaluate((element) => {
        const style = getComputedStyle(element);
        const body = getComputedStyle(document.body);
        return { background: style.backgroundColor, text: style.color, pageText: body.color, page: body.backgroundColor };
      });
      assert.equal(colours.background, colours.pageText, `the ${scheme} hint sits on the text token`);
      assert.equal(colours.text, colours.page, `the ${scheme} hint's text is the background token`);
    }
  } catch (error) {
    throw new Error(`tooltip: ${error.message.split('\n')[0]}`);
  } finally {
    for (const context of contexts) await context.close();
  }
}
