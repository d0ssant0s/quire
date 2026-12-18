import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { INSTALL_FILES, admits, commits, entry, installRanges, previousTag, problem, render, versionProblem, withInstallRange } from './changelog.mjs';

const checker = resolve('scripts/check-commit.mjs');

test('a conventional subject passes and others say what to write', () => {
  assert.equal(problem('feat(sidebar): add icons'), null);
  assert.equal(problem('fix!: drop the old storage keys'), null);
  assert.match(problem('Add icons to the sidebar'), /type\(scope\): summary/);
  assert.match(problem('feature: add icons'), /not a commit type/);
  assert.match(problem('fix: keep the page in view.'), /full stop/);
  assert.match(problem(`fix: ${'x'.repeat(100)}`), /100 characters/);
  // Git's own messages reach the hook before the author edits them.
  assert.equal(problem('Merge branch main into topic'), null);
  assert.equal(problem('fixup! feat: add icons'), null);
});

test('each change goes under its group, and housekeeping stays out', () => {
  assert.deepEqual(entry('feat(sidebar): add icons'), { group: 'Features', text: '**sidebar:** add icons' });
  assert.deepEqual(entry('fix: keep the page in view (#24)'), { group: 'Fixed', text: 'keep the page in view (#24)' });
  assert.deepEqual(entry('perf: hydrate search on idle'), { group: 'Changed', text: 'hydrate search on idle' });
  assert.deepEqual(entry('fix(security): escape search excerpts'), { group: 'Security', text: 'escape search excerpts' });
  assert.deepEqual(entry('feat!: rename the storage prefix'), { group: 'Breaking changes', text: 'rename the storage prefix' });
  for (const subject of ['docs: explain tokens', 'ci: pin actions', 'chore(release): v1.0.0', 'refactor: split NavList', 'test: cover the tree']) {
    assert.equal(entry(subject), null, subject);
  }
});

test('a breaking-change footer says what a site must do', () => {
  const body = 'Longer reasoning.\n\nBREAKING CHANGE: sites pass `storage`\nto Sidebar as well.\n';
  assert.deepEqual(entry('feat(sidebar): remember groups', body), { group: 'Breaking changes', text: '**sidebar:** sites pass `storage` to Sidebar as well.' });
});

test('a section lists the groups in a fixed order and links the commits', () => {
  const section = render([entry('fix: b'), entry('feat: a'), entry('feat!: c'), entry('fix(security): d')], 'https://example.org/compare/v1.0.0...v2.0.0');
  assert.equal(section, [
    '### Breaking changes', '', '- c', '',
    '### Features', '', '- a', '',
    '### Fixed', '', '- b', '',
    '### Security', '', '- d', '',
    '[All commits](https://example.org/compare/v1.0.0...v2.0.0)',
  ].join('\n'));
});

test('a breaking change needs a minor version before 1.0 and a major one after', () => {
  const breaking = [entry('feat!: rename')];
  assert.match(versionProblem('0.2.1', '0.2.2', breaking), /0\.3\.0/);
  assert.equal(versionProblem('0.2.1', '0.3.0', breaking), null);
  assert.match(versionProblem('1.4.0', '1.5.0', breaking), /2\.0\.0/);
  assert.equal(versionProblem('1.4.0', '2.0.0', breaking), null);
  assert.equal(versionProblem('0.2.1', '0.2.2', [entry('feat: add')]), null);
});

test('before 1.0 features and fixes take a patch version, and 1.0.0 may follow any 0.x', () => {
  for (const change of ['feat: add', 'fix: mend']) {
    assert.equal(versionProblem('0.10.1', '0.10.2', [entry(change)]), null, change);
    assert.match(versionProblem('0.10.1', '0.11.0', [entry(change)]), /patch release, as 0\.10\.2/, change);
  }
  assert.equal(versionProblem('0.10.1', '1.0.0', [entry('feat: add')]), null);
  assert.equal(versionProblem('0.10.1', '1.0.0', [entry('feat!: rename')]), null);
  assert.match(versionProblem('0.10.1', '1.1.0', [entry('feat: add')]), /first stable release is 1\.0\.0/);
  assert.match(versionProblem('0.10.1', '2.0.0', [entry('feat!: rename')]), /first stable release is 1\.0\.0/);
  // From 1.0 a feature may raise the minor.
  assert.equal(versionProblem('1.4.0', '1.5.0', [entry('feat: add')]), null);
});

