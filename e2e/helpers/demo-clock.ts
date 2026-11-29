import type { Page } from "@playwright/test";

export async function pauseDemoClock(page: Page): Promise<void> {
  // Advancing to a fixed future date here would also trigger automatic startup.
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 500);
  await page.clock.runFor(250);
}
