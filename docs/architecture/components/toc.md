# TableOfContents

## Overview

`TableOfContents` provides active-section navigation for `@cloudvoyant/helical-react` and `@cloudvoyant/helical-svelte`, sharing heading collection, tree derivation, indicator geometry, and `tocStyles` from `@cloudvoyant/helical-ui`. It wraps the published `@ark-ui/react/toc` and `@ark-ui/svelte/toc` primitives and supports six variants: `default`, `indicator`, `hover`, `rail`, `tree`, and `collapsible`.

## Design

### Layout

```text
+-------------------------------------------------------------------+
| [PageContent]                     | [PageGutter / TableOfContents]|
|  h2 Introduction                  |  ON THIS PAGE                 |
|  ...                              |  | Introduction               |
|  h2 Usage        <-- active       |  | Usage         (current)    |
|    h3 Options                     |    Options                    |
+-------------------------------------------------------------------+
```

```mermaid
flowchart TD
    Root["TableOfContents"] --> HasValue{"value supplied?"}
    HasValue -- "Yes" --> View["TocView (reuses caller machine)"]
    HasValue -- "No" --> HasItems{"items supplied?"}
    HasItems -- "Yes" --> Owned["OwnedTableOfContents (1 useToc machine)"]
    HasItems -- "No" --> Auto["TocAutoOwned (collectTocItems)"]
    Auto --> Owned
    Owned --> View
    View --> Variant{"variant"}
    Variant -- "default / indicator" --> List["ItemList + persistent TocIndicator"]
    Variant -- "hover" --> Hover["HoverNav (Ark Swap: skeleton <-> links)"]
    Variant -- "rail" --> Rail["RailList (SVG depth connector rail)"]
    Variant -- "tree" --> Tree["TreeNav (Ark TreeView, auto-expanding)"]
    Variant -- "collapsible" --> Collapsible["CollapsibleNav (Ark Collapsible + progress ring)"]
```

### Behavior

- **Default:** When `items` is omitted, `TableOfContents` collects `h2`–`h6` headings from `scrollEl` (or `document`), generates unique anchor ids for headings without one, and tracks visibility via `IntersectionObserver` (`rootMargin = '-20px 0px 0px 0px'`).
- **Interaction:** Clicking a link scrolls to the target heading and updates the URL hash. When multiple headings are visible at once, the last active heading in document order receives `data-current` and `aria-current="location"`.
- **Indicator:** In `indicator` mode, one persistent `TocIndicator` stays mounted and tracks the current item's `offsetTop` via `measureTocIndicatorTop` and `ResizeObserver` so transitions slide smoothly without bouncing.
- **Loading, empty, and error:** Renders nothing until at least one heading is collected or supplied. Missing heading ids simply stay inactive.
- **Accessibility:** Renders a labelled `<nav>` (`aria-labelledby` pointing to `TocTitle`, kept `sr-only` in `hover` and `collapsible`), native `<ul>`/`<li>`/`<a>` links, and `aria-current="location"` on the current item.

## Implementation

### Public API

- **`TableOfContents`**: High-level component (`items?`, `headingSelector?`, `variant?`, `value?`, `scrollEl?`, `title?`, `activeIds?`, `defaultActiveIds?`, `onActiveChange?`, `rootMargin?`, `scrollBehavior?`, `autoScroll?`, `className?` / `class?`).
- **`useToc`**: Re-exported from `@ark-ui/react/toc` and `@ark-ui/svelte/toc` for external machine ownership (`value` prop).
- **Shared core (`@cloudvoyant/helical-ui`)**: `tocStyles`, `collectTocItems`, `getTocCurrentValue`, `measureTocIndicatorTop`, `buildTocTree`, `pruneTocLeaves`, `tocHeadingSelector`, rail geometry helpers, `TocItem`, and `TocNode`.

### State and Data Flow

```mermaid
flowchart LR
    Core["@cloudvoyant/helical-ui\n(toc.ts: tocStyles + pure helpers)"] --> React["@cloudvoyant/helical-react\n(TableOfContents + @ark-ui/react/toc)"]
    Core --> Svelte["@cloudvoyant/helical-svelte\n(TableOfContents + @ark-ui/svelte/toc)"]
    React --> Docs["apps/docs\n(TableOfContents.astro in right PageGutter)"]
```

```mermaid
sequenceDiagram
    participant Doc as Document / scrollEl
    participant Zag as @ark-ui/*/toc (useToc)
    participant View as TocView
    participant Ind as TocIndicator

    Doc->>Zag: IntersectionObserver entries
    Zag->>View: activeItems (visible range)
    View->>View: getTocCurrentValue(items, activeItems)
    View->>Ind: measureTocIndicatorTop(listEl, currentValue)
    Ind->>Ind: CSS transition-[top] to offsetTop
```

### Architecture and Files

```text
libs/
├── helical-ui/src/toc.ts                   # tocStyles, heading collection, tree & rail helpers
├── helical-ui/tests/toc.test.ts            # Unit tests for collection and indicator measurement
├── helical-react/src/toc/
│   ├── index.ts                            # Public barrel (TableOfContents, useToc, types)
│   └── TableOfContents.tsx                 # React wrapper over @ark-ui/react/toc
└── helical-svelte/src/toc/
    ├── index.ts                            # Public barrel (TableOfContents, useToc, types)
    ├── types.ts                            # Shared Svelte prop types
    ├── TableOfContents.svelte              # Dispatcher (external value vs owned vs auto)
    ├── TocAutoOwned.svelte                 # Auto-collects headings before mounting machine
    ├── OwnedTableOfContents.svelte         # Owns one useToc machine
    ├── TocView.svelte                      # Variant renderer over @ark-ui/svelte/toc
    └── TocTreeNode.svelte                  # Recursive TreeView branch/item
```
