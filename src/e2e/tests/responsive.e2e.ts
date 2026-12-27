// Libraries
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

// Config
import { ACCOUNTS } from '../support/config';

// Phone, tablet and desktop widths (the cards replace the tables up to 1024 px, see DESIGN.md).
const WIDTHS = [
  { name: 'phone', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
] as const;

const SCREENS = [
  { name: 'home', path: '/home', list: false },
  { name: 'apartments', path: '/apartments', list: true },
  { name: 'visits', path: '/visits', list: true },
  { name: 'reservations', path: '/reservations', list: true },
  { name: 'incidents', path: '/incidents', list: true },
  { name: 'logs', path: '/admin/logs', list: true },
] as const;

// With E2E_SCREENSHOTS=1 every screen is also saved as a picture (the evidence of the QA matrix).
const SHOTS_DIR = process.env['E2E_SCREENSHOTS']
  ? // cspell:disable-next-line
    path.resolve(process.env['E2E_EVIDENCE_DIR'] ?? '../../.sdd/06-qa/evidencias/responsive')
  : null;

test.use({ storageState: ACCOUNTS.admin.storage });

for (const screen of SCREENS) {
  for (const size of WIDTHS) {
    test(`${screen.name} at ${size.width}px has no horizontal scroll and uses cards on small screens (RNF01)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(screen.path);
      // cspell:disable-next-line
      await page.waitForLoadState('networkidle');
      await expect(page.locator('.skeleton')).toHaveCount(0);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);

      if (screen.list && size.width <= 1024) {
        await expect(page.locator('table')).toHaveCount(0);
      }

      if (SHOTS_DIR) {
        mkdirSync(SHOTS_DIR, { recursive: true });
        await page.screenshot({
          path: path.join(SHOTS_DIR, `${screen.name}-${size.width}.png`),
          fullPage: true,
        });
      }
    });
  }
}
