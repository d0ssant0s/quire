<!-- se-managed:start -->
## Working here

Understand the requested behavior, build the smallest working slice, run the relevant checks, and report the result.
Plan, write an ADR, track an issue, or ask for independent review only when the change gives a concrete reason.

- Run the example: `mise exec -- npm --workspace examples/basic run dev`.
- Check references, build, styles, and package licensing: `mise exec -- npm run check`.
- Check browser behavior: `mise exec -- npm run check:browser`; set `CHROMIUM=/usr/bin/chromium` to use the installed system browser if Playwright's browser is absent.
- The package is the repository root: `src/` owns the Astro integration and the page-shell components, `styles/` the CSS tokens, Tailwind theme and reading styles. Releases are tags cut with `npm run release`; see README.md.
- Registry publication is prohibited. Keep the package private; sites install tagged releases from Git, as `README.md` describes.
- `examples/basic/` owns the consuming Astro site and demonstration pages.
- `scripts/` owns reference, style, package-license, and browser checks, and hook setup.
- `README.md` describes current behavior and identifies planned features; `docs/GLOSSARY.md` holds the domain glossary. No design notes or ADR directory exists yet.
- Small changes go straight to implementation. For coordination, dependencies, or a durable queue, use the [issue tracker](docs/agents/issue-tracker.md).
- Standards: apply rule 009 of the `se-standards` shared profile to repository code and checks. Demonstrate that each affected invariant rejects a representative violation. Keep work open until verified. The remaining shared rules are provisional.
- `scripts/check-license.mjs` runs in `mise exec -- npm run check` and requires the root manifest to set `"private": true`.
<!-- se-managed:end -->