test('a caret range admits what npm would install from it', () => {
  assert.ok(admits('^0.10.1', '0.10.1'));
  assert.ok(admits('^0.10.1', '0.10.7'));
  assert.ok(!admits('^0.10.1', '0.10.0'));
  assert.ok(!admits('^0.10.1', '0.11.0'));
  assert.ok(!admits('^0.1.0', '0.10.1'));
  assert.ok(admits('^0.0.3', '0.0.3'));
  assert.ok(!admits('^0.0.3', '0.0.4'));
  assert.ok(admits('^1.2.0', '1.9.0'));
  assert.ok(!admits('^1.2.0', '1.1.9'));
  assert.ok(!admits('^1.2.0', '2.0.0'));
});

test('a release that breaks sites moves the install range, and a patch release keeps it', () => {
  const readme = 'install `x.git#semver:^0.10.1` or "x.git#semver:^0.10.1"';
  assert.equal(withInstallRange(readme, '0.10.2'), readme);
  assert.equal(withInstallRange(readme, '0.11.0'), 'install `x.git#semver:^0.11.0` or "x.git#semver:^0.11.0"');
  assert.equal(withInstallRange(readme, '1.0.0'), 'install `x.git#semver:^1.0.0` or "x.git#semver:^1.0.0"');
});

test('every install example gives the same range, which admits the current version', () => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  const [readme] = installRanges(readFileSync('README.md', 'utf8'));
  assert.ok(readme, 'the README gives no #semver: install range');
  assert.ok(admits(readme, version), `the README installs ${readme}, which does not admit ${version}`);
  for (const file of INSTALL_FILES) {
    const ranges = installRanges(readFileSync(file, 'utf8'));
    assert.ok(ranges.length > 0, `${file} gives no #semver: install range`);
    for (const range of ranges) assert.equal(range, readme, `${file} installs ${range}, the README ${readme}`);
  }
});

test('the README installs astro and tailwindcss in the ranges quire supports', () => {
  const { peerDependencies } = JSON.parse(readFileSync('package.json', 'utf8'));
  const readme = readFileSync('README.md', 'utf8');
  const command = `npm install astro@${peerDependencies.astro} tailwindcss@${peerDependencies.tailwindcss} `;
  assert.ok(readme.includes(command), `the README's install command should start: ${command}`);
});

test('the commits since the previous tag are the next release', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'quire-changelog-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.org', ...args], { cwd: root });
  git('init', '-q');
  git('commit', '-q', '--allow-empty', '-m', 'feat: first');
  git('tag', 'v0.1.0');
  git('commit', '-q', '--allow-empty', '-m', 'fix: second', '-m', 'BREAKING CHANGE: third');
  git('commit', '-q', '--allow-empty', '-m', 'docs: fourth');
  assert.equal(previousTag(root), 'v0.1.0');
  assert.deepEqual(commits(root, 'v0.1.0').map(({ subject }) => subject), ['fix: second', 'docs: fourth']);
  assert.equal(commits(root, 'v0.1.0')[0].body.trim(), 'BREAKING CHANGE: third');
});

test('the checker reads a hook message past Git comments and refuses a bad subject', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'quire-commit-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const message = join(root, 'MSG');
  const run = (...args) => spawnSync(process.execPath, [checker, ...args], { encoding: 'utf8' });
  writeFileSync(message, '# Please enter the commit message\nfeat(contents): add a tree\n\nBody.\n');
  assert.equal(run('--message', message).status, 0);
  writeFileSync(message, 'Add a tree\n');
  const refused = run('--message', message);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /commit message "Add a tree"/);
  assert.equal(run('--subject', 'fix: keep the page in view').status, 0);
  assert.equal(run('--subject').status, 2);
});
