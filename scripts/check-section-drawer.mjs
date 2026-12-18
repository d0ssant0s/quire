// The same phone journeys run in Chromium, Firefox and WebKit.
import assert from 'node:assert/strict';

export async function checkSectionDrawer(browser, base) {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  const menu = page.locator('[data-quire-menu]');
  const bar = page.locator('[data-quire-section-bar]');
  const panel = page.locator('[data-quire-sidebar]');
  const settle = () => page.waitForFunction(() => !document.querySelector('[data-quire-shell]').getAnimations({ subtree: true }).length);
  const open = async (target) => {
    await menu.click();
    await settle();
    assert.equal(await menu.getAttribute('aria-expanded'), 'true', 'the menu reports the drawer open');
    assert(await menu.evaluate((button) => {
      const drawer = document.getElementById(button.getAttribute('aria-controls'));
      return [...document.querySelectorAll('[data-quire-section-bar], [data-quire-sidebar]')].every((box) => drawer?.contains(box));
    }), 'the menu controls the whole drawer');
    assert(await page.locator(`${target}:focus`).count(), `opening focuses ${target}`);
  };
  const closed = async (action) => {
    await settle();
    assert.equal(await menu.getAttribute('aria-expanded'), 'false', `${action} closes the drawer`);
    assert(!(await bar.isVisible()) && !(await panel.isVisible()), `${action} hides the drawer`);
    assert(await menu.evaluate((button) => button === document.activeElement), `${action} returns focus to the menu`);
  };
  const skipsDrawer = async () => {
    // The theme switch is the last control before the drawer.
    await page.focus('[data-quire-theme]');
    await page.keyboard.press('Tab');
    assert(await page.locator('main a:focus').count(), 'Tab passes the closed drawer and reaches the article');
  };

  try {
    await page.goto(`${base}/fixtures/sections/tuning/`);
    assert(await page.locator('html').evaluate((root) => root.scrollWidth === root.clientWidth), 'the page fits with the drawer closed');
    await skipsDrawer();
    const tuning = '[data-quire-sidebar] a[href="/fixtures/sections/tuning/"]';
    await open(tuning);
    assert(await bar.isVisible(), 'the phone drawer shows the section bar');
    const left = await bar.boundingBox();
    const right = await panel.boundingBox();
    assert(left.x === 0 && left.width === 80 && left.y === right.y && left.width === right.x,
      'the section bar and panel sit side by side');
    assert(right.width > 0 && right.x + right.width < 360, 'the panel leaves room for the scrim at 360px');
    assert(await page.locator('html, [data-quire-section-bar], [data-quire-sidebar]').evaluateAll((boxes) =>
      boxes.every((box) => box.scrollWidth <= box.clientWidth)), 'neither the page nor the two columns scroll horizontally');
    assert(await panel.locator('[aria-current=page] span').evaluate((label) =>
      label.scrollWidth > label.clientWidth && getComputedStyle(label).textOverflow === 'ellipsis' &&
      label.scrollHeight <= parseFloat(getComputedStyle(label).lineHeight)), 'a long panel title truncates on one line');

    await panel.getByText('Advanced').click();
    await page.keyboard.press('Escape');
    await closed('Escape');
    await skipsDrawer();
    await open(tuning);
    await page.mouse.click(345, 320);
    await closed('the scrim');
    await open(tuning);
    await menu.click();
    await closed('the menu button');

    await open(tuning);
    await bar.getByText('Reference').click();
    assert.equal(page.url(), `${base}/fixtures/sections/reference/1/`, 'the section opens at its first page');
    await open('[data-quire-sidebar] a[href="/fixtures/sections/reference/1/"]');
    await bar.getByText('Changelog').click();
    assert.equal(page.url(), `${base}/fixtures/sections/changelog/`, 'a top-level entry opens its page');
    assert.equal(await panel.count(), 0, 'a top-level page has no panel');
    await skipsDrawer();
    await open('[data-quire-section-bar] a[href="/fixtures/sections/changelog/"]');
    await page.mouse.click(100, 320);
    await closed('the scrim beside the section bar alone');

    await page.goto(`${base}/fixtures/shell/`);
    await open('[data-quire-sidebar] a[href="/fixtures/shell/"]');
    assert.equal((await panel.boundingBox()).width, 300, 'without a section bar the sidebar keeps its drawer width');
  } finally {
    await page.close();
  }
}
