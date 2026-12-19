// Dialog's journeys, the same in Chromium, Firefox and WebKit, where focus
// trapping and Escape can differ: the documentation page's note editor opened
// with the keyboard and the pointer, Tab and Shift+Tab going round its controls
// in order, saved by keyboard and cancelled, with focus returning to its
// trigger; the confirmation; Close, Escape and a click outside on a form
// dialog, each closing once and none submitting, while Enter in a field submits
// without leaving the page; a dialog whose autofocus field is disabled, with
// the site's own id and description, opened by its trigger and by a button
// elsewhere; the long body at phone width scrolled to its end, with Close and
// the actions in reach; the tokens in both themes; and Close's name in English
// and from the localized page's labels.
import assert from 'node:assert/strict';

export async function checkDialog(browser, base) {
  const contexts = [];
  const open = async (path, { width = 1280, height = 900, scheme = 'light' } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme });
    contexts.push(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.errors = errors;
    await page.goto(`${base}${path}`);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    return page;
  };
  const dialog = (page) => page.locator('[data-quire-dialog]');
  // Focus moves in a task after opening and closing; wait for it instead of racing it.
  const focused = async (page, selector, what) => {
    try {
      await page.waitForFunction((target) => document.activeElement?.matches(target), selector, { timeout: 3000 });
    } catch {
      const actual = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80) ?? null);
      assert.fail(`${what}: focus is on ${actual}, not ${selector}`);
    }
  };
  const closed = async (page, what) => {
    try {
      await dialog(page).waitFor({ state: 'detached', timeout: 3000 });
    } catch {
      assert.fail(`${what} does not close the dialog`);
    }
  };
  // The focused control, named as a reader would: Close by its label, a field by its id, a button by its text.
  const at = (page) => page.evaluate(() => {
    const element = document.activeElement;
    if (!element?.closest('[data-quire-dialog]')) return `outside the dialog: ${element?.outerHTML.slice(0, 60) ?? null}`;
    return element.getAttribute('aria-label') ?? (element.id || element.textContent.trim());
  });
  // Each press moves focus to the next control in the list, which ends where it starts.
  const goesRound = async (page, key, order, what) => {
    for (const [step, wanted] of order.entries()) {
      await page.keyboard.press(key);
      assert.equal(await at(page), wanted, `${what}: ${key} ${step + 1} times`);
    }
  };
  // Open once focus is inside. Reka listens for a click outside from a timer it
  // sets on opening; a timer set now runs after it, so a click from here on counts.
  const ready = async (page, what) => {
    try {
      await page.waitForFunction(() => document.activeElement?.closest('[data-quire-dialog]'), null, { timeout: 3000 });
    } catch {
      assert.fail(`${what} does not open the dialog with focus inside`);
    }
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
  };

  try {
    // The documentation page: open "Edit note" with the keyboard, edit, Save.
    const docs = await open('/dialog/');
    const edit = '[data-edit-note]';
    const note = () => docs.locator('[data-note]').textContent();
    const original = await note();
    assert.equal(await docs.locator(edit).getAttribute('aria-haspopup'), 'dialog', 'the trigger says it opens a dialog');
    await docs.focus(edit);
    await docs.keyboard.press('Enter');
    const named = docs.getByRole('dialog', { name: 'Edit note' });
    await named.waitFor({ timeout: 3000 });
    assert.equal(await docs.locator(edit).getAttribute('aria-expanded'), 'true', 'the trigger reports the dialog open');
    const described = await dialog(docs).evaluate((element) => document.getElementById(element.getAttribute('aria-describedby'))?.textContent);
    assert.equal(described, 'Change the note on this page.', 'the description describes the dialog');
    await focused(docs, '#note-text', 'opening focuses the field marked autofocus');
    const exposed = await docs.evaluate(() => [...document.querySelectorAll('a[href], button, input, textarea, select, h1, h2, h3, p, li')]
      .filter((element) => !element.closest('[data-quire-dialog], [aria-hidden="true"], [inert]')).map((element) => element.outerHTML.slice(0, 60)));
    assert.deepEqual(exposed, [], 'the page behind the dialog is hidden from assistive technology');
    assert.equal(await docs.evaluate(() => getComputedStyle(document.body).pointerEvents), 'none', 'the page behind the dialog takes no clicks');
    // Close, the field, Cancel and Save: Tab goes forward through them and
    // back to Close, Shift+Tab backward and round to Save.
    await goesRound(docs, 'Tab', ['Cancel', 'Save', 'Close', 'note-text'], 'the note editor');
    await goesRound(docs, 'Shift+Tab', ['Close', 'Save', 'Cancel', 'note-text'], 'the note editor');
    await docs.locator('#note-text').fill('Updated from the keyboard');
    await docs.keyboard.press('Tab');
    await docs.keyboard.press('Tab');
    assert.equal(await at(docs), 'Save', 'two Tabs from the field reach Save');
    await docs.keyboard.press('Enter');
    await closed(docs, 'Save');
    assert.equal(await note(), 'Updated from the keyboard', 'Save shows the new note on the page');
    await focused(docs, edit, 'after Save');
    assert.equal(await docs.locator(edit).getAttribute('aria-expanded'), 'false', 'the trigger reports the dialog closed');

    // Escape discards a draft, and the next opening starts from the saved note.
    await docs.keyboard.press('Enter');
    await focused(docs, '#note-text', 'reopening');
    await docs.keyboard.type(' and a draft');
    await docs.keyboard.press('Escape');
    await closed(docs, 'Escape');
    assert.equal(await note(), 'Updated from the keyboard', 'Escape keeps the saved note');
    await focused(docs, edit, 'after Escape');
    await docs.keyboard.press('Enter');
    assert.equal(await docs.locator('#note-text').inputValue(), 'Updated from the keyboard', 'reopening discards the draft');
    await docs.getByRole('button', { name: 'Cancel' }).click();
    await closed(docs, 'Cancel');
    await focused(docs, edit, 'after Cancel');

    // The pointer: open, Close, and a click outside.
    await docs.locator(edit).click();
    await named.waitFor({ timeout: 3000 });
    await docs.getByRole('button', { name: 'Close' }).click();
    await closed(docs, 'Close');
    await focused(docs, edit, 'after Close');
    await docs.locator(edit).click();
    await ready(docs, 'clicking the trigger again');
    await docs.mouse.click(8, 8);
    await closed(docs, 'a click outside');
    await focused(docs, edit, 'after a click outside');
    assert.equal(await note(), 'Updated from the keyboard', 'no dismissal saves');

    // The confirmation: its action runs the site's code and closes it.
    await docs.locator('[data-reset-note]').click();
    await docs.getByRole('dialog', { name: 'Reset the note?' }).waitFor({ timeout: 3000 });
    await focused(docs, '[data-quire-dialog-close]', 'a dialog without autofocus focuses Close');
    assert.equal(await dialog(docs).getAttribute('aria-describedby'), null, 'a dialog without a description has no aria-describedby');
    await docs.getByRole('button', { name: 'Reset', exact: true }).click();
    await closed(docs, 'Reset');
    assert.equal(await note(), original, 'Reset restores the note');
    await focused(docs, '[data-reset-note]', 'after Reset');
    assert.deepEqual(docs.errors, [], 'the documentation page raises no error');

    // A form dialog counts its submits and closes: each dismissal closes once
    // and none submits; Enter in the field submits and the page stays.
    const form = await open('/fixtures/dialog/');
    const count = async () => ({
      submits: Number(await form.locator('[data-submits]').textContent()),
      closes: Number(await form.locator('[data-closes]').textContent()),
    });
    const trigger = form.locator('[data-long-trigger]');
    const dismissals = [
      ['Escape', () => form.keyboard.press('Escape')],
      ['Close', () => form.getByRole('button', { name: 'Close' }).click()],
      ['a click outside', () => form.mouse.click(8, 8)],
      ['Cancel', () => form.getByRole('button', { name: 'Cancel' }).click()],
    ];
    for (const [index, [what, dismiss]] of dismissals.entries()) {
      await trigger.click();
      await ready(form, `opening before ${what}`);
      await dismiss();
      await closed(form, what);
      assert.deepEqual(await count(), { submits: 0, closes: index + 1 }, `${what} closes once and submits nothing`);
    }
    await trigger.click();
    await form.locator('[data-long-field]').fill('Ada');
    await form.locator('[data-long-field]').press('Enter');
    await form.waitForFunction(() => document.querySelector('[data-submits]').textContent === '1', null, { timeout: 3000 });
    assert.equal(form.url(), `${base}/fixtures/dialog/`, 'submitting leaves the page where it is');
    assert(await dialog(form).isVisible(), 'the dialog stays open until the site closes it');
    assert.equal(await dialog(form).evaluate((element) => element.tagName), 'FORM', 'a form dialog is a form');
    assert.equal(await form.locator('[data-quire-dialog-close]').getAttribute('type'), 'button', 'Close is not a submit button');
    await form.keyboard.press('Escape');
    await closed(form, 'Escape after submitting');
    assert.deepEqual(await count(), { submits: 1, closes: 5 }, 'Escape after a submit closes once more and submits nothing');

    // A disabled field marked autofocus cannot take focus, so Close does, and
    // Tab stays inside rather than reaching the buttons around the trigger.
    const disabledTrigger = form.locator('[data-disabled-trigger]');
    await disabledTrigger.click();
    await focused(form, '[data-quire-dialog-close]', 'a dialog whose autofocus field is disabled focuses Close');
    await goesRound(form, 'Tab', ['Done', 'Close', 'Done'], 'the dialog with a disabled field');
    await goesRound(form, 'Shift+Tab', ['Close', 'Done', 'Close'], 'the dialog with a disabled field');
    // The site's id is the one the trigger controls, and its aria-describedby describes the dialog.
    assert.equal(await dialog(form).getAttribute('id'), 'disabled-field-dialog', "the dialog keeps the site's id");
    assert.equal(await disabledTrigger.getAttribute('aria-controls'), 'disabled-field-dialog', "the trigger controls the site's id");
    const describedBySite = await dialog(form).evaluate((element) => document.getElementById(element.getAttribute('aria-describedby'))?.textContent);
    assert.equal(describedBySite, 'The only field marked autofocus is disabled.', "the site's aria-describedby describes the dialog");
    await form.keyboard.press('Escape');
    await closed(form, 'Escape in the dialog with a disabled field');
    await focused(form, '[data-disabled-trigger]', 'after Escape in the dialog with a disabled field');
    assert.equal(await disabledTrigger.getAttribute('aria-controls'), null, 'the closed dialog is controlled by nothing');
    // Opened through v-model:open by a button elsewhere, it returns focus to that button.
    await form.focus('[data-open-elsewhere]');
    await form.keyboard.press('Enter');
    await focused(form, '[data-quire-dialog-close]', 'opening from elsewhere focuses Close');
    await form.keyboard.press('Escape');
    await closed(form, 'Escape in the dialog opened from elsewhere');
    await focused(form, '[data-open-elsewhere]', 'after Escape in the dialog opened from elsewhere');
    assert.deepEqual(form.errors, [], 'the fixture raises no error');

    // At phone width the long body scrolls between the header and the actions
    // until its last paragraph shows, and Close and the actions stay in reach.
    const phone = await open('/fixtures/dialog/', { width: 360, height: 640 });
    await phone.locator('[data-long-trigger]').click();
    await dialog(phone).waitFor({ timeout: 3000 });
    const layout = () => phone.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      // An element takes a click at its centre when nothing covers it there.
      const reachable = (element) => {
        const rect = element.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return Boolean(hit && element.contains(hit));
      };
      const close = box('[data-quire-dialog-close]');
      const body = document.querySelector('[data-quire-dialog-body]');
      const last = body.querySelector('p:last-of-type');
      const inBody = body.getBoundingClientRect();
      const lastBox = last.getBoundingClientRect();
      return {
        dialog: box('[data-quire-dialog]'),
        actions: box('[data-quire-dialog-actions]'),
        close: { top: close.top, right: close.right },
        closeReachable: reachable(document.querySelector('[data-quire-dialog-close]')),
        actionsReachable: [...document.querySelectorAll('[data-quire-dialog-actions] button')].map((button) => `${button.textContent}:${reachable(button)}`),
        lastShows: lastBox.top >= inBody.top && lastBox.bottom <= inBody.bottom && reachable(last),
        scrolls: body.scrollHeight > body.clientHeight,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        rem: parseFloat(getComputedStyle(document.documentElement).fontSize),
      };
    });
    const before = await layout();
    const margin = before.rem - 0.5;
    assert(before.dialog.left >= margin && before.dialog.right <= 360 - margin && before.dialog.top >= margin && before.dialog.bottom <= 640 - margin,
      `the dialog keeps a 1rem margin on a 360 by 640 screen: ${JSON.stringify(before.dialog)}`);
    assert(before.scrolls, 'the long body scrolls');
    assert(before.closeReachable, 'Close is on the screen and takes clicks');
    assert(before.actions.bottom <= 640 - margin, 'the actions are on the screen');
    assert.deepEqual(before.actionsReachable, ['Cancel:true', 'Send:true'], 'the actions take clicks');
    assert(!before.lastShows, 'the last paragraph starts out of view');
    assert.equal(before.overflow, 0, 'the page does not scroll sideways');
    // Scroll with the wheel over the body, as a reader would, until the last paragraph shows.
    const middle = await phone.locator('[data-quire-dialog-body]').boundingBox();
    await phone.mouse.move(middle.x + middle.width / 2, middle.y + middle.height / 2);
    let after = before;
    for (let turn = 0; turn < 40 && !after.lastShows; turn += 1) {
      await phone.mouse.wheel(0, 400);
      await phone.waitForTimeout(50);
      after = await layout();
    }
    assert(after.lastShows, 'scrolling the body shows its last paragraph inside it');
    assert.deepEqual(after.close, before.close, 'Close stays put while the body scrolls');
    assert(after.closeReachable, 'Close is in reach at the end of the body');
    assert.deepEqual(after.actionsReachable, ['Cancel:true', 'Send:true'], 'the actions are in reach at the end of the body');
    await phone.getByRole('button', { name: 'Close' }).click();
    await closed(phone, 'Close at phone width');

    // The tokens, in both themes.
    for (const [scheme, surface] of [['light', 'rgb(255, 255, 255)'], ['dark', 'rgb(17, 17, 17)']]) {
      const themed = await open('/fixtures/dialog/', { scheme });
      await themed.locator('[data-long-trigger]').click();
      await dialog(themed).waitFor({ timeout: 3000 });
      const colours = await dialog(themed).evaluate((element) => {
        const style = getComputedStyle(element);
        return { background: style.backgroundColor, text: style.color, page: getComputedStyle(document.body).color };
      });
      assert.equal(colours.background, surface, `the ${scheme} dialog sits on the surface token`);
      assert.equal(colours.text, colours.page, `the ${scheme} dialog's text is the page's text colour`);
    }

    // Close's name: English by default, from the labels on the localized page.
    const localized = await open('/localized/');
    await localized.locator('[data-localized-dialog-trigger]').click();
    await localized.getByRole('dialog', { name: 'Über diese Seite' }).waitFor({ timeout: 3000 });
    await ready(localized, 'the localized trigger');
    const close = localized.locator('[data-quire-dialog-close]');
    assert.equal(await close.getAttribute('aria-label'), 'Schließen', 'the labels name Close');
    assert.equal(await close.getAttribute('title'), 'Schließen', 'the labels give Close its tooltip');
    await localized.keyboard.press('Escape');
    await closed(localized, 'Escape on the localized page');
    await focused(localized, '[data-localized-dialog-trigger]', 'after Escape on the localized page');
    assert.deepEqual(localized.errors, [], 'the localized page raises no error');
  } catch (error) {
    throw new Error(`dialog: ${error.message.split('\n')[0]}`);
  } finally {
    for (const context of contexts) await context.close();
  }
}
