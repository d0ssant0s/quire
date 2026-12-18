import assert from 'node:assert/strict';
import { test } from 'node:test';
import { availability, availabilityProblems, builtProblems, compare, staleText, successors } from './check-release-docs.mjs';

const changelog = '# Changelog\n\n## 0.10.1 (2026-12-18)\n\n## 0.10.0 (2026-12-17)\n';
const tagged = `# Changelog\n\n## 0.10.2 (2026-12-19)\n\n${changelog.slice('# Changelog\n\n'.length)}`;

test('text that states release status is stale at the next tag; a marked version is not', () => {
  const stale = [
    'They are unreleased: they are on `main`.',
    '| `Tabs` | Tabs over any content. Unreleased |',
    'They arrive with the next release after 0.10.1.',
    '`main` also holds two features no release includes yet.',
    'The newest release is 0.10.1.',
    'Early, before 1.0. The newest release, 0.10.1, holds the tokens.',
    'The latest version is v0.10.1.',
  ];
  for (const line of stale) assert.equal(staleText(line).length, 1, line);
  assert.deepEqual(staleText('a\nThey are unreleased.\n').map(({ line }) => line), [2]);
  const fine = [
    'They are available since 0.10.2. Until that release is tagged, they are only on `main`.',
    'Releases up to 0.10.1 hold the design tokens.',
    'for example 0.10.2, a patch release after 0.10.1 for features and fixes:',
    'The newest release is {release};',
    '`npm update` moves it to the newest release in the range.',
  ];
  for (const line of fine) assert.deepEqual(staleText(line), [], line);
});

test('features are marked by "since", frontmatter, props and the install table', () => {
  assert.deepEqual(availability('Available since 0.10.2.\nSince 0.5.0; see x'), ['0.10.2', '0.5.0']);
  assert.deepEqual(availability('---\nsince: 0.10.2\n---'), ['0.10.2']);
  assert.deepEqual(availability('<Docs since="0.10.2">'), ['0.10.2']);
  assert.deepEqual(availability('| Feature | Since |\n| --- | --- |\n| Header | 0.7.0, 0.8.0 |\n| Labels | 0.10.2 |'), ['0.7.0', '0.8.0', '0.10.2']);
  assert.deepEqual(availability('npm install astro@^7.4.0 "x.git#semver:^0.10.1"\n| `a` | b |'), []);
});

test('versions compare by number, and each has its successors', () => {
  assert.ok(compare('0.10.2', '0.10.1') > 0);
  assert.ok(compare('0.9.4', '0.10.0') < 0);
  assert.equal(compare('0.10.2', '0.10.2'), 0);
  assert.deepEqual(successors('0.10.1'), ['0.10.2', '0.11.0', '1.0.0']);
});

test('a marked version is a release in the changelog or the next one', () => {
  assert.deepEqual(availabilityProblems(['0.10.0', '0.10.1', '0.10.2'], '0.10.1', changelog), []);
  // The same docs once 0.10.2 is tagged: nothing to edit.
  assert.deepEqual(availabilityProblems(['0.10.0', '0.10.1', '0.10.2'], '0.10.2', tagged), []);
  assert.match(availabilityProblems(['0.10.3'], '0.10.1', changelog).join(), /0\.10\.3 .*cannot follow 0\.10\.1/);
  assert.match(availabilityProblems(['0.9.9'], '0.10.1', changelog).join(), /CHANGELOG\.md has no 0\.9\.9 section/);
  assert.match(availabilityProblems(['0.10.2'], '0.10.2', changelog).join(), /no 0\.10\.2 section/);
  assert.match(availabilityProblems(['0.10.2'], '0.10.1', tagged).join(), /has a 0\.10\.2 section, but the package version is 0\.10\.1/);
});

const badge = (since, released) =>
  released
    ? `<p data-since="${since}" data-released="true"><span>Since ${since}</span></p>`
    : `<p data-since="${since}" data-released="false"><span>Unreleased</span> On <code>main</code>, arriving in ${since}; the newest release is 0.10.1.</p>`;

test('a built page agrees with the package version before and after the tag', () => {
  const before = `<h1>Labels</h1>${badge('0.10.2', false)}<pre>x.git#semver:^0.10.1</pre>`;
  assert.deepEqual(builtProblems('a.html', before, '0.10.1'), []);
  const after = `<h1>Labels</h1>${badge('0.10.2', true)}<p>The newest release is 0.10.2;</p><pre>x.git#semver:^0.10.1</pre>`;
  assert.deepEqual(builtProblems('a.html', after, '0.10.2'), []);
});

test('a built page with stale release information is refused', () => {
  // Built from the pre-release source but read as 0.10.2: the badge still
  // calls the feature unreleased and names 0.10.1 as the newest release.
  const stale = builtProblems('labels.html', `<h1>Labels</h1>${badge('0.10.2', false)}`, '0.10.2');
  assert.match(stale.join('\n'), /labels\.html: 0\.10\.2 is shown as unreleased at 0\.10\.2/);
  assert.match(stale.join('\n'), /names 0\.10\.1 as the newest release at 0\.10\.2/);
  assert.match(builtProblems('a.html', `${badge('0.10.2', true)}`, '0.10.1').join(), /shown as released at 0\.10\.1/);
  assert.match(builtProblems('a.html', '<td>The dialog text; unreleased</td>', '0.10.2').join(), /says "unreleased" 1 times, but has 0 badge/);
  assert.deepEqual(builtProblems('a.html', '<script>const unreleased = 1;</script><p>ok</p>', '0.10.2'), []);
  assert.match(builtProblems('a.html', '<pre>x.git#semver:^0.10.1</pre>', '0.11.0').join(), /installs \^0\.10\.1, which excludes 0\.11\.0/);
});
