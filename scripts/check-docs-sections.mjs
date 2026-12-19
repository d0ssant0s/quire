// Walk quire's documentation site in section-bar mode, the way a reader
// moves through it. On a desktop the section bar lists the site's five
// sections and the panel the current one's pages; following an entry opens
// the section's first page, whose breadcrumbs, search filter and previous and
// next links come from the same tree; the menu collapses the panel alone, and
// the next section opens collapsed. On a phone the drawer holds the section
// bar beside the panel, focuses the current page, switches sections and
// closes with Escape. check-browser.mjs checks on every page that the section
// bar, the breadcrumbs, the search filter and PageNav agree.
//
// checkDocsSections takes a Playwright browser and the address the built
// example is served at; it throws listing every failure. check-browser.mjs
// and check-cross-browser.mjs run it.

export async function checkDocsSections(browser, base) {
  const problems = [];
  const expect = (what, actual, wanted) => {
    if (actual !== wanted) problems.push(`${what}: got ${JSON.stringify(actual)}, want ${JSON.stringify(wanted)}`);
  };
  const open = async (path, { width = 1440, height = 900 } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    context.setDefaultTimeout(10000);
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(`${path}: ${error.message}`));
    await page.goto(`${base}${path}`);
    page.done = () => context.close();
    return page;
  };
  const follow = (page, path, action) => Promise.all([page.waitForURL(`${base}${path}`), action]);
  const shown = (page, selector) => page.$eval(selector, (element) => element.getBoundingClientRect().width > 0 && getComputedStyle(element).visibility !== 'hidden');
  // What the navigation says about the page: the section bar's entries and
  // its current one, the panel's name and links, and what derives from the tree.
  const where = (page) => page.evaluate(() => {
    const texts = (selector, read = (element) => element.textContent.trim()) => [...document.querySelectorAll(selector)].map(read).join('|');
    return {
      entries: texts('[data-quire-section-nav] a', (link) => link.title),
      firsts: texts('[data-quire-section-nav] a', (link) => link.getAttribute('href')),
      section: document.querySelector('[data-quire-section-nav] [aria-current]')?.title ?? null,
      panel: document.querySelector('[data-quire-sidebar] nav')?.getAttribute('aria-label') ?? null,
      pages: texts('[data-quire-sidebar] nav a', (link) => link.getAttribute('href')),
      current: document.querySelector('[data-quire-sidebar] [aria-current=page]')?.getAttribute('href') ?? null,
      trail: texts('.quire-breadcrumbs li'),
      filter: document.querySelector('meta[data-pagefind-filter]')?.content ?? null,
      previous: document.querySelector('.quire-page-nav [rel=prev]')?.getAttribute('href') ?? null,
      next: document.querySelector('.quire-page-nav [rel=next]')?.getAttribute('href') ?? null,
    };
  });
  const expectWhere = (what, actual, wanted) => {
    for (const [key, value] of Object.entries(wanted)) expect(`${what}: ${key}`, actual[key], value);
  };
  const columns = (page) => page.$eval('[data-quire-shell]', (shell) => getComputedStyle(shell).gridTemplateColumns.split(' ').length);

  try {
    // The home page: the five sections, Start current, its four pages in the panel.
    const desktop = await open('/');
    expectWhere('home', await where(desktop), {
      entries: 'Start|Components|Writing|Localization|Reference',
      firsts: '/|/shell/|/guide/|/localization/|/glossary/',
      section: 'Start',
      panel: 'Start',
      pages: '/|/install/|/compose/|/theming/',
      current: '/',
      filter: 'Start',
      next: '/install/',
    });
    expect('home: section bar, panel and article', await columns(desktop), 3);

    // A section switch opens the section's first page; everything follows it.
    await follow(desktop, '/shell/', desktop.click('[data-quire-section-nav] a[title=Components]'));
    expectWhere('switched to Components', await where(desktop), {
      section: 'Components',
      panel: 'Components',
      pages: '/shell/|/reading/|/search/|/glossary-tools/|/dialog/|/popover/|/tooltip/|/lightbox/',
      current: '/shell/',
      trail: 'Home|Components|Page shell',
      filter: 'Components',
      previous: '/theming/',
      next: '/reading/',
    });
    expect('Components: section bar, panel, article and rail', await columns(desktop), 4);

    // The menu collapses the panel alone; the section bar stays and still switches.
    await desktop.click('[data-quire-menu]');
    expect('collapsed: the panel is hidden', await shown(desktop, '[data-quire-sidebar]'), false);
    expect('collapsed: the section bar stays', await shown(desktop, '[data-quire-section-bar]'), true);
    expect('collapsed: section bar, article and rail', await columns(desktop), 3);
    await follow(desktop, '/guide/', desktop.click('[data-quire-section-nav] a[title=Writing]'));
    expect('collapsed: the next section opens collapsed', await shown(desktop, '[data-quire-sidebar]'), false);
    expect('collapsed: the followed entry is current', (await where(desktop)).section, 'Writing');
    await desktop.click('[data-quire-menu]');
    expect('shown again: the panel', await shown(desktop, '[data-quire-sidebar]'), true);
    expectWhere('shown again', await where(desktop), { panel: 'Writing', pages: '/guide/|/diagrams/', current: '/guide/' });
    await desktop.done();

    // The phone drawer: the section bar beside the panel, focus on the current
    // page, a section switch from the bar, and Escape back to the menu.
    const phone = await open('/reading/', { width: 375, height: 800 });
    const settle = () => phone.waitForFunction(() => !document.querySelector('[data-quire-shell]').getAnimations({ subtree: true }).length);
    const focused = () => phone.evaluate(() => {
      const element = document.activeElement;
      if (element?.hasAttribute('data-quire-menu')) return 'menu';
      const box = element?.closest('[data-quire-section-bar]') ? 'bar' : element?.closest('[data-quire-sidebar]') ? 'panel' : 'page';
      return `${box} ${element?.getAttribute('href') ?? element?.tagName}`;
    });
    expect('phone: the page fits', await phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    expect('phone: the drawer starts closed', await shown(phone, '[data-quire-section-bar]'), false);
    await phone.click('[data-quire-menu]');
    await settle();
    const bar = await phone.$eval('[data-quire-section-bar]', (element) => element.getBoundingClientRect().toJSON());
    const panel = await phone.$eval('[data-quire-sidebar]', (element) => element.getBoundingClientRect().toJSON());
    expect('phone drawer: the section bar at the left edge', Math.round(bar.left), 0);
    expect('phone drawer: the panel beside the section bar', Math.round(panel.left), Math.round(bar.right));
    expect('phone drawer: focus on the current page', await focused(), 'panel /reading/');
    expectWhere('phone drawer', await where(phone), { section: 'Components', panel: 'Components' });
    await follow(phone, '/localization/', phone.click('[data-quire-section-nav] a[title=Localization]'));
    await phone.click('[data-quire-menu]');
    await settle();
    expect('phone drawer, switched: focus on the section\'s first page', await focused(), 'panel /localization/');
    expectWhere('phone drawer, switched', await where(phone), { section: 'Localization', panel: 'Localization', pages: '/localization/|/localized/' });
    await phone.keyboard.press('Escape');
    await settle();
    expect('phone drawer: Escape closes it', await shown(phone, '[data-quire-section-bar]'), false);
    expect('phone drawer: Escape returns focus to the menu', await focused(), 'menu');
    await phone.done();
  } catch (error) {
    problems.push(error.message.split('\n')[0]);
  }

  if (problems.length) throw new Error(`check-docs-sections:\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
}
