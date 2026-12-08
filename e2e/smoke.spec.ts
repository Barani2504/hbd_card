import { expect, test } from '@playwright/test';

async function exploreAllChapters(page: import('@playwright/test').Page) {
  // Loader gate
  const tapBtn = page.getByRole('button', { name: /Tap to Begin/i });
  await expect(tapBtn).toBeVisible({ timeout: 15000 });
  await tapBtn.click();

  // Hero -> Story
  await expect(page.getByRole('button', { name: /Begin the Story/i })).toBeVisible();
  await page.getByRole('button', { name: /Begin the Story/i }).click();

  // Chapter 1: Dark Room -> switch on lights -> Next
  await expect(page.getByText(/The Dark Room/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Switch On the Light/i }).click();
  await page.getByRole('button', { name: /Continue to Room/i }).click();

  // Chapter 2: Empty Room -> open door -> Next
  await expect(page.getByText(/The Empty Room/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Open the Door/i }).click();
  await page.getByRole('button', { name: /Step into Hallway/i }).click();

  // Chapter 3: Hallway -> return inside
  await expect(page.getByText(/The Spooky Hallway/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Go Back Inside/i }).click();

  // Chapter 4: Gift -> unwrap -> reveal celebration
  await expect(page.getByText(/The Surprise Gift/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Unwrap the Gift/i }).click();
  await page.getByRole('button', { name: /Reveal Celebration/i }).click();
}

test.describe('Happy Birthday Card smoke test', () => {
  test('explores all chapters with no date set (Explore Mode)', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/');
    await expect(page.locator('[role="timer"]')).toHaveCount(0);

    await exploreAllChapters(page);

    await expect(page.getByRole('heading', { name: /Happy Birthday, Friend/i })).toBeVisible();
    await page.getByRole('button', { name: /Blow Out Candles/i }).click();
    await expect(page.getByText(/Candles blown out/i)).toBeVisible();

    await page.getByRole('button', { name: /Read Birthday Letter/i }).click();
    await expect(page.getByText(/Birthday Note/i)).toBeVisible();

    await page.getByRole('button', { name: /Continue to Finale/i }).click();
    await expect(page.getByRole('button', { name: /Make a Wish/i })).toBeVisible();
  });

  test('supports muted start, unmuting later, and copies canonical share URL without temporary params', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/?date=2099-12-12&name=Jordan&preview=1#party');

    const mutedBtn = page.getByRole('button', { name: /Continue Muted/i });
    await expect(mutedBtn).toBeVisible({ timeout: 15000 });
    await mutedBtn.click();

    // Should be muted initially, then toggleable to unmuted
    const muteToggle = page.getByRole('button', { name: /Unmute audio/i });
    await expect(muteToggle).toBeVisible();
    await muteToggle.click();
    await expect(page.getByRole('button', { name: /Mute audio/i })).toBeVisible();

    // Jump to Finale via Stepper and Share canonical URL
    await page.getByRole('button', { name: /Jump to Make a Wish Finale/i }).click();
    await page.evaluate(() => {
      // Ensure clipboard fallback is exercised even if navigator.share is defined in some environments
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    await page.getByRole('button', { name: /^Share$/i }).click();
    await expect(page.getByText(/Link copied to clipboard/i)).toBeVisible();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).not.toContain('preview=');
    expect(copied).not.toContain('date=');
    expect(copied).not.toContain('name=');
    expect(copied).not.toContain('#party');
  });

  test('shows countdown and Early peek when future date is set', async ({ page }) => {
    await page.goto('/?date=2099-12-12');
    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByText(/more sleeps to go/i)).toBeVisible();

    await exploreAllChapters(page);

    await expect(page.getByText(/Early peek/i)).toBeVisible();
    await expect(page.getByRole('heading', { name: /Happy 103rd Birthday, Friend/i })).toBeVisible();
  });

  test('shows Happy Nth Birthday celebration when past date is set', async ({ page }) => {
    await page.goto('/?date=2025-12-12');
    await expect(page.getByRole('heading', { name: /Happy 29th Birthday, Friend/i })).toBeVisible();

    await exploreAllChapters(page);

    await expect(page.getByText(/Early peek/i)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: /Happy 29th Birthday, Friend/i })).toBeVisible();
  });
});
