import { expect, type FrameLocator, type Locator } from '@playwright/test';
import { escapeRegExp } from '../regexpx';

/** Scrolls a PreviewFrame card into view, verifies its iframe src, and returns its FrameLocator. */
export async function previewFrameFor(card: Locator, route: string): Promise<FrameLocator> {
  await card.scrollIntoViewIfNeeded();
  const iframe = card.locator('iframe[data-preview]');
  await expect(iframe).toHaveAttribute('src', new RegExp(`/preview/${escapeRegExp(route)}/`));
  return card.frameLocator('iframe[data-preview]');
}
