# PreviewFrame

## Overview

`PreviewFrame` is the docs-site iframe shell (`apps/docs/src/components/PreviewFrame.astro`) for component examples that require an isolated viewport, such as `Sidebar`, `Page`, and `TableOfContents`. It isolates viewport units and sticky positioning, lazily loads previews near the viewport, and mirrors docs-shell framework, theme, and color-mode changes via `postMessage`.

## Design

### Layout

```text
+---------------------- PreviewFrame ----------------------+
|  (o)(o)(o)    [ https://.../preview/<comp>/<ex>/ ] [D][M]|
|----------------------------------------------------------|
|  +-------------- preview viewport --------------------+  |
|  |  +------- preview window -------+                  |  |
|  |  | iframe: /preview/<component> |                  |  |
|  |  |        /<example>/           |                  |  |
|  |  +------------------------------+                  |  |
|  +-----------------------------------------------------+  |
+----------------------------------------------------------+
```

```mermaid
flowchart LR
    Shell["Docs Shell\n(framework, theme, dark)"] -- "postMessage (same-origin)" --> Iframe["Preview iframe\n/preview/<component>/<example>/"]
    Toolbar["Desktop / Mobile toggle"] --> Window["preview-window\n(16:9 desktop or 375px 9:16 mobile)"]
    Observer["IntersectionObserver\n(rootMargin: 600px)"] --> Src["Assign iframe src\n(loading='lazy')"]
```

### Behavior

- **Default:** Starts in desktop mode (`100%` width, `16 / 9` aspect ratio) with `iframe[src]` unset until the frame enters a `600px` viewport margin.
- **Interaction:** The toolbar toggles between desktop (`100%`, `16 / 9`) and mobile (`375px`, `9 / 16`) modes, scaling `desktopWidth` frames proportionally when the card is narrower than `desktopWidth`. The URL pill opens the standalone preview route in a new tab.
- **Loading, empty, and error:** Keeps the iframe hidden (`opacity-0`) until its `load` event fires and shell state is posted. Falls back to immediate `src` assignment when `IntersectionObserver` is unavailable.
- **Accessibility:** Width toggles form a `role="group"` (`aria-label="Preview width"`) with `aria-pressed` state; the iframe carries a descriptive `title`.

## Implementation

### Public API

- **`PreviewFrame.astro` props:** `component: string`, `example: string`, `title?: string` (default `'helical-ui preview'`), `desktopWidth?: number`.
- **Shared E2E helper:** `previewFrameFor(card, route)` from `@cloudvoyant/tsutils/testing`.

### State and Data Flow

```mermaid
sequenceDiagram
    participant Page as Docs Page
    participant Frame as PreviewFrame Script
    participant Iframe as Preview Route (Shell variant="preview")

    Page->>Frame: Frame enters 600px IntersectionObserver margin
    Frame->>Iframe: Set iframe src = /preview/<component>/<example>/
    Iframe-->>Frame: load event
    Frame->>Iframe: postMessage({ framework, theme, dark })
    Frame->>Iframe: Remove opacity-0
    Page->>Frame: vortex:framework event or <html> class mutation
    Frame->>Iframe: postMessage({ framework, theme, dark })
```

- Uses `define:vars={{ uid, base }}` in its inline script because Astro emits inline scripts as non-module scripts without ES imports.
- Scopes DOM queries to the generated `uid` (`data-preview-frame`) so multiple frames on one page stay independent.
- Listens to both `vortex:framework` events and `document.documentElement` `class` mutations to keep every loaded preview in sync with the docs shell.
