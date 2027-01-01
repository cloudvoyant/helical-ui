# TableOfContents

## Behavior

`TableOfContents` renders navigation for existing `h2`–`h6` headings. When `items` is omitted, it collects headings from the document or supplied `scrollEl`, assigns stable anchor ids to headings without one, and tracks active headings through Ark UI's TOC machine (`@ark-ui/react/toc` and `@ark-ui/svelte/toc`).

The active range may include multiple visible headings at once. The high-level renderer marks exactly one link current (`data-current` and `aria-current="location"`): the last active heading in document order.

Six presentations are supported: `default`, `indicator`, `hover`, `rail`, `tree`, and `collapsible`.

## Public API

Exported from `@cloudvoyant/helical-react` and `@cloudvoyant/helical-svelte`:

- `TableOfContents` (`items`, `headingSelector`, `variant`, `value`, `scrollEl`, `title`, `activeIds`, `defaultActiveIds`, `onActiveChange`, `rootMargin`, `scrollBehavior`, `autoScroll`, `className` / `class`)
- `useToc`
- Types: `TableOfContentsProps`, `TocVariant`, `TocActiveChangeDetails`, `UseTocProps`, `UseTocReturn`

Shared helpers and styles live in `@cloudvoyant/helical-ui` (`libs/helical-ui/src/toc.ts`).

## Design

```mermaid
flowchart LR
    Core["@cloudvoyant/helical-ui\n(toc.ts: collectTocItems, getTocCurrentValue,\nmeasureTocIndicatorTop, buildTocTree, cva)"] --> React["@cloudvoyant/helical-react\n(TableOfContents + @ark-ui/react/toc)"]
    Core --> Svelte["@cloudvoyant/helical-svelte\n(TableOfContents + @ark-ui/svelte/toc)"]
    React --> Docs["apps/docs\n(TableOfContents.astro in right PageGutter)"]
```

## Implementation

```mermaid
flowchart TD
    Caller["TableOfContents props"] --> HasValue{"value supplied?"}
    HasValue -- "yes" --> View["TocView\n(reuses caller's machine)"]
    HasValue -- "no" --> HasItems{"items supplied?"}
    HasItems -- "yes" --> Owned["OwnedTableOfContents\n(owns 1 useToc machine)"]
    HasItems -- "no" --> Auto["TocAutoOwned\n(collectTocItems -> OwnedTableOfContents)"]
    Auto --> Owned
    Owned --> View
    View --> Indicator["Single persistent TocIndicator\n(top synced via measureTocIndicatorTop + ResizeObserver)"]
```

- Pass `value` from `useToc` when a caller owns the machine; `TableOfContents` renders it without creating a second machine.
- In `indicator` mode, a single `TocIndicator` stays mounted and tracks the current item's `offsetTop` via `measureTocIndicatorTop` + `ResizeObserver` so transitions slide smoothly without unmounting or bouncing when multiple headings are active.
- `hover` and `collapsible` keep `TocTitle` visually hidden (`sr-only`) so the nav landmark's `aria-labelledby` always resolves.
