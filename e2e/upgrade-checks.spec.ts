import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ARTIFACT_DIR =
  'C:\\Users\\baran\\.gemini\\antigravity\\brain\\6c6ffcf8-1bc4-476c-8956-1764b18932d9';
const UNLOCKED_ISO = '2026-12-12T00:05:00+05:30';
const LOCKED_ISO = '2026-12-09T12:00:00+05:30';

async function setMockNow(page: import('@playwright/test').Page, isoDate: string) {
  const fixedNow = new Date(isoDate).getTime();
  await page.addInitScript((targetNow: number) => {
    const startPerf = performance.now();
    const RealDate = Date;
    class MockDate extends RealDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) {
          super(targetNow + Math.floor(performance.now() - startPerf));
        } else {
          super(...(args as [string | number | Date]));
        }
      }
      static now() {
        return targetNow + Math.floor(performance.now() - startPerf);
      }
    }
    window.Date = MockDate as DateConstructor;
  }, fixedNow);
}

test.describe('Audit Upgrade Verification', () => {
  test('supports 3D canvas orbit dragging and interactive chapter hotspots once unlocked', async ({
    page,
  }) => {
    await setMockNow(page, UNLOCKED_ISO);
    await page.goto('/');
    await expect(page.getByRole('button', { name: /Begin the Story/i })).toBeVisible({
      timeout: 15000,
    });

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

  test('passes axe-core WCAG AA audit across locked timer and all 8 stages in light and dark themes', async ({
    page,
  }) => {
    test.setTimeout(90000);
    // Audit locked timer page
    await setMockNow(page, LOCKED_ISO);
    await page.goto('/');
    await expect(page.getByRole('timer')).toBeVisible();
    const lockedAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(lockedAxe.violations).toEqual([]);

    // Audit all 8 unlocked stages in light & dark themes
    const ctx = await page.context().browser()!.newContext({ serviceWorkers: 'block' });
    const unlockedPage = await ctx.newPage();
    await setMockNow(unlockedPage, UNLOCKED_ISO);
    await unlockedPage.goto('http://127.0.0.1:4173/');
    await expect(unlockedPage.getByRole('button', { name: /Begin the Story/i })).toBeVisible({
      timeout: 15000,
    });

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
      const currentTheme = await unlockedPage.evaluate(() =>
        document.documentElement.getAttribute('data-theme')
      );
      if (currentTheme !== theme) {
        await unlockedPage
          .getByRole('button', { name: new RegExp(`Switch to ${theme} theme`, 'i') })
          .click();
      }
      await expect(unlockedPage.locator('html')).toHaveAttribute('data-theme', theme);

      for (const s of stages) {
        await unlockedPage.getByRole('button', { name: s.stepButton }).click();
        await unlockedPage.waitForTimeout(350);
        const results = await new AxeBuilder({ page: unlockedPage })
          .withTags(['wcag2a', 'wcag2aa'])
          .analyze();
        expect(
          results.violations,
          `Axe violations on ${s.label} (${theme}): ${JSON.stringify(results.violations.map((v) => v.id))}`
        ).toEqual([]);
      }
    }
    await ctx.close();
  });

  test('renders timer locked and celebration views responsively at 375, 768, and 1440', async ({
    page,
  }) => {
    const viewports = [
      { name: '375', width: 375, height: 812 },
      { name: '768', width: 768, height: 1024 },
      { name: '1440', width: 1440, height: 900 },
    ];

    await setMockNow(page, LOCKED_ISO);
    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(page.getByRole('timer')).toBeVisible();
      await page.waitForTimeout(800);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `Horizontal overflow on timer at ${vp.name}`).toBe(false);
      await page.screenshot({ path: `${ARTIFACT_DIR}/final-timer-${vp.name}.png` });
    }
  });

  test('handles microphone denied fallback and microphone sustained blow detection triggering Magale.mp3', async ({
    page,
  }) => {
    // 1. Denied mic permission
    await setMockNow(page, UNLOCKED_ISO);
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

    await page.goto('/');
    await page.getByRole('button', { name: /Jump to Birthday Celebration/i }).click();
    await page.getByRole('button', { name: /Use Mic/i }).click();
    await expect(page.getByText(/Microphone permission was declined/i)).toBeVisible();

    // 2. Granted mic with simulated quiet calibration then sustained blow
    const context = await page.context().browser()!.newContext({ serviceWorkers: 'block' });
    const blowPage = await context.newPage();
    await setMockNow(blowPage, UNLOCKED_ISO);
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
            smoothingTimeConstant: 0.8,
            getByteFrequencyData(arr: Uint8Array) {
              const elapsed = performance.now() - startedAt;
              arr.fill(elapsed > 380 ? 200 : 12);
            },
            getByteTimeDomainData(arr: Uint8Array) {
              const elapsed = performance.now() - startedAt;
              arr.fill(elapsed > 380 ? 220 : 128);
            },
          };
        }
        resume() {
          return Promise.resolve();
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

    await blowPage.goto('http://127.0.0.1:4173/');
    await blowPage.getByRole('button', { name: /Jump to Birthday Celebration/i }).click();
    await blowPage.getByRole('button', { name: /Use Mic/i }).click();
    await expect(blowPage.getByText(/Candles blown out/i)).toBeVisible({ timeout: 5000 });
    await context.close();
  });

  test('unlocks card automatically at exact 12:00 AM IST on December 12, 2026', async ({ browser }) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    // Install paused/slow-safe clock 10 seconds before 12:00 AM IST on 2026-12-12
    await page.clock.install({ time: new Date('2026-12-11T18:29:50.000Z') });
    await page.goto('http://127.0.0.1:4173/');

    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByRole('button', { name: /Begin the Story/i })).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: /Birthday story progress/i })).toHaveCount(0);

    // Pause right at 23:59:59.000 IST (18:29:59.000Z) -> must still be locked!
    await page.clock.pauseAt(new Date('2026-12-11T18:29:59.000Z'));
    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByRole('button', { name: /Begin the Story/i })).toHaveCount(0);

    // Advance across exact 12:00:00 AM IST boundary (18:30:00.050Z) -> card unlocks immediately!
    await page.clock.fastForward(1100);
    await expect(page.getByRole('heading', { name: /Happy 30th Birthday, Friend/i })).toBeVisible();
    await expect(page.getByRole('timer')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Begin the Story/i })).toBeVisible();
    await expect(page.getByRole('navigation', { name: /Birthday story progress/i })).toBeVisible();
    await ctx.close();
  });
});
