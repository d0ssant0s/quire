// The same journeys in Chromium, Firefox and WebKit. Exercise the site's
// controls in the documentation shell, including its sticky header.
import assert from 'node:assert/strict';

export async function checkPopover(browser, base) {
  const page = await browser.newPage({ reducedMotion: 'reduce', colorScheme: 'light', hasTouch: true });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(5000);
  const visit = async (path) => {
    await page.goto(`${base}${path}`);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  };
  const focused = (target) => target.and(page.locator(':focus')).waitFor();
  const closed = (panel) => panel.waitFor({ state: 'detached' });
  try {
    await visit('/popover/');
    const related = page.getByRole('button', { name: 'Related pages' });
    const panel = page.getByRole('dialog', { name: 'More about components' });
    const link = panel.getByRole('link', { name: 'Page shell' });
    const close = panel.getByRole('button', { name: 'Close' });
    const list = page.getByRole('button', { name: 'Reading list' });
    const save = page.getByRole('dialog', { name: 'Save this page' });
    assert.equal(await related.getAttribute('aria-haspopup'), 'dialog');
    assert.equal(await related.getAttribute('aria-expanded'), 'false');
    await related.press('Enter');
    await focused(panel);
    assert.equal(await related.getAttribute('aria-expanded'), 'true');
    assert.ok(await panel.getAttribute('id'));
    assert.equal(await related.getAttribute('aria-controls'), await panel.getAttribute('id'));
    await page.keyboard.press('Tab');
    await focused(link);
    await page.keyboard.press('Escape');
    await closed(panel);
    await focused(related);
    assert.equal(await related.getAttribute('aria-expanded'), 'false');

    // Move through each control, then leave the panel in both directions.
    await page.keyboard.press('Space');
    await focused(panel);
    for (const target of [link, panel.getByRole('link', { name: 'Reading components' }), close, list]) {
      await page.keyboard.press('Tab');
      await focused(target);
    }
    await closed(panel);
    await related.press('Enter');
    await focused(panel);
    await page.keyboard.press('Tab');
    await focused(link);
    await page.keyboard.press('Shift+Tab');
    await focused(panel);
    await page.keyboard.press('Shift+Tab');
    await focused(related);
    await closed(panel);

    // One click switches panels. The second uses v-model, its own id and a
    // slotted action. Closing it must leave the site's checkbox state intact.
    await related.click();
    await focused(panel);
    await list.click();
    await closed(panel);
    await focused(save);
    assert.equal(await related.getAttribute('aria-expanded'), 'false');
    assert.equal(await list.getAttribute('aria-controls'), 'reading-list');
    assert.equal(await save.getAttribute('id'), 'reading-list');
    await save.getByLabel('Save for later').check();
    await save.getByRole('button', { name: 'Done' }).click();
    await closed(save);
    await focused(list);
    await list.click();
    assert(await save.getByLabel('Save for later').isChecked());
    await list.click();
    await closed(save);

    // WebKit can leave pointer-clicked buttons unfocused. Compare against
    // this same destination with no popover open.
    const theme = page.locator('[data-quire-theme]');
    await theme.click();
    const takesFocus = await theme.evaluate((button) => button.matches(':focus'));
    await related.click();
    await focused(panel);
    const colours = () => panel.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.backgroundColor, style.color];
    });
    assert.deepEqual(await colours(), ['rgb(255, 255, 255)', 'rgb(39, 39, 42)'], 'light surface and text');
    await theme.click();
    await closed(panel);
    assert.equal(await theme.evaluate((button) => button.matches(':focus')), takesFocus, 'the destination keeps focus');
    assert.equal(await related.evaluate((button) => button.matches(':focus')), false, 'the trigger does not take it back');
    await related.click();
    await focused(panel);
    assert.deepEqual(await colours(), ['rgb(17, 17, 17)', 'rgb(245, 245, 245)'], 'dark surface and text');
    await close.click();
    await closed(panel);
    await focused(related);

    await related.press('Enter');
    await focused(panel);
    await page.keyboard.press('Tab');
    await focused(link);
    await page.keyboard.press('Enter');
    await page.waitForURL(`${base}/shell/`);

    // Open at the bottom of a phone screen. Scroll the button towards
    // the top, then narrow the viewport below the panel's usual width.
    await page.setViewportSize({ width: 360, height: 640 });
    await visit('/popover/');
    await related.evaluate((button) => window.scrollBy(0, button.getBoundingClientRect().bottom - innerHeight + 55));
    await related.tap();
    await focused(panel);
    const placed = (above) => page.waitForFunction((above) => {
      const panel = document.querySelector('[data-quire-popover]');
      const trigger = document.querySelector('[aria-expanded=true][aria-haspopup=dialog]');
      if (!panel || !trigger) return false;
      const box = panel.getBoundingClientRect();
      const anchor = trigger.getBoundingClientRect();
      const gap = above ? anchor.top - box.bottom : box.top - anchor.bottom;
      const link = panel.querySelector('a').getBoundingClientRect();
      return gap > 0 && gap < 12 && anchor.left < box.right && box.left < anchor.right
        && box.left >= 0 && box.right <= document.documentElement.clientWidth
        && box.top >= 0 && box.bottom <= innerHeight && box.height > 60
        && panel.contains(document.elementFromPoint(link.left + 5, link.top + 5));
    }, above);
    await placed(true);
    await related.evaluate((button) => window.scrollBy(0, button.getBoundingClientRect().top - 100));
    await placed(false);
    await page.setViewportSize({ width: 288, height: 640 });
    await placed(false);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll');
    await close.tap();
    await closed(panel);
    await related.tap();
    await focused(panel);
    await theme.tap();
    await closed(panel);

    await visit('/localized/');
    await page.getByRole('button', { name: 'Weitere Seiten' }).click();
    const german = page.getByRole('dialog', { name: 'Mehr über Komponenten' });
    await focused(german);
    assert.equal(await german.getByRole('button', { name: 'Fenster schließen' }).getAttribute('title'), 'Fenster schließen');
    assert.equal(await german.getByRole('link', { name: 'Seitenaufbau' }).getAttribute('href'), '/shell/');
    assert.deepEqual(errors, [], 'no errors in the browser');
  } catch (error) {
    throw new Error(`popover: ${error.message}`, { cause: error });
  } finally {
    await page.close();
  }
}
