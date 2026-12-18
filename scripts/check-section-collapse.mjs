// Check collapsing beside the section bar at desktop width on the example's
// /fixtures/sections/ pages: the menu button and Ctrl+B hide and show the
// section panel alone, the section bar staying in place and usable; the
// header takes the site's name back while the panel is collapsed; the button's
// aria-expanded and icon follow; the state is restored on the next page before
// any of the body is parsed, so it never flashes open. On the top-level
// Changelog page, which has no panel, the menu button is hidden and Ctrl+B
// does nothing. The shell fixture, without a section bar, collapses as before.
//
// checkSectionCollapse takes a Playwright browser and the address the built
// example is served at; it throws listing every failure. check-browser.mjs
// runs it.

export async function checkSectionCollapse(browser, base) {
  const problems = [];
  const expect = (what, actual, wanted) => {
    if (actual !== wanted) problems.push(`${what}: got ${JSON.stringify(actual)}, want ${JSON.stringify(wanted)}`);
  };
  // Every page records whether the root was already collapsed when the parser
  // inserted the shell: no script in the body has run by then, so a state set
  // later would show the panel first.
  const recordEarly = () => {
    new MutationObserver((records, observer) => {
      if (!document.querySelector('[data-quire-shell]')) return;
      window.quireCollapsedEarly = document.documentElement.hasAttribute('data-sidebar-collapsed');
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  };
  const open = async (path, { width = 1440, height = 900 } = {}) => {
    const context = await browser.newContext({ viewport: { width, height } });
    context.setDefaultTimeout(5000);
    await context.addInitScript(recordEarly);
    const page = await context.newPage();
    await page.goto(`${base}${path}`);
    page.done = () => context.close();
    return page;
  };
  const box = (page, selector) => page.$eval(selector, (element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { left, top, width, height };
  });
  const shown = (page, selector) => page.$eval(selector, (element) => element.getBoundingClientRect().width > 0 && getComputedStyle(element).display !== 'none');
  const columns = (page) => page.$eval('[data-quire-shell]', (shell) => getComputedStyle(shell).gridTemplateColumns);
  const headerMargin = (page) => page.$eval('[data-quire-frame] > header', (header) => getComputedStyle(header).marginLeft);
  const collapsed = (page) => page.evaluate(() => document.documentElement.hasAttribute('data-sidebar-collapsed'));
  const stored = (page) => page.evaluate(() => localStorage.getItem('quire-sidebar'));
  const early = (page) => page.evaluate(() => window.quireCollapsedEarly);
  // What a reader sees on a page with a panel, one value per part.
  const state = async (page) => ({
    panel: await shown(page, '[data-quire-sidebar]'),
    handle: await shown(page, '[data-quire-resize]'),
    bar: JSON.stringify(Object.values(await box(page, '[data-quire-section-bar]')).map(Math.round)),
    columns: await columns(page),
    expanded: await page.getAttribute('[data-quire-menu]', 'aria-expanded'),
    icon: (await shown(page, '[data-quire-menu-icon=close]')) ? 'close' : (await shown(page, '[data-quire-menu-icon=open]')) ? 'open' : 'none',
    brandCell: await shown(page, '[data-quire-sidebar-brand]'),
    headerBrand: await shown(page, 'header [data-quire-brand]'),
    header: await headerMargin(page),
  });
  const expectState = (what, actual, wanted) => {
    for (const [key, value] of Object.entries(wanted)) expect(`${what}: ${key}`, actual[key], value);
  };
  const panelShown = {
    panel: true, handle: true, bar: '[0,52,80,848]', columns: '80px 256px 856px 248px',
    expanded: 'true', icon: 'close', brandCell: true, headerBrand: false, header: '336px',
  };
  const panelCollapsed = {
    panel: false, handle: false, bar: '[0,0,80,900]', columns: '80px 1112px 248px',
    expanded: 'false', icon: 'open', brandCell: false, headerBrand: true, header: '80px',
  };
  const sections = '/fixtures/sections';

  // The menu button hides and shows the panel alone; the section bar stays,
  // the article widens and the header takes the name back.
  {
    const page = await open(`${sections}/install/`);
    expectState('expanded', await state(page), panelShown);
    await page.click('[data-quire-menu]');
    expectState('menu button collapses the panel', await state(page), panelCollapsed);
    expect('menu button: the choice is stored', await stored(page), 'collapsed');
    expect('menu button: the section bar keeps its entries', await page.$$eval('[data-quire-section-bar] a', (links) => links.map((link) => Math.round(link.getBoundingClientRect().width)).join()), '71,71,71,71');
    await page.click('[data-quire-menu]');
    expectState('menu button shows the panel again', await state(page), panelShown);
    expect('menu button: the shown panel is stored', await stored(page), '');

    // Ctrl+B does the same, except while typing in a field.
    await page.keyboard.press('Control+b');
    expectState('Ctrl+B collapses the panel', await state(page), panelCollapsed);
    await page.evaluate(() => document.querySelector('main').append(Object.assign(document.createElement('input'), { id: 'typing' })));
    await page.focus('#typing');
    await page.keyboard.press('Control+b');
    expect('Ctrl+B while typing leaves the panel collapsed', await collapsed(page), true);
    await page.focus('[data-quire-section-bar] a');
    await page.keyboard.press('Control+b');
    expectState('Ctrl+B shows the panel again', await state(page), panelShown);

    // The collapsed state survives a reload, set before the body is parsed.
    await page.click('[data-quire-menu]');
    await page.reload();
    expect('reload: collapsed before the shell is parsed', await early(page), true);
    expectState('reload: restored collapsed', await state(page), panelCollapsed);

    // The section bar stays usable: an entry opens its section, still collapsed.
    await Promise.all([page.waitForURL(`${base}${sections}/reference/1/`), page.click('[data-quire-section-bar] a[title=Reference]')]);
    expect('collapsed: the followed entry is current', await page.$eval('[data-quire-section-bar] [aria-current]', (link) => link.title), 'Reference');
    expect('collapsed: the next page starts collapsed before the shell is parsed', await early(page), true);
    expectState('collapsed: the next page keeps the panel collapsed', await state(page), panelCollapsed);
    await page.click('[data-quire-menu]');
    expect('collapsed: the panel shows the followed section', await page.$eval('[data-quire-sidebar] nav', (nav) => nav.getAttribute('aria-label')), 'Reference');
    await page.reload();
    expect('reload after showing the panel: not collapsed early', await early(page), false);
    expectState('reload after showing the panel: restored expanded', await state(page), panelShown);
    await page.done();
  }

  // A top-level page has no panel: the menu button is hidden on a desktop and
  // Ctrl+B does nothing, leaving the stored choice for the other pages.
  {
    const page = await open(`${sections}/changelog/`);
    expect('top-level page: the menu button is hidden', await shown(page, '[data-quire-menu]'), false);
    await page.evaluate(() => addEventListener('keydown', (event) => { window.quireShortcutTaken = event.defaultPrevented; }));
    await page.keyboard.press('Control+b');
    expect('top-level page: Ctrl+B is left to the browser', await page.evaluate(() => window.quireShortcutTaken), false);
    expect('top-level page: Ctrl+B collapses nothing', await collapsed(page), false);
    expect('top-level page: Ctrl+B stores nothing', await stored(page), null);
    await page.$eval('[data-quire-menu]', (button) => button.click());
    expect('top-level page: a scripted press collapses nothing', await collapsed(page), false);
    await page.evaluate(() => localStorage.setItem('quire-sidebar', 'collapsed'));
    await page.reload();
    expect('top-level page, collapsed elsewhere: the button stays hidden', await shown(page, '[data-quire-menu]'), false);
    expect('top-level page, collapsed elsewhere: the columns', await columns(page), '80px 1112px 248px');
    expect('top-level page, collapsed elsewhere: the header keeps the name', await shown(page, 'header [data-quire-brand]'), true);
    await page.keyboard.press('Control+b');
    expect('top-level page, collapsed elsewhere: Ctrl+B keeps the stored choice', await stored(page), 'collapsed');
    await page.done();
  }
  // Below the desktop width the button stays for the drawer.
  {
    const page = await open(`${sections}/changelog/`, { width: 375 });
    expect('top-level page on a phone: the menu button shows', await shown(page, '[data-quire-menu]'), true);
    await page.done();
  }

  // Without the section bar, the menu button collapses the whole sidebar as before.
  {
    const page = await open('/fixtures/shell/');
    expect('without the section bar: the menu button shows', await shown(page, '[data-quire-menu]'), true);
    await page.keyboard.press('Control+b');
    expect('without the section bar: Ctrl+B collapses the sidebar', await shown(page, '[data-quire-sidebar]'), false);
    expect('without the section bar: the article and rail take the width', await columns(page), '1192px 248px');
    expect('without the section bar: the header starts at the edge', await headerMargin(page), '0px');
    expect('without the section bar: the header takes the name back', await shown(page, 'header [data-quire-brand]'), true);
    await page.reload();
    expect('without the section bar: collapsed before the shell is parsed', await early(page), true);
    expect('without the section bar: aria-expanded after a reload', await page.getAttribute('[data-quire-menu]', 'aria-expanded'), 'false');
    await page.done();
  }

  if (problems.length) throw new Error(`check-section-collapse:\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
}
