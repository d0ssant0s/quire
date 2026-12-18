// Keep the documentation true before and after a release.
//
//   node scripts/check-release-docs.mjs   after `npm run build`
//
// The docs never say a feature is unreleased or name the newest release in
// their text; they mark a feature with the release that adds it ("since
// 0.10.2", `since: 0.10.2` in a page's frontmatter, or a version in the
// install page's table), and the example site compares that with the
// package's version, which only a release sets. So tagging a release changes
// no documentation.
//
// The check refuses text that goes stale at a release, a marked version that
// is neither a release in the changelog nor the next one, and a built page
// that calls a feature unreleased, or names a newest release or an install
// range, at odds with the package's version. It runs over the source and the
// build as they are, and over each release the docs announce: the source as
// if it were tagged, and the example built in a throwaway copy whose package
// version is that release.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { admits, installRanges } from './changelog.mjs';

const VERSION = String.raw`\d+\.\d+\.\d+`;

/** Phrases that state release status as text, true only until the next tag. */
const STALE = [
  /\bunreleased\b/i,
  /\bnext release after\b/i,
  /\bno release (?:includes|has)\b/i,
  /\bin no release\b/i,
  new RegExp(String.raw`\b(?:newest|latest|current) (?:release|version)(?: is|,)? \^?v?${VERSION}`, 'i'),
];

/** Each line of `text` that states release status in a way a tag makes stale. */
export function staleText(text) {
  return text.split(/\r?\n/).flatMap((line, index) => (STALE.some((pattern) => pattern.test(line)) ? [{ line: index + 1, text: line.trim() }] : []));
}

/** The release versions a text marks features with. */
export function availability(text) {
  const marked = [...text.matchAll(new RegExp(String.raw`\bsince[:=]?\s*["']?(${VERSION})`, 'gi'))].map((match) => match[1]);
  // A table row whose last cell holds only versions, as the install page's.
  const cells = [...text.matchAll(new RegExp(String.raw`^\|.*\|\s*(${VERSION}(?:,\s*${VERSION})*)\s*\|\s*$`, 'gm'))].flatMap((match) => match[1].split(/,\s*/));
  return [...new Set([...marked, ...cells])];
}

const numbers = (version) => version.split('.').map(Number);
/** Negative, zero or positive as `a` is older than, the same as or newer than `b`. */
export function compare(a, b) {
  const [x, y] = [numbers(a), numbers(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

/** The versions that may follow `version`: the next patch, minor and major. */
export function successors(version) {
  const [major, minor, patch] = numbers(version);
  return [`${major}.${minor}.${patch + 1}`, `${major}.${minor + 1}.0`, `${major + 1}.0.0`];
}

const inChangelog = (changelog, version) => new RegExp(String.raw`^## ${version.replaceAll('.', '\\.')}\b`, 'm').test(changelog);

/**
 * Why the marked versions cannot be true at package version `version`: a
 * released one needs its changelog section, and one still to come must be a
 * successor of `version` that has none yet.
 */
export function availabilityProblems(versions, version, changelog) {
  return versions.flatMap((since) => {
    if (compare(since, version) <= 0) return inChangelog(changelog, since) ? [] : [`${since} is marked as released, but CHANGELOG.md has no ${since} section`];
    if (!successors(version).includes(since)) return [`${since} is marked as the release a feature arrives in, but cannot follow ${version}`];
    return inChangelog(changelog, since) ? [`CHANGELOG.md has a ${since} section, but the package version is ${version}`] : [];
  });
}

const textOf = (html) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, ' ')
    .replace(/\s+/g, ' ');

/**
 * Why a built page disagrees with package version `version`: an availability
 * badge that is wrong for it, "unreleased" anywhere but in a badge for a
 * newer release, another newest release, or an install range that excludes it.
 */
export function builtProblems(name, html, version) {
  const problems = [];
  let unreleased = 0;
  for (const match of html.matchAll(/<[^>]*\bdata-since="([^"]+)"[^>]*\bdata-released="(true|false)"[^>]*>/g)) {
    const [, since, flag] = match;
    const released = compare(since, version) <= 0;
    if (String(released) !== flag) problems.push(`${name}: ${since} is shown as ${flag === 'true' ? 'released' : 'unreleased'} at ${version}`);
    if (flag === 'false') unreleased += 1;
  }
  const text = textOf(html);
  const said = text.match(/\bunreleased\b/gi)?.length ?? 0;
  if (said > unreleased) problems.push(`${name}: says "unreleased" ${said} times, but has ${unreleased} badge(s) for a release after ${version}`);
  for (const match of text.matchAll(new RegExp(String.raw`\bnewest release is (${VERSION})`, 'gi'))) {
    if (match[1] !== version) problems.push(`${name}: names ${match[1]} as the newest release at ${version}`);
  }
  for (const range of installRanges(html)) if (!admits(range, version)) problems.push(`${name}: installs ${range}, which excludes ${version}`);
  return problems;
}

function files(dir, keep) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter(keep);
}

