// Lightbox's journeys, the same in Chromium, Firefox and WebKit: on the
// documentation page, a wide diagram drawn at build time, a sequence diagram
// mermaid.js draws in the browser, and an image with a caption. Each opens a
// dialog named by the figure's title or alternative text from its button,
// with the keyboard and with the pointer, holding a copy that keeps the
// title, the description or the alternative text and the caption, in the
// figure's own shape, with no id on the page twice. Escape, Close and a click
// outside return focus to the button and leave the page where it was, and the
// figure on the page is unchanged after repeated opening; a new scheme while
// the view is open has mermaid.js draw again, and the view copies it. Then: the view's
// colours in both themes, a phone where the figure scrolls inside the view and
// the page never sideways, print with the view shut and open, the page
// without script, and the German labels.
import assert from 'node:assert/strict';

export async function checkLightbox(browser, base) {
  const contexts = [];
  const open = async (path, { width = 1280, height = 900, scheme = 'light', javaScriptEnabled = true } = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, javaScriptEnabled });
    contexts.push(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.errors = errors;
    await page.goto(`${base}${path}`);
    if (javaScriptEnabled) await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
    return page;
  };
  const demo = (name) => `[data-lightbox-demo="${name}"]`;
  const trigger = (name) => `${demo(name)} [data-quire-lightbox-trigger]`;
  const dialog = (page) => page.locator('[data-quire-lightbox-dialog]');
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
      assert.fail(`${what} does not close the enlarged view`);
    }
  };
  // Open once focus is inside: Reka listens for a click outside from a timer it sets on opening.
  const ready = async (page, what) => {
    try {
      await page.waitForFunction(() => document.activeElement?.closest('[data-quire-lightbox-dialog]'), null, { timeout: 3000 });
    } catch {
      assert.fail(`${what} does not open the enlarged view with focus inside`);
    }
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)));
  };
  // Ids the page holds more than once.
  const duplicates = (page) => page.evaluate(() => {
    const seen = new Map();
    for (const element of document.querySelectorAll('[id]')) seen.set(element.id, (seen.get(element.id) ?? 0) + 1);
    return [...seen].filter(([, count]) => count > 1).map(([id]) => id);
  });
  // What the view's copy says about itself to assistive technology, and its shape.
  const copy = (page) => page.evaluate(() => {
    const view = document.querySelector('[data-quire-lightbox-view]');
    const media = view.querySelector('[data-quire-lightbox-media] > :is(svg, img, picture)');
    const text = (ids) => (ids ?? '').split(/\s+/).filter(Boolean).map((id) => {
      const target = document.getElementById(id);
      return target && view.contains(target) ? target.textContent.trim() : `(missing or outside: ${id})`;
    }).join(' ');
    // The content box: an image in a figure has the reading styles' padding and border around it.
    const rect = media.getBoundingClientRect();
    const style = getComputedStyle(media);
    const edge = (side) => parseFloat(style[`padding${side}`]) + parseFloat(style[`border${side}Width`]);
    const box = { width: rect.width - edge('Left') - edge('Right'), height: rect.height - edge('Top') - edge('Bottom') };
    const frame = media.parentElement;
    return {
      tag: media.localName,
      role: media.getAttribute('role'),
      name: media.localName === 'img' ? media.alt : text(media.getAttribute('aria-labelledby')) || media.getAttribute('aria-label'),
      description: text(media.getAttribute('aria-describedby')),
      ratio: box.width / box.height,
      width: box.width,
      viewBox: media.getAttribute('viewBox'),
      caption: view.querySelector('figcaption')?.textContent.trim() ?? null,
      scrollsSideways: frame.scrollWidth > frame.clientWidth,
    };
  });
  const inline = (page, name) => page.locator(`${demo(name)} :is(svg[role="img"], img)`).first().evaluate((element) => element.outerHTML);
  const described = (page) => dialog(page).evaluate((element) => {
    const id = element.getAttribute('aria-describedby');
    return id ? document.getElementById(id)?.textContent.trim() ?? null : null;
  });

  try {
    const docs = await open('/lightbox/');

    // The wide diagram drawn at build time, opened with the keyboard.
    const build = trigger('build');
    assert.equal(await docs.locator(build).textContent().then((text) => text.trim()), 'Enlarge diagram', 'the button under a diagram says Enlarge diagram');
    assert.equal(await docs.locator(build).getAttribute('aria-haspopup'), 'dialog', 'the button says it opens a dialog');
    const before = await inline(docs, 'build');
    await docs.locator(build).scrollIntoViewIfNeeded();
    await docs.evaluate((selector) => window.scrollBy(0, document.querySelector(selector).getBoundingClientRect().top - 300), demo('build'));
    const scrolled = await docs.evaluate(() => window.scrollY);
    assert(scrolled > 0, 'the page is scrolled to the figure');
    await docs.focus(build);
    await docs.keyboard.press('Enter');
    await docs.getByRole('dialog', { name: 'How a page is built' }).waitFor({ timeout: 3000 });
    await ready(docs, 'Enter on Enlarge diagram');
    const diagram = await copy(docs);
    assert.equal(diagram.tag, 'svg', 'the view holds the drawing');
    assert.equal(diagram.role, 'img', 'the drawing is an image to assistive technology');
    assert.equal(diagram.name, 'How a page is built', "the copy keeps the diagram's title");
    assert.match(diagram.description, /^Markdown source is parsed/, "the copy keeps the diagram's description");
    const [, , boxWidth, boxHeight] = diagram.viewBox.split(/\s+/).map(Number);
    assert(Math.abs(diagram.ratio - boxWidth / boxHeight) < 0.02, `the drawing keeps its shape: ${diagram.ratio} against ${boxWidth / boxHeight}`);
    assert(diagram.width >= boxWidth - 1, `the drawing is at least its own size: ${diagram.width} against ${boxWidth}`);
    assert.deepEqual(await duplicates(docs), [], 'no id is on the page twice while the view is open');
    await docs.keyboard.press('Escape');
    await closed(docs, 'Escape');
    await focused(docs, build, 'after Escape');
    assert.equal(await docs.evaluate(() => window.scrollY), scrolled, 'closing leaves the page where it was');

    // The pointer, three times over, with Close, Escape and a click outside.
    const dismissals = [
      ['Close', () => docs.getByRole('button', { name: 'Close' }).click()],
      ['Escape', () => docs.keyboard.press('Escape')],
      ['a click outside', () => docs.mouse.click(8, 8)],
    ];
    for (const [what, dismiss] of dismissals) {
      await docs.locator(build).click();
      await ready(docs, `clicking Enlarge diagram before ${what}`);
      await dismiss();
      await closed(docs, what);
      await focused(docs, build, `after ${what}`);
      assert.equal(await docs.evaluate(() => window.scrollY), scrolled, `${what} leaves the page where it was`);
    }
    assert.equal(await inline(docs, 'build'), before, 'the figure on the page is unchanged after repeated opening');
    await docs.locator(`${demo('build')} .quire-diagram-source > summary`).click();
    assert.equal(await docs.locator(`${demo('build')} .quire-diagram-source`).getAttribute('open'), '', 'the source under the figure still opens');

    // The diagram mermaid.js draws: its button appears with the drawing.
    const drawn = `${demo('browser')} figure[data-quire-drawn="browser"] > svg`;
    try {
      await docs.locator(drawn).waitFor({ timeout: 15000 });
    } catch {
      assert.fail('mermaid.js did not draw the sequence diagram');
    }
    const browserTrigger = docs.locator(trigger('browser'));
    await browserTrigger.waitFor({ timeout: 3000 });
    await browserTrigger.click();
    await docs.getByRole('dialog', { name: 'A reader enlarges a diagram' }).waitFor({ timeout: 3000 });
    const sequence = await copy(docs);
    assert.equal(sequence.name, 'A reader enlarges a diagram', "the copy keeps the drawn diagram's title");
    assert.deepEqual(await duplicates(docs), [], 'no id of the drawn diagram is on the page twice');
    // mermaid.js scopes its stylesheet to the drawing's id, so the copy is painted only if its stylesheet follows the new id.
    const paint = await docs.evaluate((selector) => {
      const read = (svg) => {
        const shape = svg.querySelector('rect.actor');
        const style = getComputedStyle(shape);
        return `${style.fill} ${style.stroke}`;
      };
      return { page: read(document.querySelector(selector)), view: read(document.querySelector('[data-quire-lightbox-view] svg')) };
    }, drawn);
    assert.equal(paint.view, paint.page, "the copy of the drawn diagram is painted like the page's");
    // A new scheme while the view is open: mermaid.js draws the figure again, and the view copies the new drawing.
    await docs.emulateMedia({ colorScheme: 'dark' });
    try {
      await docs.waitForFunction(({ selector, light }) => {
        const read = (svg) => getComputedStyle(svg.querySelector('rect.actor')).fill;
        const page = read(document.querySelector(selector));
        return page !== light && read(document.querySelector('[data-quire-lightbox-view] svg')) === page;
      }, { selector: drawn, light: paint.page.split(' ')[0] }, { timeout: 15000 });
    } catch {
      assert.fail('the view does not follow the drawn diagram when mermaid.js draws it again for a new scheme');
    }
    assert.deepEqual(await duplicates(docs), [], 'no id is on the page twice after the drawing is copied again');
    await docs.emulateMedia({ colorScheme: 'light' });
    await docs.keyboard.press('Escape');
    await closed(docs, 'Escape on the drawn diagram');
    await focused(docs, trigger('browser'), 'after Escape on the drawn diagram');

    // The image: its alternative text names the view, and its caption describes it.
    const image = docs.locator(trigger('image'));
    assert.equal((await image.textContent()).trim(), 'Enlarge image', 'the button under an image says Enlarge image');
    const alt = await docs.locator(`${demo('image')} img`).getAttribute('alt');
    await image.click();
    await docs.getByRole('dialog', { name: alt }).waitFor({ timeout: 3000 });
    const picture = await copy(docs);
    assert.equal(picture.name, alt, 'the copy keeps the alternative text');
    assert.match(picture.caption, /^The page shell at 1600 pixels wide/, 'the view keeps the caption');
    assert.equal(await described(docs), picture.caption, 'the caption describes the view');
    assert(Math.abs(picture.ratio - 1600 / 640) < 0.02, `the image keeps its shape: ${picture.ratio}`);
    assert.equal(Math.round(picture.width), 1600, 'the image is its own size');
    assert.deepEqual(await duplicates(docs), [], 'no id is on the page twice with the image open');
    await docs.getByRole('button', { name: 'Close' }).click();
    await closed(docs, 'Close on the image');
    await focused(docs, trigger('image'), 'after Close on the image');
    assert.deepEqual(docs.errors, [], 'the documentation page raises no error');

    // Both themes: the view and the drawing's copy take the tokens, as the figure on the page does.
    for (const [scheme, surface] of [['light', 'rgb(255, 255, 255)'], ['dark', 'rgb(17, 17, 17)']]) {
      const themed = await open('/lightbox/', { scheme });
      await themed.locator(trigger('build')).click();
      await ready(themed, `the ${scheme} diagram`);
      const colours = await themed.evaluate(() => {
        const node = (root) => getComputedStyle(root.querySelector('svg rect, svg polygon, svg path')).fill;
        return {
          background: getComputedStyle(document.querySelector('[data-quire-lightbox-dialog]')).backgroundColor,
          frame: getComputedStyle(document.querySelector('[data-quire-lightbox-media]')).backgroundColor,
          page: node(document.querySelector('[data-lightbox-demo="build"] figure')),
          view: node(document.querySelector('[data-quire-lightbox-media]')),
        };
      });
      assert.equal(colours.background, surface, `the ${scheme} view sits on the surface token`);
      assert.equal(colours.frame, surface, `the ${scheme} drawing's frame is the surface token`);
      assert.equal(colours.view, colours.page, `the ${scheme} drawing is painted like the figure on the page`);
      assert.deepEqual(themed.errors, [], `the ${scheme} page raises no error`);
    }

    // A phone: the view fits the screen, the figure scrolls sideways inside it, and the page does not.
    const phone = await open('/lightbox/', { width: 360, height: 640 });
    for (const name of ['image', 'build']) {
      await phone.locator(trigger(name)).click();
      await ready(phone, `the ${name} on a phone`);
      const layout = await phone.evaluate(() => {
        const frame = document.querySelector('[data-quire-lightbox-media]');
        const box = document.querySelector('[data-quire-lightbox-dialog]').getBoundingClientRect();
        return {
          dialog: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          frame: frame.getBoundingClientRect().toJSON(),
        };
      });
      assert(layout.dialog.left >= 0 && layout.dialog.right <= 360 && layout.dialog.top >= 0 && layout.dialog.bottom <= 640,
        `the ${name} view fits a 360 by 640 screen: ${JSON.stringify(layout.dialog)}`);
      assert.equal(layout.overflow, 0, `the page does not scroll sideways with the ${name} open`);
      assert((await copy(phone)).scrollsSideways, `the ${name} scrolls sideways inside the view`);
      const frame = layout.frame;
      await phone.mouse.move(frame.x + frame.width / 2, frame.y + Math.min(frame.height / 2, 40));
      await phone.mouse.wheel(300, 0);
      await phone.waitForFunction(() => document.querySelector('[data-quire-lightbox-media]').scrollLeft > 0, null, { timeout: 3000 })
        .catch(() => assert.fail(`the ${name} does not scroll sideways under the wheel`));
      await phone.keyboard.press('Escape');
      await closed(phone, `Escape on the ${name} on a phone`);
      await focused(phone, trigger(name), `after Escape on the ${name} on a phone`);
    }
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, 'the phone page does not scroll sideways');

    // Print: the figure once, without the button, with the view shut and open.
    const printed = (page) => page.evaluate(() => {
      const shown = (element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
      return {
        buttons: [...document.querySelectorAll('[data-quire-lightbox-trigger]')].filter(shown).length,
        dialogs: [...document.querySelectorAll('[data-quire-lightbox-dialog], [data-quire-dialog-overlay]')].filter(shown).length,
        figures: [...document.querySelectorAll('svg[aria-labelledby]')].filter((svg) => shown(svg) && svg.querySelector('title')?.textContent === 'How a page is built').length,
        images: [...document.querySelectorAll('img[src="/images/page-shell.svg"]')].filter(shown).length,
      };
    });
    await docs.emulateMedia({ media: 'print' });
    assert.deepEqual(await printed(docs), { buttons: 0, dialogs: 0, figures: 1, images: 1 }, 'print shows each figure once and no button');
    await docs.emulateMedia({ media: 'screen' });
    await docs.locator(build).click();
    await ready(docs, 'opening before print');
    await docs.emulateMedia({ media: 'print' });
    assert.deepEqual(await printed(docs), { buttons: 0, dialogs: 0, figures: 1, images: 1 }, 'print with the view open shows each figure once and no view');
    await docs.emulateMedia({ media: 'screen' });
    await docs.keyboard.press('Escape');
    await closed(docs, 'Escape after print');

    // Without script: the figures read as written, and no button that would do nothing.
    const still = await open('/lightbox/', { javaScriptEnabled: false });
    const plain = await still.evaluate(() => ({
      buttons: document.querySelectorAll('[data-quire-lightbox-trigger]').length,
      drawing: Boolean(document.querySelector('[data-lightbox-demo="build"] svg[role="img"] title')),
      code: document.querySelector('[data-lightbox-demo="browser"] pre')?.textContent.startsWith('sequenceDiagram') ?? false,
      image: document.querySelector('[data-lightbox-demo="image"] img')?.getBoundingClientRect().width > 0,
      caption: Boolean(document.querySelector('[data-lightbox-demo="image"] figcaption')),
    }));
    assert.deepEqual(plain, { buttons: 0, drawing: true, code: true, image: true, caption: true }, 'without script the figures read as written and no button shows');

    // The labels: the button's words and Close's name in German.
    const localized = await open('/localized/');
    const german = localized.locator('[data-quire-lightbox-trigger]');
    assert.equal((await german.textContent()).trim(), 'Diagramm vergrößern', 'the labels give the button its words');
    await german.click();
    await ready(localized, 'the localized button');
    const close = localized.locator('[data-quire-lightbox-dialog] [data-quire-dialog-close]');
    assert.equal(await close.getAttribute('aria-label'), 'Ansicht schließen', 'the labels name Close');
    await localized.keyboard.press('Escape');
    await closed(localized, 'Escape on the localized page');
    await focused(localized, '[data-quire-lightbox-trigger]', 'after Escape on the localized page');
    assert.deepEqual(localized.errors, [], 'the localized page raises no error');
  } catch (error) {
    throw new Error(`lightbox: ${error.message.split('\n')[0]}`);
  } finally {
    for (const context of contexts) await context.close();
  }
}
