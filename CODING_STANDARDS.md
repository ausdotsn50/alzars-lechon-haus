# Coding standards

The code review reads this file. It holds judgement calls only. A rule that a tool can check belongs in a test or in the CI workflow.

## Where the other rules live

- `DESIGN.md` holds the UI rules: colors, type, spacing, components. Read it for any change to a page or a component.
- The header of `tests/site.mjs` says how the build-site checks work. The browser layout checks are in `tests/layout/`, and the header of `tests/layout/browser.mjs` lists the gotchas of measuring in Chrome.

## Checks

- A check takes its expected values from the spec (the ticket, `DESIGN.md` or the site data), never from the code under test. If a value can only come from a measurement, the check says where and when it was measured.
- A rule about rendered sizes is checked in `tests/layout/`, in a browser, not by reading the CSS text.
- A layout check gives the page the device it would have at that width: below 56em a touch screen, from 56em up a mouse.
- A check that opens a resource closes it in the test that opened it, also when the test fails.
- A failure message names the page, the width and the element, so that the reader does not need to run the check again to find the problem.

## Comments and docs

Comments and docs use plain English:

- Short sentences in the active voice, and simple tenses.
- `must` or `can`, not "should" or "may".
- No semicolons or em-dashes in prose.
- A comment says why the code does something, or which ticket decided it. It does not repeat what the code says.
