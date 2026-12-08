# Logs Row Menu Closing Instantly in Firefox

This document covers a bug in the logs table where, in Firefox and with the page scrolled down, clicking the row actions button (the "...") sometimes appeared to do nothing. It was intermittent, affecting roughly half of the clicks under those conditions. When it happened, the menu did open, but it closed again within 10 to 50 ms, before its fade-in made it visible, so to the user it looked like it never opened. Chrome was not affected. It records the original report, every investigation attempt with its result, the mistakes made along the way, the root cause, the fix, and the tests added to guard against regressions.

## Summary

- **Status:** fixed. Both the menu closing and the follow-up scrollbar shift are resolved.
- **Symptom:** with the page scrolled down, clicking the "..." button on one of the last rows of the logs table sometimes did nothing visible, in roughly half of the clicks. In those cases the menu with "Ver detalle" and "Eliminar" never appeared, because it closed right after opening.
- **Browser:** Firefox only. Reproduced in the user's Firefox 161.0.1 and in Playwright's Firefox 155.0.
- **AI model:** Claude Opus 5.5 (`claude-opus-5-5`) on medium effort.
- **Root cause:** when the menu opened, MUI moved focus to the first menu item. Firefox scroll anchoring moved the document by a few fractional pixels when that focus landed inside the menu, which is portaled to the end of `body`. The table had a capture `scroll` listener on `window` that closed the menu on any scroll event, so it closed the menu immediately, before its fade-in transition finished.
- **Fix:** removed the `scroll` listener (and its `useEffect`) and closed the menu on user scroll intent instead, using `onWheel` and `onTouchMove` on the MUI `Menu`.
- **Regression test:** a Playwright test tagged `@firefox` that runs in both Chromium and Firefox. It covers both the menu closing and the follow-up scrollbar shift, and it fails 5 out of 5 times without either fix.
- **Follow-up:** with the menu no longer closing, the same Firefox scroll was still visible as a small scrollbar shift when the menu opened. It was fixed by turning off scroll anchoring on `<html>` only on the logs page and only in Firefox. See [Follow-up: Scrollbar Shift When Opening the Menu](#follow-up-scrollbar-shift-when-opening-the-menu).

## Original Report

> If you delete several logs, then scroll down and try to delete another log, one of the last ones, the menu does not open.

Facts gathered from the user during the investigation:

- It only happened in Firefox.
- The user never waited for the success toasts to disappear before clicking.
- The browser viewport was `1920x927` at `devicePixelRatio` 1, with a document `scrollHeight` of `1030`. The page could scroll by 103 pixels.
- The menu never became visible, not even briefly.

## Files Involved

- `src/components/pages/logs/LogsTable/LogsTable.tsx`
- `src/components/pages/logs/LogsTable/LogRowMenu/LogRowMenu.tsx`
- `src/components/pages/logs/LogsPageLayout/LogsPageLayout.styles.ts` (follow-up fix)
- `src/components/shared/ToastContainer/ToastContainer.tsx` (investigated, not changed)
- `e2e/logs/flows/logsRowMenu.ts` (new)
- `e2e/logs/logsPage.spec.ts`
- `e2e/logs/helpers/LogsTestHelpers.ts`
- `playwright.config.ts`
- `.github/workflows/e2e.yml`

## Original Code

The menu lived in `LogRowActionsCell` inside `LogsTable.tsx`. It was rendered only while `menuAnchor` was set, and a `useEffect` attached a capture `scroll` listener to `window` while it was open:

```tsx
useEffect(() => {
	if (menuAnchor === null) return;
	const onScroll = () => {
		if (paperRef.current) {
			paperRef.current.style.visibility = 'hidden';
		}
		setMenuAnchor(null);
	};
	window.addEventListener('scroll', onScroll, { capture: true });
	return () => {
		window.removeEventListener('scroll', onScroll, {
			capture: true,
		});
	};
}, [menuAnchor]);
```

`LogRowMenu.tsx` rendered an MUI `Menu` with `disableScrollLock` and a `Fade` transition. MUI's `Menu` focuses its first item automatically when it opens.

## Investigation Timeline

### 1. Reading the code

Before running anything, the code was read to form hypotheses:

- The capture `scroll` listener closes the menu on any scroll event from any element, so any scroll right after opening would make it look like the menu never opened. This turned out to be the right suspect, but it could not be confirmed at this stage.
- MUI's `ModalManager`, `FocusTrap` and `Popover` source was read to see whether deleting a row while its confirmation dialog was open could leave stale scroll lock or `aria-hidden` state behind. Nothing conclusive was found.

**Result:** plausible theories, no reproduction.

### 2. First e2e reproduction attempts (Chromium)

A temporary Playwright spec reproduced the reported flow: delete three logs, scroll down with the mouse wheel, click the "..." on the last row. Scroll events were logged with a capture listener.

Variations tried:

- Production build (`pnpm build && pnpm preview`) at `1280x600`
- A development build with React StrictMode, served with `vite preview`
- A table with fewer entries, so the table shrinks after deleting
- The button partially outside the viewport
- Real scrollbars (Chromium headless hides them by default)

**Result:** the menu opened in every case and no scroll events fired after the click. Everything ran in Chromium only, which later turned out to be the key gap.

### 3. Click-order script against the dev server

At the user's request, a standalone Playwright script drove Chromium against `localhost:5173`. It clicked rows in a non-adjacent order (2, 8, 3, 9, 1, 10, 5, 7, 4, 6) without closing menus in between. Because Playwright starts a fresh browser profile, the user's 52 logs were not available, so the 71-entry fixture was seeded.

**Result:** every other click failed. This was MUI's normal modal behavior, not the bug. While a menu is open, an invisible backdrop covers the page, so the next click only closes the open menu.

The same script was then run in Firefox. Row 3 failed differently: the menu opened and two scroll events followed immediately, moving `scrollY` from 96.48 to 95.87. This was the first real evidence of the Firefox behavior, but it was not followed up at the time.

### 4. Click-order test with deletions

The e2e test was rewritten to open each row's menu by clicking, click "Eliminar" and confirm, in the same non-adjacent order, at `1280x600`.

**Result:** in Firefox it failed on row 3. A mistake in the test hid the real error. `toBeVisible({ timeout: 0 })` in Playwright means "wait forever", not "check once", so the test hit the 30 second timeout.

### 5. The toast theory (wrong for the user's bug)

An `elementFromPoint` check before the click showed that, for row 3, the element under the cursor was the success toast (`<div role="status">Log eliminado correctamente.</div>`), not the button.

This led to two incorrect claims:

- That the toast covering the button was the cause of the user's bug.
- That Firefox had nothing to do with it.

Running the same test in Chromium without waiting for toasts failed the same way, which seemed to support the toast theory. The user challenged it correctly:

- The toast is small (about 270x50 pixels) and sits in the top-right corner.
- The user clicks the last rows, which are at the bottom of the screen.

**What was actually happening:** the overlap only existed because of the test setup. At `1280x600` the actions column reaches the toast's horizontal range, and `scrollIntoViewIfNeeded` scrolled up to row 3 and left it at the very top edge of the viewport, inside the strip covered by the toast. It was a real but different problem, created by the test.

### 6. Real screen sizes

The test was run at `1920x1080` and `1920x950`.

**Result:** both browsers passed, but `scrollY` stayed at 0 because the whole page fit in the viewport. Nothing scrolled, so the bug could not appear. Then the user provided the real viewport (`1920x927`, `scrollHeight` 1030). Running the delete, scroll and click flow at that exact size still passed in headless Firefox and Chromium. This flow clicked rows that were already visible and did not check the bottom rows under all timings.

### 7. Debug logs in the source code

At the user's request, temporary `console.log` calls with a `[LogsDebug]` prefix were added to `LogsTable.tsx` and `LogRowMenu.tsx`:

- Global capture `pointerdown` and `click` listeners logging the target, `elementFromPoint`, and the number of open menus, dialogs and toasts
- `handleOpenMenu` and `handleCloseMenu` (with a stack trace)
- The `scroll` listener being attached, firing and being removed
- MUI `onClose` with its `reason`
- The `Fade` transition `onEnter`, `onEntered` (with position, opacity and visibility) and `onExit`
- The `Suspense` fallback and `ErrorBoundary` for the lazy menu chunk

The exact code of every log, where each one was placed, and how Playwright forwarded them are documented in [Appendix: Debug Instrumentation](#appendix-debug-instrumentation).

Playwright forwarded and serialized these logs to the terminal. Re-running the `1280x600` scenario confirmed that the row 3 failure there was purely the toast artifact: the `pointerdown` target was the toast, `handleOpenMenu` never ran, and there were no errors. The `Suspense fallback` log turned out to be noise, because the fallback prop is evaluated on every render even when nothing suspends.

### 8. The matrix that found the bug

To stop guessing, a matrix spec generated one test per combination at the user's viewport (`1920x927`):

| Dimension                  | Values                                          |
| -------------------------- | ----------------------------------------------- |
| Deletions before scrolling | 1, 3, 5 (without waiting for toasts)            |
| Scroll                     | one wheel step of 600, or five steps of 60      |
| Click timing               | immediately after scrolling, or after 600 ms    |
| Row clicked                | 8, 9, 10                                        |
| Data                       | fixture messages, or messages tripled in length |

That is 72 tests per browser. Each test clicked the button with real mouse coordinates and checked that the menu was visible after 150 ms and after 850 ms.

**Result in Firefox:** 32 of 72 failed. In most failures the button really was under the cursor. The app logs showed this sequence every time:

```
handleOpenMenu                  the click reached the button
LogRowMenu render (open: true)  the menu rendered
Menu transition onEnter         the fade-in started
scroll -> closing menu          target: document, scrollY 103 -> 101.67
scroll listener removed
```

`onEntered` never fired, so the menu closed before its fade-in completed. The scroll handler also set `visibility: hidden` on the paper synchronously, so not even the first frame was visible. This matches the user's description exactly.

**Result in Chromium:** 5 of 36 failed, all with `click=immediate` and a single wheel step. In those cases `scrollY` was still 0 when the test measured the button, because the wheel scroll had not been applied yet. The test clicked while the page was still moving. That is a test artifact, not the bug.

### 9. Scroll trace

A focused trace recorded every `scroll` event, every `focusin` event, and document resizes, for the failing Firefox scenarios:

```
t=12ms  focusin button                scrollY=103
t=40ms  focusin li[role=menuitem]     scrollY=99.48
t=47ms  focusin button                scrollY=99.48
t=58ms  focusin li[role=menuitem]     scrollY=99.48
        scroll -> closing menu
```

Findings:

- `scrollY` changes exactly when focus moves to the first menu item.
- `scrollHeight` stays at 1030 throughout, so nothing in the layout changes size.
- The movement is a few fractional pixels, between 0.5 and 5.
- The extra `button` and `menuitem` focus moves come from React StrictMode in development, but the scroll already happens on the first focus of the menu item. The production build reproduces it too (see Verification).

## Root Cause

1. The user scrolls to the bottom of the page (`scrollY` at its maximum).
2. The user clicks the "..." button. `menuAnchor` is set and the `Menu` mounts.
3. MUI focuses the first menu item. The menu is portaled to the end of `body` and was inserted moments before.
4. Firefox scroll anchoring moves the document by a few fractional pixels when that focus happens. Chromium does not. This was refined during the follow-up: it is not a regular focus `scrollIntoView`, because `preventScroll: true` does not prevent it, and turning off scroll anchoring does.
5. The capture `scroll` listener treats that as the user scrolling, hides the paper and calls `setMenuAnchor(null)`.
6. The menu unmounts within roughly 10 to 50 ms, before its fade-in completes. To the user it never appeared.

Why each condition in the report mattered:

- **Firefox only:** only Firefox scrolls on that focus.
- **Scrolled down:** it reproduced with the page at its maximum scroll, which is where the user is when clicking the last rows.
- **Intermittent:** it failed in roughly half of the attempts. The plain DOM experiments in the follow-up, without React or MUI, were intermittent too, so the variation comes from Firefox itself. The same steps sometimes trigger the shift and sometimes do not, and the investigation did not find what makes the difference inside Firefox.
- **Deleting logs:** not a cause. It also happens with a single deletion and with a 600 ms pause after scrolling. Deleting was simply what led the user to scroll down.

## Mistakes Made During the Investigation

- **Testing only in Chromium for too long.** The project's Playwright config only had a Chromium project, and the early attempts never ran Firefox.
- **Overstating the toast theory.** A failure created by the test's own viewport and scrolling was presented as the cause of the user's bug, and the Firefox-only aspect was dismissed without evidence. The user's objections were correct.
- **`timeout: 0` in Playwright assertions.** It means "no timeout", not "check once", which turned a clear assertion failure into a test timeout.
- **Assuming a fresh browser had the user's data.** Playwright launches its own profile, so the user's localStorage (52 logs) was never available.
- **Not following up on the first Firefox signal.** The sub-pixel scroll events seen in step 3 were the real cause, but they were set aside for the toast theory.
- **Proposing `test.setTimeout` instead of making the test fit the default timeout,** and adding a `useEffect` based design in the first round of fix proposals even though `useEffect` is prohibited in this project.

## Fix Options Considered

1. **Ignore small scrolls.** Keep the `scroll` listener but only close the menu if the document moves more than about 8 pixels from where it was when the menu opened. Rejected because the threshold is a magic number, and it still relies on `useEffect`.
2. **Close on user scroll intent.** Close the menu on `wheel` and `touchmove` instead of `scroll`, so programmatic scrolls (like the focus side effect) are ignored. **Chosen.**
3. **Prevent the focus scroll.** Disable MUI's autofocus and focus the first item manually with `preventScroll`. Rejected because it depends on MUI's internal focus handling (`FocusTrap`, `MenuList`), which could still call `focus()` without `preventScroll`. Testing during the follow-up showed it would not have worked anyway, since `preventScroll` does not stop the Firefox scroll.

The chosen option was then adapted so it does not use `useEffect` or global listeners. While the `Menu` is open, its modal root covers the whole viewport (the invisible backdrop plus the paper), so any wheel or touch scroll by the user goes through it. The handlers can therefore be plain React props on the `Menu`.

## Solution

`LogRowMenu.tsx`:

```tsx
export const LogRowMenu = ({
	anchorEl,
	onClose,
	actions,
	paperRef,
}: LogRowMenuProps) => {
	const handleUserScroll = () => {
		if (paperRef.current) {
			paperRef.current.style.visibility = 'hidden';
		}
		onClose();
	};

	return (
		<Menu
			anchorEl={anchorEl}
			open={anchorEl !== null}
			onClose={onClose}
			onWheel={handleUserScroll}
			onTouchMove={handleUserScroll}
			anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
			transformOrigin={{ vertical: 'top', horizontal: 'right' }}
			slots={{ transition: Fade }}
			slotProps={{
				paper: { className: menuPaperStyle, ref: paperRef },
			}}
			disableScrollLock
		>
			{/* menu items unchanged */}
		</Menu>
	);
};
```

`LogsTable.tsx`: the `useEffect` with the `scroll` listener, its block comment, and the `useEffect` import were removed.

The paper is still hidden synchronously before closing, as the previous handler did, so MUI's `Popover` does not visibly reposition it before React unmounts it.

### Behavior Change

- **Before:** any scroll closed the menu, including programmatic ones.
- **After:** only a wheel or touch scroll by the user closes it. Dragging the scrollbar or middle-click autoscroll keeps the menu open, and the `Popover` repositions it to follow the button because `disableScrollLock` makes it listen to window scroll.

## Tests

### Regression test

`e2e/logs/flows/logsRowMenu.ts` exports `assertRowMenuStaysOpenAtBottom`, called from `logsPage.spec.ts` as:

```ts
test(
	'logs page: row menu stays open at the bottom of the page and closes on wheel scroll',
	{ tag: '@firefox' },
	async ({ page }) => {
		await assertRowMenuStaysOpenAtBottom(page);
	},
);
```

The flow:

1. Loads the fixture at `1920x927` and scrolls with the wheel until the page reaches the bottom.
2. For rows 10, 9, 8, 7 and 6, opens the menu, checks that it is visible and still visible after 700 ms, checks that `scrollY` did not change while it opened, then closes it by clicking outside.
3. Opens the menu again, scrolls with the wheel, and checks that it closes.

The five attempts are there because the bug was intermittent, appearing on roughly half of the clicks. A single attempt would often miss it.

The `scrollY` check was added with the follow-up fix (see [Follow-up: Scrollbar Shift When Opening the Menu](#follow-up-scrollbar-shift-when-opening-the-menu)). Without it, the test only checked that the menu stayed open, which passes with or without the follow-up fix.

This test replaced an earlier "wheel scroll closes the open row menu" test, which passed with and without the fix and therefore did not guard against the bug.

### Diagnostic matrix

The matrix is not kept in the repository. The regression test already covers both problems, and the matrix took about 2 minutes in Chromium and about 6 in Firefox. It is described in [step 8 of the investigation timeline](#8-the-matrix-that-found-the-bug), in case it ever needs to be rebuilt.

### Helper

`LogsTestHelpers.getRowMenuButton(page, rowIndex)` was added as a role-based locator for a row's "..." button. `openDetailDialog` and `openDeleteDialog` now use it instead of repeating the same locator.

### Playwright and CI configuration

- `playwright.config.ts` gained a `firefox` project with `grep: /@firefox/`. It only runs tests tagged `@firefox`, while the `chromium` project keeps running everything. The tag is named after the extra browser it adds, since only Chromium and Firefox are configured.
- `.github/workflows/e2e.yml` now installs both browsers (`playwright install --with-deps chromium firefox`).
- The Playwright browser cache key now includes the browser list (`playwright-${{ runner.os }}-chromium-firefox-...`). The old key only depended on the lockfile, so a cache saved with Chromium alone would have been restored forever and Firefox would have been downloaded on every run.
- Estimated extra CI time: about 15 to 30 seconds per run, mostly the first Firefox download and the Firefox test itself.

## Verification

All verification runs used the production build (`pnpm build && pnpm preview`) unless noted.

| Check                                                               | Result                                                           |
| ------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Matrix, 36 fixture scenarios, Firefox, without the fix              | 19 failed, all at the first "menu is visible" check              |
| Matrix, 36 fixture scenarios, Firefox, with the fix                 | 36 passed                                                        |
| Regression test, Firefox, without the fix, 5 repeats                | 5 failed                                                         |
| Regression test, Chromium and Firefox, with the fix, 3 repeats each | 6 passed                                                         |
| `pnpm lint`                                                         | Passed                                                           |
| `pnpm format:check`                                                 | Passed                                                           |
| `pnpm type-check`                                                   | Passed                                                           |
| `pnpm test`                                                         | 321 tests passed                                                 |
| `pnpm test:e2e`                                                     | 70 tests passed                                                  |
| `pnpm audit`                                                        | Passed at the CI threshold (no high or critical vulnerabilities) |

To check the "without the fix" cases, the two source files were temporarily replaced with their `HEAD` versions and then restored.

## Follow-up: Scrollbar Shift When Opening the Menu

### Report

After the fix, the menu opened correctly in Firefox, but opening it caused a small layout shift: the scrollbar moved by 1 or 2 pixels. It did not happen in Chrome.

### Findings

A measurement script opened the menu on rows 3 and 10, with the page at the top and at the bottom, and recorded `scrollY` and `focusin` events. It ran against the dev server with the fix in place.

- In Firefox, with the page scrolled to the bottom (`scrollY` 103), opening the menu moved `scrollY` to values like 101.32 and it stayed there. This happened in roughly 6 of 10 openings.
- With the page at the top, nothing moved, since the page cannot scroll further up.
- Chromium never moved.
- It is the same Firefox scroll that caused the original bug. The fix stopped it from closing the menu, but the scroll itself still happened.

Experiments with plain DOM, without React or MUI, narrowed down the trigger:

| Experiment                                                                       | Scroll moved        |
| -------------------------------------------------------------------------------- | ------------------- |
| Append a `position: fixed` element to `body` without focusing anything           | No                  |
| Set `aria-hidden` on `#root`                                                     | No                  |
| Focus an element already in the page flow (a row button)                         | No                  |
| Append a `fixed` or `absolute` element to `body` and focus inside it immediately | Yes, intermittently |
| Same, with `focus({ preventScroll: true })`                                      | Yes                 |
| Same, focusing on the next animation frame                                       | Yes                 |
| Same, focusing 100 ms or more after inserting                                    | No                  |
| Any of the above with `overflow-anchor: none` on `<html>`                        | No                  |

Conclusion: in Firefox, focusing an element shortly after it is appended to the end of `body` makes scroll anchoring adjust the scroll position by a fraction of a pixel up to about 5 pixels, while the page is scrolled. MUI's `Menu` portals itself to the end of `body` and focuses its first item right away, so it hits exactly this case. It looks like a Firefox bug.

### Attempts That Did Not Work

| Attempt                                                                                    | Result                                                                                                                                                      |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Turn off MUI autofocus and focus the first item with `preventScroll: true` in `onEntering` | Still shifted. The diagnosis behind it (a regular focus `scrollIntoView`) was wrong                                                                         |
| `overflow-anchor: none` on the table, the table container, the menu root or the menu paper | Still shifted. On any element other than the scroll container, it only excludes that subtree from being picked as the anchor, and Firefox picks another one |
| `overflow-anchor: none` on `<html>` only while a menu is open (`html:has([role="menu"])`)  | Still shifted. The rule turns on in the same instant as the focus, which is too late                                                                        |
| Turn off MUI autofocus and focus the first item later, in `onEntered`                      | Still shifted, and it broke keyboard use: focus stayed on the "..." button, so arrows, Escape and Enter stopped working                                     |
| Simulate a `Popper` style menu (absolute container instead of fixed)                       | Still shifted, so replacing `Menu` with `Popper` would not help                                                                                             |
| `overflow-anchor: none` on `<html>` for the whole app                                      | Fixed it, but rejected by the user as too global                                                                                                            |

### Solution

`LogsPageLayout.styles.ts`:

```ts
export const layoutStyle = css`
	display: flex;
	flex-direction: column;
	align-items: stretch;
	width: 100%;
	gap: 1rem;
	margin: 2rem 0;

	/* Firefox scroll anchoring shifts the page a few pixels when the
	   row menu opens and focuses its first item while the page is
	   scrolled. */
	@supports (-moz-appearance: none) {
		html:has(&) {
			overflow-anchor: none;
		}
	}
`;
```

- `overflow-anchor: none` only turns anchoring off when it is set on the scroll container, which is `<html>`.
- Emotion replaces `&` with the layout's own class, so `html:has(&)` only matches while the logs page is mounted. Unlike the per-menu attempt, the rule is already active before any click.
- `@supports (-moz-appearance: none)` limits the rule to Firefox, since only Firefox recognizes that property. If Firefox ever drops it, the rule stops applying silently.
- `LogRowMenu.tsx` and `LogsTable.tsx` were not changed by this follow-up.

Trade-off: on the logs page in Firefox, the browser no longer uses scroll anchoring. That only matters if content above the visible area changes height while the page is scrolled, and nothing on this page does that. Every other page, and every other browser, keeps the default behavior.

The `@firefox` regression test covers the shift too. Each time it opens a menu, it checks that `scrollY` is the same before and after opening. Without the CSS rule it failed 5 out of 5 times in Firefox, with values like 103 becoming 100.13, and with the rule it passes in both browsers.

### Verification

| Check                                                                                   | Result                                |
| --------------------------------------------------------------------------------------- | ------------------------------------- |
| Firefox, opening the menu on rows 3 and 10, page at the top and at the bottom, 5 rounds | 0 shifts in 20 openings               |
| `overflow-anchor` on `<html>` on `/logs`                                                | `none` in Firefox, `auto` in Chromium |
| After navigating inside the app to `/recursos`, and after loading `/` directly          | `auto` in both browsers               |
| Regression test with the `scrollY` check, Firefox, without the CSS rule, 5 repeats      | 5 failed at the `scrollY` check       |
| Regression test with the `scrollY` check, Chromium and Firefox, 3 repeats each          | 6 passed                              |
| Logs e2e suite, including the `@firefox` regression test                                | 22 of 22 passed                       |
| `pnpm type-check`, ESLint and Prettier on the changed file                              | Passed                                |

### Mistakes Made During the Follow-up

- **Applying a fix before verifying the diagnosis.** The `preventScroll` change was based on the original assumption that the focus itself scrolled the page. Measuring afterwards showed the scroll still happened.
- **The delayed focus attempt broke keyboard navigation.** It was reverted.
- **Overwriting a source file with a shell redirect while the dev server was running.** The redirect truncates the file before writing it, Vite read the empty version, and served a module without the `LogRowMenu` export until the file was touched again. The menu did not open in the dev server during that time. Source files should be changed with an editor tool, not a redirect.
- **Proposing a global `overflow-anchor: none`** before looking for a scoped way to apply it.

## Side Findings

- **MUI menu backdrop:** while a row menu is open, clicking another row's "..." only closes the open menu, because the click hits the invisible backdrop. This is MUI's standard modal behavior and was not changed.
- **Toast overlap at narrow viewports:** at `1280x600`, if a row's "..." button ends up in the top 50 pixels of the viewport while a success toast is visible, the toast intercepts the click. This requires a narrow viewport and the row being at the very top edge. It does not happen at the user's `1920x927`. It was not fixed because the toast position is a deliberate design choice (top-right).
- **Playwright actionability:** `locator.click()` waits until the target can receive the click, so standard tests silently wait out overlays like toasts. Tests that need to reproduce real user timing have to click with `page.mouse.click()` at coordinates.

## Appendix: Debug Instrumentation

All logs used the `[LogsDebug]` prefix so they could be filtered in the browser console and found again with a search. They were temporary. Before applying the fix, both source files were restored with:

```bash
git checkout -- src/components/pages/logs/LogsTable/LogsTable.tsx src/components/pages/logs/LogsTable/LogRowMenu/LogRowMenu.tsx
```

None of this code is in the repository anymore. The snippets below are written against the original (unfixed) code, so they can be put back to investigate a similar issue.

### `LogsTable.tsx`, module level

Placed right after the `DEFAULT_ROWS_PER_PAGE` constant. A small formatter for elements, and two global capture listeners that log what actually received each click, what was under the cursor, and how many menus, dialogs and toasts were open at that moment.

```tsx
const describeElement = (element: Element | null): string => {
	if (element === null) return 'null';
	const label = element.getAttribute('aria-label');
	const role = element.getAttribute('role');
	return `<${element.tagName.toLowerCase()}${label ? ` aria-label="${label}"` : ''}${role ? ` role="${role}"` : ''} class="${element.className.toString().slice(0, 60)}">`;
};

document.addEventListener(
	'pointerdown',
	(event) => {
		const target =
			event.target instanceof Element ? event.target : null;
		const button = target?.closest('button');
		console.log('[LogsDebug] pointerdown', {
			target: describeElement(target),
			closestButton: describeElement(button ?? null),
			elementFromPoint: describeElement(
				document.elementFromPoint(event.clientX, event.clientY),
			),
			clientX: event.clientX,
			clientY: event.clientY,
			scrollY: window.scrollY,
			openMenus: document.querySelectorAll('[role="menu"]').length,
			openDialogs:
				document.querySelectorAll('[role="dialog"]').length,
			toasts: document.querySelectorAll('[role="status"]').length,
		});
	},
	{ capture: true },
);

document.addEventListener(
	'click',
	(event) => {
		const target =
			event.target instanceof Element ? event.target : null;
		console.log('[LogsDebug] click', {
			target: describeElement(target),
			closestButton: describeElement(
				target?.closest('button') ?? null,
			),
		});
	},
	{ capture: true },
);
```

Because these listeners are registered at module level, hot module reload adds them again on every save. Reload the page fully after editing the file.

### `LogsTable.tsx`, inside `LogRowActionsCell`

At the top of the component body, before the handlers. It logs every render of a row's actions cell. In development, StrictMode renders twice, so each log appears doubled. It was filtered out in most runs because of the volume.

```tsx
console.log('[LogsDebug] LogRowActionsCell render', {
	entryId: entry.id,
	menuOpen: menuAnchor !== null,
	anchorConnected: menuAnchor?.isConnected,
	deletionIsOpen,
	detailIsOpen,
});
```

`handleOpenMenu` and `handleCloseMenu`. If `handleOpenMenu` does not appear after a `pointerdown`, the click never reached the button. The stack in `handleCloseMenu` shows which path closed the menu.

```tsx
const handleOpenMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
	const rect = event.currentTarget.getBoundingClientRect();
	console.log('[LogsDebug] handleOpenMenu', {
		entryId: entry.id,
		buttonRect: {
			top: rect.top,
			bottom: rect.bottom,
			left: rect.left,
			right: rect.right,
		},
		scrollY: window.scrollY,
		innerHeight: window.innerHeight,
	});
	setMenuAnchor(event.currentTarget);
};

const handleCloseMenu = () => {
	console.log('[LogsDebug] handleCloseMenu', {
		entryId: entry.id,
		stack: new Error('handleCloseMenu').stack,
	});
	setMenuAnchor(null);
};
```

`handleConfirmDelete`, at the start and after `deleteEntry`:

```tsx
console.log('[LogsDebug] handleConfirmDelete', { entryId: entry.id });
const deleted = deleteEntry(entry.id);
console.log('[LogsDebug] deleteEntry result', {
	entryId: entry.id,
	deleted,
});
```

The original `scroll` listener effect, instrumented. These were the logs that revealed the bug: `scroll -> closing menu` with `target: document` and a `scrollY` a few fractional pixels below the value at open time.

```tsx
useEffect(() => {
	if (menuAnchor === null) return;
	console.log('[LogsDebug] scroll listener attached', {
		entryId: entry.id,
		scrollY: window.scrollY,
	});
	const onScroll = (event: Event) => {
		const target =
			event.target instanceof Element ? event.target : null;
		console.log('[LogsDebug] scroll -> closing menu', {
			entryId: entry.id,
			target: target === null ? 'document' : describeElement(target),
			scrollY: window.scrollY,
			paperMounted: paperRef.current !== null,
		});
		if (paperRef.current) {
			paperRef.current.style.visibility = 'hidden';
		}
		setMenuAnchor(null);
	};
	window.addEventListener('scroll', onScroll, { capture: true });
	return () => {
		console.log('[LogsDebug] scroll listener removed', {
			entryId: entry.id,
		});
		window.removeEventListener('scroll', onScroll, {
			capture: true,
		});
	};
}, [menuAnchor]);
```

The `ErrorBoundary` and `Suspense` around the lazy `LogRowMenu`, to detect problems loading its chunk:

```tsx
<ErrorBoundary
	onError={(error: Error) => {
		console.log('[LogsDebug] menu ErrorBoundary', {
			entryId: entry.id,
			error,
		});
		Toast.error(LOGS_MESSAGES.MENU_CHUNK_ERROR);
	}}
	fallback={() => {
		return null;
	}}
>
	<Suspense
		fallback={
			<>
				{console.log('[LogsDebug] menu Suspense fallback', {
					entryId: entry.id,
				})}
			</>
		}
	>
		{/* LogRowMenu unchanged */}
	</Suspense>
</ErrorBoundary>
```

The `Suspense` fallback log turned out to be noise. React evaluates the `fallback` prop on every render even when nothing suspends, so it fired for every row on every render. A log inside a component rendered as the fallback would only fire when the component actually suspends.

### `LogRowMenu.tsx`

A render log, MUI's close `reason`, the `Fade` transition lifecycle, and menu item clicks. A failed open shows `onEnter` without a matching `onEntered`. `onEntered` logs the paper's position, opacity and visibility, to rule out a menu that is open but off screen or invisible.

```tsx
export const LogRowMenu = ({
	anchorEl,
	onClose,
	actions,
	paperRef,
}: LogRowMenuProps) => {
	console.log('[LogsDebug] LogRowMenu render', {
		open: anchorEl !== null,
		anchorConnected: anchorEl?.isConnected,
	});

	return (
		<Menu
			anchorEl={anchorEl}
			open={anchorEl !== null}
			onClose={(_event, reason) => {
				console.log('[LogsDebug] Menu onClose', { reason });
				onClose();
			}}
			anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
			transformOrigin={{ vertical: 'top', horizontal: 'right' }}
			slots={{ transition: Fade }}
			slotProps={{
				paper: { className: menuPaperStyle, ref: paperRef },
				transition: {
					onEnter: () => {
						console.log('[LogsDebug] Menu transition onEnter');
					},
					onEntered: (node: HTMLElement) => {
						const rect = node.getBoundingClientRect();
						const style = window.getComputedStyle(node);
						console.log(
							'[LogsDebug] Menu transition onEntered',
							{
								rect: {
									top: rect.top,
									left: rect.left,
									width: rect.width,
									height: rect.height,
								},
								opacity: style.opacity,
								visibility: style.visibility,
								innerHeight: window.innerHeight,
							},
						);
					},
					onExit: () => {
						console.log('[LogsDebug] Menu transition onExit');
					},
				},
			}}
			disableScrollLock
		>
			{actions.map((action) => {
				const Icon = icons[action.icon];
				return (
					<MenuItem
						key={action.label}
						onClick={() => {
							console.log('[LogsDebug] MenuItem click', {
								label: action.label,
							});
							action.onClick();
							onClose();
						}}
					>
						<Icon />
						{action.label}
					</MenuItem>
				);
			})}
		</Menu>
	);
};
```

### Forwarding the logs from Playwright

By default, `message.text()` prints objects passed to `console.log` as `JSHandle@object`. Each argument has to be serialized with `jsonValue()`. This listener goes in the flow before navigating. It skips the two noisy logs and stores each entry by index, so the order is kept even though serialization is asynchronous.

```ts
const appLogs: string[] = [];
page.on('console', (message) => {
	if (!message.text().includes('[LogsDebug]')) return;
	if (message.text().includes('Suspense fallback')) return;
	if (message.text().includes('LogRowActionsCell render')) return;
	const index = appLogs.length;
	appLogs.push(message.text());
	void Promise.all(
		message.args().map((arg) => {
			return arg.jsonValue().catch(() => {
				return '<unserializable>';
			});
		}),
	).then((values) => {
		appLogs[index] = values
			.map((value) => {
				return typeof value === 'string'
					? value
					: JSON.stringify(value);
			})
			.join(' ');
	});
});
page.on('pageerror', (error) => {
	appLogs.push(`pageerror: ${error.message}`);
});
```

To print only the logs produced by the click under test, save `const logStart = appLogs.length` right before the click. On failure, wait about 200 ms so pending serializations finish, then print `appLogs.slice(logStart)`.

### Scroll trace from the test

Separate from the app logs, this was injected with `page.evaluate` right before the click. It records every `scroll` event, every `focusin`, and document resizes, with timestamps relative to the injection. This trace showed that `scrollY` changed exactly when focus moved to the first menu item, while `scrollHeight` stayed constant.

```ts
await page.evaluate(() => {
	const trace: string[] = [];
	(window as Window & { scrollTrace?: string[] }).scrollTrace = trace;
	const start = performance.now();
	const describe = (element: Element | null): string => {
		if (element === null) return 'null';
		return `${element.tagName.toLowerCase()}[role=${element.getAttribute('role')}]`;
	};
	window.addEventListener(
		'scroll',
		() => {
			trace.push(
				`t=${Math.round(performance.now() - start)}ms scrollY=${window.scrollY} scrollHeight=${document.documentElement.scrollHeight} active=${describe(document.activeElement)}`,
			);
		},
		{ capture: true },
	);
	document.addEventListener(
		'focusin',
		(event) => {
			trace.push(
				`t=${Math.round(performance.now() - start)}ms focusin ${describe(event.target instanceof Element ? event.target : null)} scrollY=${window.scrollY}`,
			);
		},
		{ capture: true },
	);
	new ResizeObserver(() => {
		trace.push(
			`t=${Math.round(performance.now() - start)}ms resize scrollHeight=${document.documentElement.scrollHeight} scrollY=${window.scrollY}`,
		);
	}).observe(document.documentElement);
});
```

On failure, read it back with `page.evaluate(() => (window as Window & { scrollTrace?: string[] }).scrollTrace ?? [])`.
