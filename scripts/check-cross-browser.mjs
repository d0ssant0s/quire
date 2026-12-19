// Smoke journeys through the built example in Firefox and WebKit: the paths
// a reader takes on every page, where an engine difference would break the
// site. check-browser.mjs covers the details in Chromium; this covers only
// the system scheme and the theme switch, the desktop shell and its menu,
// the phone drawer, the documentation site's section bar, tabs, search,
// the Mermaid diagrams drawn at build time and by mermaid.js in the browser,
// Dialog, Popover, Tooltip and Lightbox.
//
// BROWSERS lists the engines to run, comma-separated (default firefox,webkit);
// `npx playwright install --with-deps firefox webkit` downloads them and the
// system libraries they need.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import * as playwright from 'playwright';
import { checkDialog } from './check-dialog.mjs';
import { checkPopover } from './check-popover.mjs';
import { checkTooltip } from './check-tooltip.mjs';
import { checkLightbox } from './check-lightbox.mjs';
import { checkDocsSections } from './check-docs-sections.mjs';
import { checkSectionDrawer } from './check-section-drawer.mjs';

const site = new URL('../examples/basic/dist/', import.meta.url).pathname;
if (!existsSync(join(site, 'index.html'))) {
  console.error('check-cross-browser: build the example first: npm run build');
  process.exit(1);
}
const names = (process.env.BROWSERS || 'firefox,webkit').split(',').map((name) => name.trim()).filter(Boolean);
if (names.length === 0) {
  // A list of nothing would pass without opening a browser.
  console.error('check-cross-browser: BROWSERS names no browser; use firefox, webkit or both');
  process.exit(2);
}
for (const name of names) {
  if (!['firefox', 'webkit'].includes(name)) {
    console.error(`check-cross-browser: unknown browser ${name}; use firefox or webkit (Chromium has check:browser)`);
    process.exit(2);
  }
}

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((request, response) => {
  let path = join(site, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!path.startsWith(site) || !existsSync(path)) return response.writeHead(404).end();
  response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
  createReadStream(path).pipe(response);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const problems = [];
const light = 'rgb(252, 252, 252)';
const dark = 'rgb(0, 0, 0)';

async function journeys(name, browser) {
  const expect = (what, actual, wanted) => {
    if (actual !== wanted) problems.push(`${name}: ${what}: got ${JSON.stringify(actual)}, want ${JSON.stringify(wanted)}`);
  };
  // Each page in a context of its own, so what one remembers stays out of the next.
  const open = async ({ width = 1280, height = 900, scheme = 'light', motion = 'no-preference', path = '/guide/' } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, reducedMotion: motion });
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(`${name}: ${path}: ${error.message}`));
    await page.goto(`${base}${path}`);
    return page;
  };
  const close = (page) => page.context().close();
  const style = (page, selector, property) => page.$eval(selector, (element, key) => getComputedStyle(element).getPropertyValue(key), property);
  const has = (page, attribute) => page.evaluate((value) => document.documentElement.hasAttribute(value), attribute);
  const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme ?? null);

  // The system scheme decides until the reader pins one, which survives a reload.
  for (const [scheme, background] of [['light', light], ['dark', dark]]) {
    const page = await open({ scheme });
    expect(`${scheme} system: page background`, await style(page, 'html', 'background-color'), background);
    await close(page);
  }
  const themed = await open({ scheme: 'dark' });
  await themed.click('[data-quire-theme]');
  expect('the theme switch pins light', await theme(themed), 'light');
  expect('pinned light on a dark system', await style(themed, 'html', 'background-color'), light);
  await themed.reload();
  expect('pinned light is remembered', await theme(themed), 'light');
  expect('remembered light paints before the reader sees it', await style(themed, 'html', 'background-color'), light);
  await close(themed);

  // The desktop shell: the section bar, the section panel, the article and the
  // rail, and the menu collapses the panel alone and remembers it.
  // 1366 leaves room above the 80rem rail breakpoint for a native scrollbar.
  const desktop = await open({ width: 1366 });
  const columns = () => desktop.$eval('[data-quire-shell]', (shell) => getComputedStyle(shell).gridTemplateColumns.split(' ').length);
  expect('desktop shell has four columns', await columns(), 4);
  expect('desktop sidebar position', await style(desktop, '[data-quire-sidebar]', 'position'), 'sticky');
  expect('desktop rail display', await style(desktop, '[data-quire-rail]', 'display'), 'block');
  await desktop.click('[data-quire-menu]');
  expect('the menu collapses the section panel', await style(desktop, '[data-quire-sidebar]', 'display'), 'none');
  expect('the collapsed shell keeps the section bar, the article and the rail', await columns(), 3);
  await desktop.reload();
  expect('the collapsed sidebar is remembered', await has(desktop, 'data-sidebar-collapsed'), true);
  await desktop.click('[data-quire-menu]');
  expect('the menu restores the sidebar', await style(desktop, '[data-quire-sidebar]', 'display'), 'block');
  await close(desktop);

  // The phone drawer, the section bar and the panel together: off the page,
  // opened by the menu, closed by Escape.
  const phone = await open({ width: 375, motion: 'reduce' });
  const edge = (side) => phone.$eval('#quire-section-drawer', (element, key) => Math.round(element.getBoundingClientRect()[key]), side);
  if ((await edge('right')) > 0) problems.push(`${name}: the closed phone drawer is on the page`);
  // Against the layout width, not innerWidth: a native scrollbar narrows the first.
  const overflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
  expect('the phone page keeps the screen width', await phone.evaluate(overflow), 0);
  await phone.click('[data-quire-menu]');
  expect('the phone menu opens the drawer', await has(phone, 'data-sidebar-open'), true);
  expect('the open drawer starts at the left edge', await edge('left'), 0);
  await phone.keyboard.press('Escape');
  expect('Escape closes the drawer', await has(phone, 'data-sidebar-open'), false);
  expect('Escape returns focus to the menu', await phone.evaluate(() => document.activeElement?.hasAttribute('data-quire-menu')), true);
  await close(phone);
  for (const check of [checkSectionDrawer, checkDocsSections]) {
    try {
      await check(browser, base);
    } catch (error) {
      problems.push(`${name}: ${error.message}`);
    }
  }

  // Tabs: a link opens the hidden Windows panel. The arrow keys wrap, Home
  // and End reach the ends, and Tab leaves the row for the selected panel.
  const tabs = await open({ path: '/reading/#windows-path' });
  await tabs.waitForFunction(() => customElements.get('quire-tabs'));
  const shown = (name) => tabs.$$eval(`[role=tablist][aria-label="${name}"] ~ [role=tabpanel]:visible`,
    (panels) => panels.map((panel) => panel.dataset.label).join());
  expect('a link opens the Windows panel', await shown('Platform'), 'Windows');
  const platform = tabs.getByRole('tablist', { name: 'Platform' });
  await platform.getByRole('tab', { name: 'Windows' }).focus();
  const step = async (key, label) => {
    await tabs.keyboard.press(key);
    expect(`${key} focuses the selected tab`, (await platform.locator('[aria-selected=true]:focus').allTextContents()).join(), label);
    expect(`${key} shows the selected panel`, await shown('Platform'), label);
  };
  await step('ArrowRight', 'macOS');
  await step('ArrowRight', 'Linux');
  await step('End', 'Windows');
  await step('Home', 'macOS');
  await step('ArrowLeft', 'Windows');
  expect('only Windows is a tab stop', await platform.getByRole('tab').evaluateAll((buttons) =>
    buttons.filter((button) => button.tabIndex >= 0).map((button) => button.textContent).join()), 'Windows');
  await tabs.keyboard.press('Tab');
  expect('Tab moves to the Windows panel', await tabs.locator('[role=tabpanel][data-label=Windows]:focus').isVisible(), true);

  // Both package manager sets follow the choice and remember it on reload.
  await tabs.getByRole('tab', { name: 'pnpm' }).first().click();
  expect('both package managers switch to pnpm', await shown('Package manager'), 'pnpm,pnpm');
  await tabs.reload();
  await tabs.waitForFunction(() => customElements.get('quire-tabs'));
  expect('both package managers remember pnpm', await shown('Package manager'), 'pnpm,pnpm');
  await close(tabs);

  // Search the built Pagefind index from the guide. "clipboard" finds Page
  // shell, so Enter has to navigate to a different page.
  const search = await open();
  search.setDefaultTimeout(15000);
  try {
    await search.waitForFunction(() => document.querySelector('[data-quire-search]') && !document.querySelector('astro-island[ssr]'));
    await search.keyboard.press('Control+K');
    await search.waitForSelector('[role=dialog] input:focus');
    await search.keyboard.type('clipboard');
    await search.getByRole('option', { name: /^Page shell/ }).waitFor();
    await search.keyboard.press('ArrowDown');
    await Promise.all([search.waitForURL(`${base}/shell/`), search.keyboard.press('Enter')]);
    expect('Enter opens the Page shell result', await search.textContent('h1'), 'Page shell');
  } catch (error) {
    problems.push(`${name}: search: ${error.message}`);
  }
  await close(search);

  // Diagrams: static SVG from the build, and mermaid.js drawing the rest in this engine.
  const diagrams = await open({ path: '/diagrams/' });
  const inBrowser = '[data-quire-mermaid] > figure[data-quire-drawn="browser"]';
  expect('diagrams drawn at build time', await diagrams.locator('.quire-prose figure.quire-diagram:not([data-quire-drawn]) > svg').count(), 3);
  try {
    await diagrams.waitForFunction((selector) => document.querySelectorAll(`${selector} > svg`).length === 2, inBrowser, { timeout: 15000 });
  } catch {
    problems.push(`${name}: mermaid.js drew ${await diagrams.locator(`${inBrowser} > svg`).count()} of the 2 diagrams left to the browser`);
  }
  await close(diagrams);

  // At 1280px WebKit used to cross xl when a modal removed the 6px page
  // scrollbar. Check the article behind the overlay as well as after Escape.
  for (const [modal, path, trigger] of [
    ['Dialog', '/dialog/', '[data-edit-note]'],
    ['Search', '/dialog/', '[data-quire-search]'],
    ['GlossaryDefinition', '/glossary-tools/', '[data-term="callout"]'],
  ]) {
    const page = await open({ path, width: 1280, height: 600 });
    page.setDefaultTimeout(5000);
    try {
      await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
      // Search stays in the header as the reader moves down the article.
      await page.focus(trigger);
      await page.$eval(modal === 'Search' ? 'article' : trigger, (element) =>
        element.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const place = () => page.$eval('article', async (article) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const { x, y, width, height } = article.getBoundingClientRect();
        return { scrollY, x, y, width, height };
      });
      const before = await place();
      expect(`${modal}: the reader has scrolled down`, before.scrollY > 0, true);
      const checkPlace = async (step) => {
        const after = await place();
        for (const property of Object.keys(before)) {
          expect(`${modal} ${step} at xl: article ${property}`, after[property], before[property]);
        }
      };
      await page.keyboard.press('Enter');
      await page.waitForSelector('[role=dialog] :focus');
      await checkPlace('open');
      await page.keyboard.press('Escape');
      await page.waitForSelector(`${trigger}:focus`);
      await checkPlace('closed');
    } catch (error) {
      problems.push(`${name}: ${modal} at xl: ${error.message}`);
    }
    await close(page);
  }

  // Dialog: focus trapping, Escape and focus return, which engines handle differently.
  try {
    await checkDialog(browser, base);
  } catch (error) {
    problems.push(`${name}: ${error.message}`);
  }

  // Popover: Tab leaves the panel, and an outside click keeps its destination.
  try {
    await checkPopover(browser, base);
  } catch (error) {
    problems.push(`${name}: ${error.message}`);
  }

  // Tooltip: hover, focus, Escape and touch, whose events engines order differently.
  try {
    await checkTooltip(browser, base);
  } catch (error) {
    problems.push(`${name}: ${error.message}`);
  }

  // Lightbox: focus return, Escape, print and a phone, over diagrams drawn at build time and by mermaid.js.
  try {
    await checkLightbox(browser, base);
  } catch (error) {
    problems.push(`${name}: ${error.message}`);
  }
}

const ran = [];
try {
  for (const name of names) {
    let browser;
    try {
      browser = await playwright[name].launch();
    } catch (error) {
      // Playwright frames its reason in a box; keep the words.
      const reason = error.message.replace(/[╔╗╚╝║═]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
      problems.push(`${name}: the browser does not start (${reason}); run npx playwright install --with-deps ${name}, or leave it out of BROWSERS`);
      continue;
    }
    try {
      await journeys(name, browser);
      ran.push(name);
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}

if (problems.length > 0) {
  console.error(`check-cross-browser: ${problems.length} problem(s)\n${problems.map((problem) => `- ${problem}`).join('\n')}`);
  process.exit(1);
}
console.log(`check-cross-browser: themes, theme switch, desktop shell and menu, phone drawer, the documentation site's section bar, tabs, search, diagrams, Dialog, Popover, Tooltip and Lightbox ok in ${ran.join(' and ')}`);
