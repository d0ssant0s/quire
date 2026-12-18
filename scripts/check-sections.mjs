// Check the section bar and the section panel at desktop width on the
// example's /fixtures/sections/ pages: an entry for each top-level item, its
// icon above a label of up to two lines, its link to the section's first page
// and the mark on the current section; the panel holding only that section's
// tree under its name, in the sidebar's row style, with groups remembered and
// the current page scrolled into view; a top-level page without a panel; the
// handle sizing the panel alone and leaving the article 640px; the brand
// across both columns of a framed header; the two landmarks and the keyboard
// order. The crowded fixture, /fixtures/sections-crowded/, has a section bar
// taller than the window and a section name too long for two lines: the label
// is clamped, focus never hides an entry under the brand, and the panel's
// heading wraps rather than running into its first row. The shell fixture,
// which does not turn the section bar on, keeps today's shell.
//
// checkSections takes a Playwright browser and the address the built example
// is served at; it throws listing every failure. check-browser.mjs runs it.

export async function checkSections(browser, base) {
  const problems = [];
  const expect = (what, actual, wanted) => {
    if (actual !== wanted) problems.push(`${what}: got ${JSON.stringify(actual)}, want ${JSON.stringify(wanted)}`);
  };
  const open = async (path, { width = 1440, height = 900 } = {}) => {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await page.goto(`${base}${path}`);
    page.done = () => context.close();
    return page;
  };
  const box = (page, selector) => page.$eval(selector, (element) => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  });
  const columns = (page) => page.$eval('[data-quire-shell]', (shell) => getComputedStyle(shell).gridTemplateColumns.split(' '));
  const headerMargin = (page) => page.$eval('[data-quire-frame] > header', (header) => getComputedStyle(header).marginLeft);
  const sections = '/fixtures/sections';

  // The entries: one for each top-level item, linking to its first page.
  {
    const page = await open(`${sections}/`);
    const entries = await page.$$eval('[data-quire-section-bar] nav a', (links) => links.map((link) => {
      const icon = link.querySelector('svg')?.getBoundingClientRect();
      const label = link.querySelector('span:last-child');
      const lines = Math.round(label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight));
      return {
        text: label.textContent,
        href: link.getAttribute('href'),
        current: link.getAttribute('aria-current'),
        icon: icon ? icon.bottom <= label.getBoundingClientRect().top : null,
        lines,
      };
    }));
    expect('section bar: entries', entries.map((entry) => entry.text).join('|'), 'Start|Reference|Writing guides|Changelog');
    expect('section bar: each entry links to its first page in document order', entries.map((entry) => entry.href).join(' '), `${sections}/ ${sections}/reference/1/ ${sections}/settings/ ${sections}/changelog/`);
    expect('section bar: icons above the labels, none for an item without one', entries.map((entry) => entry.icon).join(), 'true,true,true,');
    expect('section bar: a long label takes two lines, a short one one', entries.map((entry) => entry.lines).join(), '1,1,2,1');
    expect('section bar: the current section is marked', entries.map((entry) => entry.current ?? '-').join(), 'true,-,-,-');
    expect('section bar: its width', (await box(page, '[data-quire-section-bar]')).width, 80);

    // Following another entry opens that section's first page, and the panel follows.
    await Promise.all([page.waitForURL(`${base}${sections}/reference/1/`), page.click('[data-quire-section-bar] a[title=Reference]')]);
    expect('section bar: the followed entry is now current', await page.$eval('[data-quire-section-bar] [aria-current]', (link) => link.title), 'Reference');
    expect('section panel: follows the section', await page.$eval('[data-quire-sidebar] nav', (nav) => nav.getAttribute('aria-label')), 'Reference');
    await page.done();
  }

  // The panel: the current section alone, under its name, in the row style;
  // the current page in view.
  {
    const page = await open(`${sections}/reference/20/`, { height: 700 });
    const panel = await page.$eval('[data-quire-sidebar] nav', (nav) => ({
      label: nav.getAttribute('aria-label'),
      heading: nav.querySelector('p, div')?.textContent.trim(),
      links: [...nav.querySelectorAll('a')].map((link) => link.getAttribute('href')),
    }));
    expect('section panel: named after its section', panel.label, 'Reference');
    expect('section panel: headed by its section', panel.heading, 'Reference');
    expect('section panel: only its section\'s pages', panel.links.every((href) => href.startsWith(`${sections}/reference/`)) && panel.links.length, 30);
    const current = await box(page, '[data-quire-sidebar] [aria-current=page]');
    const scroller = await box(page, '[data-quire-sidebar]');
    expect('section panel: the row height', current.height, 32);
    expect('section panel: the current page is scrolled into view', current.top >= scroller.top && current.bottom <= scroller.bottom, true);
    expect('section panel: scrolled to reach it', await page.$eval('[data-quire-sidebar]', (element) => element.scrollTop > 0), true);
    expect('section panel: the current row is filled', await page.$eval('[data-quire-sidebar] [aria-current=page]', (link) => getComputedStyle(link).backgroundColor), 'rgb(238, 242, 255)');
    expect('section bar: a page deep in a group marks its section', await page.$$eval('[data-quire-section-bar] [aria-current]', (links) => links.map((link) => link.title).join()), 'Reference');
    await page.done();
  }

  // Groups the reader opens stay open for the session, in the panel as in the sidebar.
  {
    const page = await open(`${sections}/install/`);
    const advanced = '[data-quire-sidebar] details[data-quire-group="/Start/Advanced"]';
    expect('section panel: a collapsed group starts closed', await page.$eval(advanced, (group) => group.open), false);
    await page.click(`${advanced} > summary`);
    await page.goto(`${base}${sections}/`);
    expect('section panel: an opened group stays open on the next page', await page.$eval(advanced, (group) => group.open), true);
    await page.done();
  }

  // A top-level page: no panel and no handle; the article takes the column.
  {
    const page = await open(`${sections}/changelog/`);
    expect('top-level page: no section panel', (await page.$('[data-quire-sidebar]')) === null, true);
    expect('top-level page: no resize handle', (await page.$('[data-quire-resize]')) === null, true);
    expect('top-level page: columns are the section bar, the article and the rail', (await columns(page)).join(' '), '80px 1112px 248px');
    expect('top-level page: the header starts after the section bar', await headerMargin(page), '80px');
    expect('top-level page: the header keeps the site\'s name', await page.$eval('header [data-quire-brand]', (element) => getComputedStyle(element).display), 'flex');
    expect('top-level page: its entry is current', await page.$eval('[data-quire-section-bar] [aria-current]', (link) => link.title), 'Changelog');
    await page.done();
  }

  // The handle sizes the panel alone, within the sidebar's stored width and
  // limits; at its most the article keeps 640px beside the section bar and,
  // from xl up, the contents rail.
  // The article's column: the third, after the section bar and the panel.
  const article = async (page) => (await columns(page))[2];
  {
    const page = await open(`${sections}/install/`);
    const width = async () => ({ bar: (await box(page, '[data-quire-section-bar]')).width, panel: (await box(page, '[data-quire-sidebar]')).width });
    expect('resize: the standard widths', JSON.stringify(await width()), '{"bar":80,"panel":256}');
    const edge = (await box(page, '[data-quire-resize]')).left + 4 - (await box(page, '[data-quire-sidebar]')).right;
    expect('resize: the handle sits on the panel\'s edge', Math.abs(edge) <= 1, true);
    await page.focus('[data-quire-resize]');
    await page.keyboard.press('ArrowRight');
    expect('resize: a step widens the panel alone', JSON.stringify(await width()), '{"bar":80,"panel":272}');
    expect('resize: the width is stored', await page.evaluate(() => localStorage.getItem('quire-sidebar-width')), '272');
    expect('resize: the header follows', await headerMargin(page), '352px');
    await page.keyboard.press('Home');
    expect('resize: the least width', (await width()).panel, 208);
    await page.keyboard.press('End');
    expect('resize: the most width leaves room for the section bar and the rail', (await width()).panel, 1440 - 640 - 80 - 248);
    expect('resize: at its most the article keeps 640px', await article(page), '640px');
    expect('resize: the reported limits', await page.$eval('[data-quire-resize]', (handle) => `${handle.getAttribute('aria-valuemin')}-${handle.getAttribute('aria-valuemax')}`), '208-472');
    await page.keyboard.press('ArrowRight');
    expect('resize: a step past the most width stays there', (await width()).panel, 472);
    await page.keyboard.press('ArrowLeft');
    await page.reload();
    expect('resize: the stored width returns on the next page', JSON.stringify(await width()), '{"bar":80,"panel":456}');
    await page.evaluate(() => localStorage.setItem('quire-sidebar-width', '2000'));
    await page.reload();
    expect('resize: a stored width past the most is restored at the most', (await width()).panel, 472);
    expect('resize: so the restored article keeps 640px', await article(page), '640px');
    await page.done();
  }

  // Below xl the rail is hidden, so the most width leaves room for the
  // section bar alone, dragged, from the keyboard and restored.
  {
    const page = await open(`${sections}/install/`, { width: 1100 });
    const panel = async () => (await box(page, '[data-quire-sidebar]')).width;
    const handle = await box(page, '[data-quire-resize]');
    await page.mouse.move(handle.left + handle.width / 2, 400);
    await page.mouse.down();
    await page.mouse.move(1000, 400, { steps: 4 });
    await page.mouse.up();
    expect('resize at 1100px: a drag stops at the most width', await panel(), 1100 - 640 - 80);
    expect('resize at 1100px: the dragged article keeps 640px', await article(page), '640px');
    expect('resize at 1100px: the reported most width', await page.$eval('[data-quire-resize]', (element) => element.getAttribute('aria-valuemax')), '380');
    await page.focus('[data-quire-resize]');
    await page.keyboard.press('Home');
    await page.keyboard.press('End');
    expect('resize at 1100px: End reaches the most width', await panel(), 380);
    await page.evaluate(() => localStorage.setItem('quire-sidebar-width', '2000'));
    await page.reload();
    expect('resize at 1100px: a stored width is restored at the most', await panel(), 380);
    expect('resize at 1100px: the restored article keeps 640px', await article(page), '640px');
    await page.done();
  }

  // The framed header: the brand heads the section bar and the panel together.
  {
    const page = await open(`${sections}/install/`);
    const brand = await box(page, '[data-quire-sidebar-brand]');
    expect('brand: spans the section bar and the panel', JSON.stringify([brand.left, brand.top, brand.width, brand.height]), '[0,0,336,52]');
    expect('brand: holds the site\'s name', await page.$eval('[data-quire-sidebar-brand]', (element) => element.textContent.trim()), 'quire example');
    expect('brand: the header\'s own name steps aside', await page.$eval('header [data-quire-brand]', (element) => getComputedStyle(element).display), 'none');
    expect('brand: the header starts after both columns', await headerMargin(page), '336px');
    expect('brand: the panel starts below it', (await box(page, '[data-quire-sidebar]')).top, 52);
    const entry = await box(page, '[data-quire-section-bar] a');
    expect('brand: the section bar\'s entries start below it', entry.top >= 52, true);
    expect('brand: the section bar\'s scroll box starts below it', JSON.stringify([(await box(page, '[data-quire-section-bar]')).top, (await box(page, '[data-quire-section-bar]')).height]), '[52,848]');
    await page.evaluate(() => document.documentElement.setAttribute('data-sidebar-collapsed', ''));
    expect('brand: a collapsed panel hides it', await page.$eval('[data-quire-sidebar-brand]', (element) => getComputedStyle(element).display), 'none');
    expect('brand: the section bar then fills the window\'s height', JSON.stringify([(await box(page, '[data-quire-section-bar]')).top, (await box(page, '[data-quire-section-bar]')).height]), '[0,900]');
    expect('brand: its entries still start below the header\'s row', (await box(page, '[data-quire-section-bar] a')).top >= 52, true);
    expect('brand: the header starts after the section bar', await headerMargin(page), '80px');
    await page.done();
  }

  // Two named landmarks, and the keyboard reaches the section bar, then the
  // panel, then the article.
  {
    const page = await open(`${sections}/`);
    expect('landmarks: the section bar and the panel are named apart', await page.$$eval('[data-quire-section-bar] nav, [data-quire-sidebar] nav', (navs) => navs.map((nav) => nav.getAttribute('aria-label')).join('|')), 'Sections|Start');
    // A stop counts for the panel only on one of its own links or group
    // summaries; the resize handle between the panel and the article is passed over.
    const regions = [];
    for (let step = 0; step < 24; step += 1) {
      await page.keyboard.press('Tab');
      const region = await page.evaluate(() => {
        const element = document.activeElement;
        if (element.matches('[data-quire-section-bar] a')) return 'bar';
        if (element.matches('[data-quire-sidebar] nav :is(a, summary)')) return 'panel';
        if (element.closest('main')) return 'article';
        return null;
      });
      if (region && regions.at(-1) !== region) regions.push(region);
    }
    expect('keyboard: the order of the columns, through the panel\'s own links', regions.slice(0, 3).join(' → '), 'bar → panel → article');
    await page.done();
  }

  // The crowded fixture, a section bar taller than the window.
  const crowded = '/fixtures/sections-crowded';

  // A section's name too long for two lines is clamped to two in its entry.
  {
    const page = await open(`${crowded}/`);
    const label = await page.$eval('[data-quire-section-bar] a[title^=Deployment] span:last-child', (element) => {
      const line = parseFloat(getComputedStyle(element).lineHeight);
      return { shown: Math.round(element.getBoundingClientRect().height / line), natural: Math.round(element.scrollHeight / line) };
    });
    expect('crowded: the long name would run past two lines', label.natural >= 3, true);
    expect('crowded: the long name is clamped to two lines', label.shown, 2);
    await page.done();
  }

  // Reverse-tabbing through a section bar taller than the window, every entry
  // that takes focus shows whole, below the brand's cell.
  {
    const page = await open(`${crowded}/`, { width: 1440, height: 768 });
    const brand = await box(page, '[data-quire-sidebar-brand]');
    expect('crowded: the section bar overflows', await page.$eval('[data-quire-section-bar]', (element) => element.scrollHeight > element.clientHeight), true);
    await page.focus('[data-quire-sidebar] nav a');
    const hidden = [];
    const count = await page.$$eval('[data-quire-section-bar] a', (links) => links.length);
    for (let step = 0; step < count; step += 1) {
      await page.keyboard.press('Shift+Tab');
      const focused = await page.evaluate(() => {
        const element = document.activeElement;
        const { top, bottom } = element.getBoundingClientRect();
        return { title: element.matches('[data-quire-section-bar] a') ? element.title : null, top, bottom };
      });
      if (focused.title === null) {
        hidden.push(`step ${step + 1} left the section bar`);
        break;
      }
      if (focused.top < brand.bottom || focused.bottom > 768) hidden.push(`${focused.title} at ${Math.round(focused.top)}-${Math.round(focused.bottom)}`);
    }
    expect('crowded: reverse-tabbing shows each entry below the brand', hidden.join(', '), '');
    await page.done();
  }

  // At the panel's least width the long name wraps in the panel's heading,
  // which grows and keeps clear of the first row; the landmark keeps the name.
  {
    const page = await open(`${crowded}/handbook/`);
    await page.focus('[data-quire-resize]');
    await page.keyboard.press('Home');
    expect('crowded: the panel at its least width', (await box(page, '[data-quire-sidebar]')).width, 208);
    const heading = await box(page, '[data-quire-sidebar] nav > p');
    const row = await box(page, '[data-quire-sidebar] nav li');
    expect('crowded: the long heading wraps onto more lines', heading.height > 32, true);
    expect('crowded: the long heading keeps clear of the first row', heading.bottom <= row.top, true);
    expect('crowded: the panel keeps the full name', await page.$eval('[data-quire-sidebar] nav', (nav) => nav.getAttribute('aria-label')), 'Deployment and operations handbook for platform teams');
    await page.done();
  }

  // Without the section bar, the shell is today's.
  {
    const page = await open('/fixtures/shell/');
    expect('without the section bar: none renders', (await page.$('[data-quire-section-bar]')) === null, true);
    expect('without the section bar: the frame', await page.$eval('[data-quire-frame]', (frame) => frame.dataset.quireFrame), 'sidebar brand');
    expect('without the section bar: the columns', (await columns(page)).join(' '), '256px 936px 248px');
    expect('without the section bar: the header starts after the sidebar', await headerMargin(page), '256px');
    const brand = await box(page, '[data-quire-sidebar-brand]');
    expect('without the section bar: the brand heads the sidebar', JSON.stringify([brand.left, brand.top, brand.width]), '[0,0,255]');
    await page.done();
  }

  // On a phone the section bar stays hidden for now; the panel is the drawer.
  {
    const page = await open(`${sections}/install/`, { width: 375 });
    expect('phone: the section bar is hidden', await page.$eval('[data-quire-section-bar]', (element) => getComputedStyle(element).display), 'none');
    expect('phone: the page fits', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await page.done();
  }

  if (problems.length) throw new Error(`check-sections:\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
}