const root = new URL('..', import.meta.url).pathname;
// The two files that turn a marked version into text compare it with the
// package's version, so they may say "unreleased".
const COMPUTED = new Set(['examples/basic/src/site.ts', 'examples/basic/src/layouts/Docs.astro']);
const example = join(root, 'examples/basic');

/** The documentation sources, relative to the repository. */
function sources(base = root) {
  const docs = files(join(base, 'docs'), (path) => path.endsWith('.md'));
  const site = files(join(base, 'examples/basic/src'), () => true);
  return [join(base, 'README.md'), ...docs, ...site].map((path) => relative(base, path)).filter((path) => !COMPUTED.has(path));
}

function builtPages(dist, version) {
  return files(dist, (path) => path.endsWith('.html')).flatMap((path) => builtProblems(relative(dist, path), readFileSync(path, 'utf8'), version));
}

/** Builds the example in a throwaway copy whose package version is `version`. */
function simulate(version) {
  const work = mkdtempSync(join(tmpdir(), 'quire-release-docs-'));
  try {
    const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    writeFileSync(join(work, 'package.json'), JSON.stringify({ ...manifest, version }, null, 2));
    for (const dir of ['src', 'styles']) cpSync(join(root, dir), join(work, dir), { recursive: true });
    const copy = join(work, 'examples/basic');
    cpSync(example, copy, { recursive: true, filter: (path) => !/\/(?:node_modules|dist|\.astro)$/.test(path) });
    // The copy's own node_modules: the installed packages, and quire as the
    // copy itself, the way the workspace links it, so the example resolves
    // all of quire inside the copy.
    const modules = join(work, 'node_modules');
    mkdirSync(join(modules, '@d0ssant0s'), { recursive: true });
    for (const name of readdirSync(join(root, 'node_modules'))) {
      if (name !== '@d0ssant0s') symlinkSync(join(root, 'node_modules', name), join(modules, name));
    }
    symlinkSync('../..', join(modules, '@d0ssant0s/quire'));
    const astro = join(root, 'node_modules/astro/bin/astro.mjs');
    const result = spawnSync(process.execPath, [astro, 'build', '--root', copy], { cwd: copy, encoding: 'utf8', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
    if (result.status !== 0) return [`the example does not build at ${version}:\n${`${result.stdout}${result.stderr}`.trim().split('\n').slice(-20).join('\n')}`];
    return builtPages(join(copy, 'dist'), version);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function main() {
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8');
  const problems = [];
  const marked = new Set();
  for (const path of sources()) {
    const text = readFileSync(join(root, path), 'utf8');
    for (const { line, text: said } of staleText(text)) problems.push(`${path}:${line}: states release status that a tag makes stale; mark the version instead: ${said}`);
    for (const since of availability(text)) marked.add(since);
  }
  const versions = [...marked].sort(compare);
  problems.push(...availabilityProblems(versions, version, changelog));

  const dist = join(example, 'dist');
  if (!existsSync(dist)) problems.push('examples/basic/dist is missing; run npm run build first');
  else problems.push(...builtPages(dist, version));

  const coming = versions.filter((since) => compare(since, version) > 0);
  for (const next of coming) {
    const tagged = `${changelog.trimEnd()}\n\n## ${next} (simulated)\n`;
    problems.push(...availabilityProblems(versions, next, tagged).map((problem) => `as if ${next} were tagged: ${problem}`));
    problems.push(...simulate(next).map((problem) => `as if ${next} were tagged: ${problem}`));
  }

  if (problems.length) {
    for (const problem of problems) console.error(`check-release-docs: ${problem}`);
    process.exitCode = 1;
  } else {
    const ahead = coming.length ? `, and as if ${coming.join(', ')} were tagged` : '';
    console.log(`check-release-docs: docs and site agree with ${version}${ahead}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
