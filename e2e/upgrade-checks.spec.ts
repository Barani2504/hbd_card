import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ARTIFACT_DIR =
  'C:\\Users\\baran\\.gemini\\antigravity\\brain\\6c6ffcf8-1bc4-476c-8956-1764b18932d9';

async function passLoader(page: import('@playwright/test').Page) {
  const tapBtn = page.getByRole('button', { name: /Tap to Begin/i });
  await expect(tapBtn).toBeVisible({ timeout: 15000 });
  await tapBtn.click();
}

test.describe('Audit Upgrade Verification', () => {
  test('supports 3D canvas orbit dragging and interactive chapter hotspots', async ({ page }) => {
    await page.goto('/');
    await passLoader(page);

    // Drag empty viewport space (pointer-events-none main passes pointer down to canvas)
    const canvasBox = await page.locator('canvas').boundingBox();
    expect(canvasBox).not.toBeNull();
    const startX = (canvasBox?.x ?? 0) + (canvasBox?.width ?? 800) * 0.5;
    const startY = (canvasBox?.y ?? 0) + (canvasBox?.height ?? 600) * 0.35;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + 140, startY - 30, { steps: 8 });
    await page.mouse.up();

    // Advance into Chapter 1 and trigger via 3D hotspot affordance button
    // Note: { force: true } bypasses Playwright's frame-stability check because ParallaxAndSwayGroup smoothly animates Drei <Html> transforms each frame
    await page.getByRole('button', { name: /Begin the Story/i }).click();
    await page.getByRole('button', { name: /Tap the bulb/i }).click({ force: true });
    await expect(page.getByRole('button', { name: /Continue to Room/i })).toBeVisible();

    await page.getByRole('button', { name: /Continue to Room/i }).click();
    await page.getByRole('button', { name: /Open door/i }).click({ force: true });
    await expect(page.getByRole('button', { name: /Step into Hallway/i })).toBeVisible();

    await page.getByRole('button', { name: /Step into Hallway/i }).click();
    await page.getByRole('button', { name: /Return inside/i }).click({ force: true });
    await expect(page.getByText(/The Surprise Gift/i).first()).toBeVisible();

    await page.getByRole('button', { name: /Unwrap gift/i }).click({ force: true });
    await expect(page.getByRole('button', { name: /Reveal Celebration/i })).toBeVisible();
  });

  test('passes axe-core WCAG AA audit across every stage in light and dark themes', async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.goto('/');
    await passLoader(page);

    const stages: Array<{ label: string; stepButton: RegExp }> = [
      { label: 'hero', stepButton: /Jump to Welcome Hero Stage/i },
      { label: 'dark-room', stepButton: /Jump to Chapter 1/i },
      { label: 'empty-room', stepButton: /Jump to Chapter 2/i },
      { label: 'hallway', stepButton: /Jump to Chapter 3/i },
      { label: 'gift', stepButton: /Jump to Chapter 4/i },
      { label: 'celebration', stepButton: /Jump to Birthday Celebration/i },
      { label: 'letter', stepButton: /Jump to Birthday Letter/i },
      { label: 'finale', stepButton: /Jump to Make a Wish Finale/i },
    ];

    for (const theme of ['light', 'dark'] as const) {
      const currentTheme = await page.evaluate(() =>
        document.documentElement.getAttribute('data-theme')
      );
      if (currentTheme !== theme) {
        await page.getByRole('button', { name: new RegExp(`Switch to ${theme} theme`, 'i') }).click();
      }
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

      for (const s of stages) {
        await page.getByRole('button', { name: s.stepButton }).click();
        await page.waitForTimeout(350);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();
        expect(
          results.violations,
          `Axe violations on ${s.label} (${theme}): ${JSON.stringify(results.violations.map((v) => v.id))}`
        ).toEqual([]);
      }
    }
  });

  test('renders responsively without overflow at 375, 768, and 1440 and captures after screenshots', async ({
    page,
  }) => {
    const viewports = [
      { name: '375', width: 375, height: 812 },
      { name: '768', width: 768, height: 1024 },
      { name: '1440', width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/?date=2099-12-12');
      await passLoader(page);
      await page.waitForTimeout(500);

      const heroOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(heroOverflow, `Horizontal overflow on hero at ${vp.name}`).toBe(false);
      await page.screenshot({ path: `${ARTIFACT_DIR}/after-hero-future-${vp.name}.png` });

      if (vp.name === '1440') {
        await page.getByRole('button', { name: /Jump to Birthday Celebration/i }).click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${ARTIFACT_DIR}/after-celebration-1440.png` });

        await page.getByRole('button', { name: /Jump to Birthday Letter/i }).click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${ARTIFACT_DIR}/after-letter-1440.png` });

        await page.getByRole('button', { name: /Jump to Make a Wish Finale/i }).click();
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${ARTIFACT_DIR}/after-finale-1440.png` });
      }
    }
  });

  test('handles microphone denied fallback and microphone sustained blow detection', async ({
    page,
  }) => {
    // 1. Denied mic permission
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: async () => {
            throw new DOMException('Permission denied', 'NotAllowedError');
          },
        },
        configurable: true,
      });
    });

    await page.goto('/#party');
    await passLoader(page);
    await page.getByRole('button', { name: /Use Mic/i }).click();
    await expect(page.getByText(/Microphone permission was declined/i)).toBeVisible();

    // 2. Granted mic with simulated quiet calibration (0..450ms) then sustained blow (>450ms)
    const context = await page.context().browser()!.newContext();
    const blowPage = await context.newPage();
    await blowPage.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: async () => ({
            getTracks: () => [{ stop: () => undefined }],
          }),
        },
        configurable: true,
      });

      class MockAudioContext {
        state = 'running';
        currentTime = 0;
        destination = {};
        createGain() {
          return { gain: { value: 1, setTargetAtTime: () => undefined }, connect: () => undefined };
        }
        createMediaStreamSource() {
          return { connect: () => undefined };
        }
        createAnalyser() {
          const startedAt = performance.now();
          return {
            fftSize: 256,
            frequencyBinCount: 128,
            getByteFrequencyData(arr: Uint8Array) {
              const elapsed = performance.now() - startedAt;
              arr.fill(elapsed > 430 ? 200 : 12);
            },
            getByteTimeDomainData(arr: Uint8Array) {
              const elapsed = performance.now() - startedAt;
              arr.fill(elapsed > 430 ? 220 : 128);
            },
          };
        }
        close() {
          this.state = 'closed';
          return Promise.resolve();
        }
      }
      Object.defineProperty(window, 'AudioContext', {
        value: MockAudioContext,
        configurable: true,
      });
    });

    await blowPage.goto('http://127.0.0.1:4173/#party');
    await passLoader(blowPage);
    await blowPage.getByRole('button', { name: /Use Mic/i }).click();
    await expect(blowPage.getByText(/Candles blown out/i)).toBeVisible({ timeout: 5000 });
    await context.close();
  });

  test('handles midnight rollover cleanly on Hero (auto) and Chapters (non-blocking toast)', async ({
    browser,
  }) => {
    const mockConfigRoute = (route: import('@playwright/test').Route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ birthdayDate: '2026-12-12', timezone: 'UTC' }),
      });

    const ctx1 = await browser.newContext({ serviceWorkers: 'block' });
    const page1 = await ctx1.newPage();
    await page1.route('**/card.config.json', mockConfigRoute);
    await page1.clock.install({ time: new Date('2026-12-11T23:59:54.000Z') });
    await page1.goto('http://127.0.0.1:4173/');
    await passLoader(page1);

    // Wait on Hero past midnight -> auto-advances to Celebration
    await page1.clock.fastForward(8000);
    await expect(page1.getByRole('heading', { name: /Happy 30th Birthday, Friend/i })).toBeVisible();
    await ctx1.close();

    // Separate clean context on Dark Room chapter -> non-blocking toast instead of hijacking stage
    const ctx2 = await browser.newContext({ serviceWorkers: 'block' });
    const page2 = await ctx2.newPage();
    await page2.route('**/card.config.json', mockConfigRoute);
    await page2.clock.install({ time: new Date('2026-12-11T23:59:54.000Z') });
    await page2.goto('http://127.0.0.1:4173/');
    await passLoader(page2);
    await page2.getByRole('button', { name: /Begin the Story/i }).click();
    await expect(page2.getByText(/The Dark Room/i).first()).toBeVisible();

    await page2.clock.fastForward(8000);
    await expect(page2.getByText(/It's time! Celebrate now/i)).toBeVisible();
    // User remains on Dark Room until clicking Celebrate
    await expect(page2.getByText(/The Dark Room/i).first()).toBeVisible();
    await page2.getByRole('button', { name: /^Celebrate$/i }).click();
    await page2.clock.fastForward(450);
    await expect(page2.getByRole('heading', { name: /Happy 30th Birthday, Friend/i })).toBeVisible({
      timeout: 10000,
    });
    await ctx2.close();
  });
});
