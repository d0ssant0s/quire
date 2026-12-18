// Search under `astro dev`. `npm run build` runs the Pagefind CLI over the built
// pages, so the development server has no index of its own. This integration
// serves one at /pagefind/: the first request for it crawls the pages the
// development server renders, starting at the home page and following the
// site's own links, indexes them with Pagefind's Node API and keeps the files
// in memory. A change to any source file drops them, so the next search
// indexes the pages as they are now. The site's search code is the same in
// both cases: `pagefindSource('/pagefind/')`.
//
// Pages under /fixtures/ are test inputs for the browser checks and are left
// out, as they are from the built index.

const types = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };

/** @returns {import('astro').AstroIntegration} */
export default function devSearch({ base = '/pagefind/', start = '/', skip = /^\/fixtures\// } = {}) {
  return {
    name: 'dev-search',
    hooks: {
      'astro:server:setup': ({ server, logger }) => {
        let files;
        let pagefind;
        server.watcher.on('all', () => (files = undefined));
        server.httpServer?.once('close', () => pagefind?.close());
        server.middlewares.use(async (request, response, next) => {
          const path = new URL(request.url ?? '/', 'http://localhost').pathname;
          if (!path.startsWith(base)) return next();
          try {
            pagefind ??= await import('pagefind');
            files ??= index(pagefind, `http://${request.headers.host}`, start, skip);
            const file = (await files).get(path.slice(base.length));
            if (!file) return response.writeHead(404).end();
            const extension = path.slice(path.lastIndexOf('.'));
            response.writeHead(200, { 'content-type': types[extension] ?? 'application/octet-stream', 'cache-control': 'no-store' });
            response.end(file);
          } catch (error) {
            files = undefined;
            logger.error(`could not index the pages for search: ${error instanceof Error ? error.message : error}`);
            response.writeHead(500).end();
          }
        });
      },
    },
  };
}

async function index(pagefind, origin, start, skip) {
  const { index, errors } = await pagefind.createIndex({});
  if (!index) throw new Error(errors.join('; '));
  const queue = [start];
  const seen = new Set(queue);
  while (queue.length) {
    const path = queue.shift();
    const response = await fetch(new URL(path, origin));
    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) continue;
    const content = await response.text();
    await index.addHTMLFile({ url: path, content });
    // The site's own pages: a root-relative link to a directory, without its fragment.
    for (const [, href] of content.matchAll(/<a\s[^>]*href="(\/[^"#?]*)/g)) {
      if (href.endsWith('/') && !href.startsWith('//') && !skip.test(href) && !seen.has(href)) {
        seen.add(href);
        queue.push(href);
      }
    }
  }
  const { files } = await index.getFiles();
  await index.deleteIndex();
  return new Map(files.map((file) => [file.path, Buffer.from(file.content)]));
}
