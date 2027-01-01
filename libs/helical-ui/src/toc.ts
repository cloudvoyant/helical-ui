// No direct upstream npm source: Ark has not shipped @ark-ui/*/toc to the
// registry, so each framework package vendors Ark's unpublished Toc primitives
// behind a private compatibility barrel. See the .codevoyant/spec/toc research.
// This file holds only shared class strings / cva / types; no
// framework or @zag-js imports.
import { cva } from 'class-variance-authority';

export interface TocItem {
  /** The id of the heading element in the document (matched by `href="#value"`). */
  value: string;
  /** Heading level (2 = h2, 3 = h3, …); drives indentation. */
  depth: number;
  /** The visible label rendered in the TOC link. */
  label: string;
}

export const tocHeadingSelector = 'h2, h3, h4, h5, h6';

function headingId(label: string, index: number): string {
  return (
    label
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || `heading-${index + 1}`
  );
}

/** Collect heading metadata and make headings without ids anchor-linkable. */
export function collectTocItems(root: ParentNode, selector = tocHeadingSelector): TocItem[] {
  const headings = Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
    (heading) => /^H[2-6]$/.test(heading.tagName) && !heading.closest('[data-scope="toc"]'),
  );
  const usedValues = new Set(headings.map((heading) => heading.id).filter(Boolean));

  return headings.map((heading, index) => {
    const label = heading.textContent?.trim().replace(/\s+/g, ' ') || heading.id;
    if (!heading.id) {
      const base = headingId(label, index);
      let value = base;
      let suffix = 2;
      while (usedValues.has(value) || heading.ownerDocument?.getElementById(value)) {
        value = `${base}-${suffix}`;
        suffix += 1;
      }
      heading.id = value;
      usedValues.add(value);
    }

    return {
      value: heading.id,
      depth: Number(heading.tagName.slice(1)),
      label: label || heading.id,
    };
  });
}

export const tocNavBase = 'relative w-full min-w-0 text-sm';

export const tocTitleBase =
  'mb-2 px-2 text-[0.6875rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase';

export const tocListBase = 'relative m-0 flex min-w-0 list-none flex-col p-0';

export const tocListVariants = cva(tocListBase, {
  variants: {
    variant: {
      default: 'gap-0.5',
      indicator: 'gap-0.5',
      hover: 'gap-0.5',
      rail: 'gap-0',
      tree: 'gap-0.5',
      collapsible: 'gap-0.5',
    },
  },
  defaultVariants: { variant: 'default' },
});

export const tocItemBase = 'min-w-0';

// Depth indent uses the machine's `--depth` CSS var (set on each item by
// getItemProps; a unitless heading level, e.g. 2, 3). h2 (depth 2) sits flush;
// each deeper level steps in by one spacing unit.
export const tocLinkBase =
  'flex items-center gap-1.5 truncate rounded-md py-[0.3rem] pe-2 text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[current]:font-medium data-[current]:text-primary motion-reduce:transition-none';

export const tocLinkVariants = cva(tocLinkBase, {
  variants: {
    variant: {
      default: 'ps-[calc(--spacing(3.5)+(var(--depth,2)-2)*--spacing(4))]',
      indicator: 'ps-[calc(--spacing(3.5)+(var(--depth,2)-2)*--spacing(4))]',
      hover: 'px-1 py-[0.2rem] text-[0.8125rem] data-[current]:bg-primary/10',
      rail: 'group/link relative rounded-none py-[0.35rem] text-[0.8125rem] leading-[1.4]',
      tree: 'rounded-none ps-1.5',
      collapsible: 'ps-2',
    },
  },
  defaultVariants: { variant: 'default' },
});

// Sliding marker for the `indicator` variant. Reads --top/--height from the nav
// root (getRootProps sets them from the active item's rect); getIndicatorProps
// adds position:absolute and `hidden` when there is no active item.
export const tocIndicatorBase =
  'pointer-events-none absolute start-0 [top:var(--top)] h-[1.85rem] w-0.5 rounded-full bg-primary transition-[top] duration-200 ease-out motion-reduce:transition-none';

// Collapsed skeleton bar for the `hover` variant (shown before expansion).
export const tocSkeletonBase =
  'block h-0.5 w-[calc(var(--depth)*12px)] rounded-full bg-muted-foreground opacity-30 data-[current]:bg-primary data-[current]:opacity-100';

/** Selects the final active item in document order for the single current link. */
export function getTocCurrentValue(
  items: readonly Pick<TocItem, 'value'>[],
  activeItems: readonly Pick<TocItem, 'value'>[],
): string | undefined {
  if (activeItems.length === 0) return undefined;
  const order = new Map(items.map((item, index) => [item.value, index]));
  return activeItems.reduce((last, item) =>
    (order.get(item.value) ?? -1) > (order.get(last.value) ?? -1) ? item : last,
  ).value;
}

/** Measures the current TOC item's vertical offset relative to the list element. */
export function measureTocIndicatorTop(listEl: HTMLElement | null, value: string | undefined): number | null {
  if (!listEl || !value) return null;
  const items = Array.from(listEl.querySelectorAll<HTMLElement>('[data-part="item"]'));
  for (const item of items) {
    if (item.getAttribute('data-value') === value) {
      return item.offsetTop;
    }
  }
  return null;
}

export interface TocNode extends TocItem {
  children?: TocNode[];
}

/** Builds the nested heading tree used by the tree presentation. */
export function buildTocTree(items: readonly TocItem[]): TocNode[] {
  const roots: TocNode[] = [];
  const stack: TocNode[] = [];
  for (const item of items) {
    const node: TocNode = { ...item, children: [] };
    while (stack.length > 0 && stack[stack.length - 1]!.depth >= item.depth) stack.pop();
    (stack[stack.length - 1]?.children ?? roots).push(node);
    stack.push(node);
  }
  return roots;
}

/** Removes empty children arrays because TreeView uses their presence as branch state. */
export function pruneTocLeaves(nodes: readonly TocNode[]): TocNode[] {
  return nodes.map(({ children, ...node }) => {
    const next = children ? pruneTocLeaves(children) : [];
    return next.length > 0 ? { ...node, children: next } : node;
  });
}

export const tocRailLevel = (depth: number) => Math.min(Math.max(depth - 2, 0), 2);
export const tocRailLineOffset = (depth: number) => 8 + tocRailLevel(depth) * 8;
export const tocRailTextOffset = (depth: number) => 8 + (tocRailLevel(depth) + 1) * 12;
export const tocRailBridge = 6;
