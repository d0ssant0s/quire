// Check the reading components on the example's /reading/ page in a real
// browser: callouts and their tones in both themes, breadcrumbs, previous and
// next links, tabs (structure, pointer, keyboard and focus, synced and
// remembered sets, independent and nested sets, links into a hidden panel),
// the page without scripting, the printed page, and a phone's width; and on
// /diagrams/, that a printed diagram fits the paper.
//
// checkReading takes a Playwright browser and the address the example is
// served at; it throws listing every failure. checkReadingInDev runs the same
// checks against `astro dev`, which marks up the components' HTML differently
// from a build. Run on its own, after `npm run build`, the script serves the
// build itself and then starts `astro dev` on a free local port:
//
//   node scripts/check-reading.mjs
//
// CHROMIUM names a Chromium binary to use, as for check-browser.mjs.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export async function checkReading(browser, base) {
  const problems = [];
  const fail = () => {
    throw new Error(`check-reading:\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
  };
  const expect = (what, actual, wanted) => {
    if (actual !== wanted) problems.push(`${what}: got ${JSON.stringify(actual)}, want ${JSON.stringify(wanted)}`);
  };
  const open = async ({ width = 1280, height = 900, scheme = 'light', theme, hash = '', javaScriptEnabled = true } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, javaScriptEnabled });
    const page = await context.newPage();
    await page.goto(`${base}/reading/${hash}`);
    if (theme) await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
    if (javaScriptEnabled) await page.waitForFunction(() => customElements.get('quire-tabs'));
    page.done = () => context.close();
    return page;
  };
  const style = (page, selector, property, pseudo = null) =>
    page.$eval(selector, (element, [name, part]) => getComputedStyle(element, part).getPropertyValue(name), [property, pseudo]);
  // Each set by its tab row's name: the labels, the selected one, and the
  // labels of the panels on screen.
  const sets = (page) => page.$$eval('quire-tabs', (all) => all.map((set) => {
    const list = set.querySelector(':scope > [role=tablist]');
    const tabs = [...(list?.children ?? [])];
    const shown = tabs.filter((tab) => getComputedStyle(document.getElementById(tab.getAttribute('aria-controls'))).display !== 'none');
    return {
      name: list?.getAttribute('aria-label') ?? null,
      selected: tabs.filter((tab) => tab.getAttribute('aria-selected') === 'true').map((tab) => tab.textContent).join(),
      shown: shown.map((tab) => tab.textContent).join(),
    };
  }));
  const set = async (page, name, index = 0) => (await sets(page)).filter((entry) => entry.name === name)[index];
  const tab = (name, label, index = 0) => `xpath=(//quire-tabs/div[@role="tablist"][@aria-label="${name}"])[${index + 1}]/button[normalize-space()="${label}"]`;

  // Structure: every tab names its panel and every panel its tab; one tab of
  // each set is selected, a stop for Tab, and its panel alone shows.
  {
    const page = await open();
    const links = await page.$$eval('[role=tab]', (tabs) => tabs.map((tab) => {
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      return panel?.getAttribute('role') === 'tabpanel' && panel.getAttribute('aria-labelledby') === tab.id && panel.dataset.label === tab.textContent;
    }));
    expect('tabs on the page', links.length, 14);
    // With no tabs at all, the checks that use them could only time out.
    if (!links.length) await page.done().then(fail);
    expect('every tab and panel name each other', links.every(Boolean), true);
    expect('tab stops per set', await page.$$eval('quire-tabs', (all) => all.map((set) => set.querySelectorAll(':scope > [role=tablist] > [tabindex="0"]').length).join()), '1,1,1,1,1,1');
    for (const entry of await sets(page)) expect(`${entry.name}: the selected panel alone shows`, entry.shown, entry.selected);
    expect('a label with markup characters is text', await page.textContent(tab('Exchange', 'Request & headers')), 'Request & headers');
    expect('copy controls reach code in panels', await page.$$eval('quire-tabs pre.astro-code', (blocks) => blocks.every((block) => block.parentElement.querySelector('.quire-copy-control'))), true);

    // Callouts: a note each, the default English titles or the site's own.
    const callouts = await page.$$eval('article [role=note].quire-callout', (all) => all.map((callout) => `${callout.dataset.type}:${callout.querySelector('.quire-callout-title')?.textContent ?? '-'}`));
    expect('callouts', callouts.join(), 'note:Note,tip:Tip,important:Important,warning:Before you upgrade,caution:Caution,note:-,tip:Tip');
    expect('a warning title takes the warn tone', await style(page, '.quire-callout[data-type=warning] .quire-callout-title', 'color'), 'rgb(180, 83, 9)');
    expect('a caution title takes the danger tone', await style(page, '.quire-callout[data-type=caution] .quire-callout-title', 'color'), 'rgb(138, 31, 31)');

    // Breadcrumbs: links up the trail, then the current page as text.
    const trail = await page.$$eval('nav[aria-label=Breadcrumb] li', (items) => items.map((item) => `${item.querySelector('a') ? 'a' : 'text'}:${item.textContent}`));
    expect('breadcrumb trail', trail.join(), 'a:Home,text:Reading,text:Reading components');
    expect('the last breadcrumb is the current page', await page.textContent('nav[aria-label=Breadcrumb] [aria-current=page]'), 'Reading components');

    // Previous and next follow the navigation tree, side by side.
    expect('previous page', await page.getAttribute('nav[aria-label=Pages] a[rel=prev]', 'href'), '/diagrams/');
    expect('next page', await page.getAttribute('nav[aria-label=Pages] a[rel=next]', 'href'), '/glossary/');
    expect('previous and next side by side', await page.$eval('.quire-page-nav', (nav) => getComputedStyle(nav).gridTemplateColumns.split(' ').length), 2);
    await page.done();
  }

  // Pointer: a set changes alone; synced sets follow and the choice is
  // remembered across pages.
  {
    const page = await open();
    await page.click(tab('Platform', 'Windows'));
    expect('a click selects its tab', (await set(page, 'Platform')).shown, 'Windows');
    expect('a nested set keeps its own choice', (await set(page, 'Distribution')).selected, 'Debian');
    expect('an independent set is untouched', (await set(page, 'Exchange')).selected, 'Request & headers');
    await page.click(tab('Package manager', 'pnpm'));
    expect('the clicked set changes', (await set(page, 'Package manager', 0)).shown, 'pnpm');
    expect('a synced set follows', (await set(page, 'Package manager', 1)).shown, 'pnpm');
    expect('the choice is stored', await page.evaluate(() => localStorage.getItem('quire-tabs-package-manager')), 'pnpm');
    await page.reload();
    await page.waitForFunction(() => customElements.get('quire-tabs'));
    expect('a stored choice is restored', `${(await set(page, 'Package manager', 0)).shown}/${(await set(page, 'Package manager', 1)).shown}`, 'pnpm/pnpm');
    expect('an unsynced set starts at its first tab', (await set(page, 'Platform')).selected, 'macOS');
    await page.done();
  }

  // Keyboard: arrows move and select, wrapping at the ends; Home and End
  // reach them; Tab then goes to the panel; focus is drawn.
  {
    const page = await open();
    await page.focus(tab('Platform', 'macOS'));
    const focused = () => page.evaluate(() => `${document.activeElement.getAttribute('role')}:${document.activeElement.textContent.trim().slice(0, 12)}`);
    const step = async (key, wanted) => {
      await page.keyboard.press(key);
      expect(`${key} focuses`, await focused(), `tab:${wanted}`);
      expect(`${key} selects`, (await set(page, 'Platform')).shown, wanted);
    };
    await step('ArrowRight', 'Linux');
    await step('ArrowLeft', 'macOS');
    await step('ArrowLeft', 'Windows');
    await step('ArrowRight', 'macOS');
    await step('End', 'Windows');
    await step('Home', 'macOS');
    expect('a focused tab draws its ring', await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
    await page.keyboard.press('Tab');
    expect('Tab moves to the panel', await page.evaluate(() => document.activeElement.getAttribute('aria-labelledby') === document.querySelector('[role=tab][aria-selected=true][data-value=macOS]').id), true);
    await page.done();
  }

  // A link into a hidden panel opens it, and the target is on screen.
  {
    const page = await open({ hash: '#windows-path' });
    await page.waitForFunction(() => document.getElementById('windows-path').getBoundingClientRect().height > 0);
    expect('a link opens the panel holding its target', (await set(page, 'Platform')).shown, 'Windows');
    await page.waitForTimeout(100);
    expect('the target is scrolled into view', await page.$eval('#windows-path', (target) => {
      const box = target.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight;
    }), true);
    await page.done();
  }

  // Without scripting every panel shows under its label, and no tab row.
  {
    const page = await open({ javaScriptEnabled: false });
    expect('without scripting every panel shows', await page.$$eval('[role=tabpanel]', (panels) => panels.filter((panel) => getComputedStyle(panel).display === 'none').length), 0);
    expect('without scripting the tab row is left out', await style(page, '[role=tablist]', 'display'), 'none');
    expect('without scripting a panel shows its label', await style(page, '[data-label="Request & headers"]', 'content', '::before'), '"Request & headers"');
    await page.done();
  }

  // Themes: callouts follow the switch, and so does code in tabs.
  {
    const light = await open({ theme: 'light' });
    const dark = await open({ theme: 'dark' });
    const background = (page) => style(page, '.quire-callout[data-type=tip]', 'background-color');
    if ((await background(light)) === (await background(dark))) problems.push('a callout keeps its light background in the dark theme');
    expect('a warning title in the dark theme', await style(dark, '.quire-callout[data-type=warning] .quire-callout-title', 'color'), 'rgb(251, 191, 36)');
    const tokenColour = (page) => page.$$eval('quire-tabs pre.astro-code span[style]', (spans) => {
      const token = spans.find((span) => /--shiki-dark:/.test(span.getAttribute('style')) && span.style.color && !span.getAttribute('style').toLowerCase().includes(`--shiki-dark:${span.style.color}`));
      return token ? getComputedStyle(token).color : null;
    });
    const lightCode = await tokenColour(light);
    if (lightCode === null) problems.push('no code token in the tabs differs between themes');
    else if (lightCode === (await tokenColour(dark))) problems.push('code in tabs keeps its light colours in the dark theme');

    // Print: light whatever the theme, the article alone on the full width,
    // every panel, wrapped code and whole tables.
    await dark.emulateMedia({ media: 'print' });
    expect('print is light in the dark theme', await style(dark, 'html', 'background-color'), 'rgb(252, 252, 252)');
    if (lightCode !== null) expect('printed code takes its light colours', await tokenColour(dark), lightCode);
    for (const [what, selector] of [['header', 'header:has([data-quire-theme])'], ['sidebar', '[data-quire-sidebar]'], ['rail', '[data-quire-rail]'], ['contents disclosure', '[data-quire-narrow-contents]'], ['previous and next', '.quire-page-nav'], ['copy controls', '.quire-copy-control'], ['tab rows', '[role=tablist]']]) {
      const shown = await dark.$$eval(selector, (elements) => elements.filter((element) => getComputedStyle(element).display !== 'none').length);
      expect(`print leaves out the ${what}`, shown, 0);
    }
    expect('print keeps the breadcrumbs', await style(dark, '.quire-breadcrumbs', 'display'), 'block');
    expect('print shows every panel', await dark.$$eval('[role=tabpanel]', (panels) => panels.filter((panel) => getComputedStyle(panel).display === 'none').length), 0);
    expect('print labels each panel', await style(dark, '[data-label="Fedora"]', 'content', '::before'), '"Fedora"');
    expect('print gives the article the full width', await dark.$eval('[data-quire-main]', (main) => Math.round(main.getBoundingClientRect().width) >= innerWidth - 20), true);
    expect('printed code wraps', await style(dark, '.quire-prose pre', 'white-space'), 'pre-wrap');
    expect('a printed table is a table', await style(dark, '.quire-prose table', 'display'), 'table');
    expect('a printed link shows its address', await style(dark, '.quire-prose a[href^="https:"]', 'content', '::after'), '" (https://astro.build)"');
    await light.done();
    await dark.done();
  }

  // A phone: nothing widens the page, and previous and next stack.
  {
    const page = await open({ width: 375 });
    expect('phone: the page keeps its width', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    expect('phone: previous and next stack', await page.$eval('.quire-page-nav', (nav) => getComputedStyle(nav).gridTemplateColumns.split(' ').length), 1);
    await page.done();
  }

  // Diagrams on paper: one wider than the paper shrinks to fit it, though on
  // screen it stops at three quarters of its size and its frame scrolls.
  {
    const context = await browser.newContext({ viewport: { width: 688, height: 900 } });
    const page = await context.newPage();
    await page.goto(`${base}/diagrams/`);
    await page.waitForFunction(() => [...document.querySelectorAll('[data-quire-mermaid]')].every((block) => block.querySelector(':scope > figure.quire-diagram > svg')));
    const diagrams = () => page.$$eval('.quire-prose figure.quire-diagram', (figures) => figures.map((figure) => {
      const svg = figure.querySelector(':scope > svg');
      return {
        overflow: figure.scrollWidth - figure.clientWidth,
        scale: svg.getBoundingClientRect().width / parseFloat(getComputedStyle(svg).getPropertyValue('--diagram-width')),
      };
    }));
    const screen = await diagrams();
    expect('diagrams on the page', screen.length, 5);
    expect('on screen a diagram shrinks no further than three quarters', screen.every(({ scale }) => scale >= 0.749), true);
    expect('on screen a diagram too wide for the column scrolls', screen.some(({ overflow }) => overflow > 0), true);
    await page.emulateMedia({ media: 'print' });
    const paper = await diagrams();
    expect('a printed diagram fits the paper', paper.map(({ overflow }) => overflow).join(), paper.map(() => 0).join());
    await context.close();
  }

  if (problems.length) fail();
}

/** checkReading against the example under `astro dev`, on a free local port. */
export async function checkReadingInDev(browser) {
  const { dev } = await import('astro');
  const server = await dev({
    root: fileURLToPath(new URL('../examples/basic/', import.meta.url)),
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0 },
  });
  try {
    const base = `http://127.0.0.1:${server.address.port}`;
    // Let the first visits compile the pages and optimise their scripts, so
    // a reload Vite makes for a newly found dependency comes before the checks.
    const page = await browser.newPage();
    for (const path of ['/reading/', '/diagrams/']) await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
    await page.close();
    await checkReading(browser, base);
  } catch (error) {
    const detail = error.message.replace(/^check-reading:/, '');
    error.message = `check-reading (astro dev):${detail.startsWith('\n') ? '' : ' '}${detail}`;
    throw error;
  } finally {
    await server.stop();
  }
}

// On its own: serve the built example and check it, then check `astro dev`.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const site = new URL('../examples/basic/dist/', import.meta.url).pathname;
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };
  const server = createServer((request, response) => {
    let path = join(site, decodeURIComponent(new URL(request.url, 'http://x').pathname));
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
    if (!path.startsWith(site) || !existsSync(path)) return response.writeHead(404).end();
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    createReadStream(path).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  try {
    await checkReading(browser, `http://127.0.0.1:${server.address().port}`);
    await checkReadingInDev(browser);
    console.log('check-reading: callouts, breadcrumbs, previous and next, tabs (keyboard, sync, nesting, links), no scripting, print, printed diagrams and phone ok, built and under astro dev');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
}
