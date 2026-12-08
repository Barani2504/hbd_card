import { expect, test } from '@playwright/test';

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

async function exploreAllChapters(page: import('@playwright/test').Page) {
  // Unlocked Hero -> Story (no LoaderGate splash screen!)
  await expect(page.getByRole('button', { name: /Begin the Story/i })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole('button', { name: /Begin the Story/i }).click();

  // Chapter 1: Dark Room -> switch on lights -> Next
  await expect(page.getByText(/The Dark Room/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Switch On the Light/i }).click();
  await page.getByRole('button', { name: /Continue to Room/i }).click();

  // Chapter 2: Empty Room -> open door -> Next
  await expect(page.getByText(/The Empty Room/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Open the Door/i }).click();
  await page.getByRole('button', { name: /Step into Hallway/i }).click();

  // Chapter 3: Hallway (outside with ghost) -> return inside
  await expect(page.getByText(/The Spooky Hallway/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Go Back Inside/i }).click();

  // Chapter 4: Gift (inside with locked door) -> unwrap -> reveal celebration
  await expect(page.getByText(/The Surprise Gift/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Unwrap the Gift/i }).click();
  await page.getByRole('button', { name: /Reveal Celebration/i }).click();
}

test.describe('Happy Birthday Card', () => {
  test('starts directly on Timer page with no loader screen and locks card before Dec 12 2026 12 AM IST', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-12-09T12:00:00+05:30') });
    await page.goto('/?preview=1#party');

    // LoaderGate must not appear
    await expect(page.getByRole('button', { name: /Tap to Begin/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Continue Muted/i })).toHaveCount(0);

    // Timer page visible and Story/Stepper locked (test mode query/hash ignored)
    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByText(/more sleeps to go/i)).toBeVisible();
    await expect(page.getByText(/Card unlocks automatically when timer reaches/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Begin the Story/i })).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: /Birthday story progress/i })).toHaveCount(0);
  });

  test('unlocks full story when timer completes, plays Magale.mp3 on blowout, and signs Your Dear Friend, Bob', async ({
    page,
    context,
  }) => {
    test.setTimeout(60000);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    // Spy on Audio playback to verify Magale.mp3 starts when candles are blown out
    await page.addInitScript(() => {
      const playedSrcs: string[] = [];
      (window as unknown as { __playedAudio?: string[] }).__playedAudio = playedSrcs;
      const OrigAudio = window.Audio;
      window.Audio = class extends OrigAudio {
        constructor(src?: string) {
          super(src);
          if (src) {
            const origPlay = this.play.bind(this);
            this.play = () => {
              playedSrcs.push(src);
              return origPlay().catch(() => undefined);
            };
          }
        }
      } as typeof Audio;
    });

    await setMockNow(page, '2026-12-12T00:01:00+05:30');
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /Happy 30th Birthday, Friend/i })).toBeVisible();
    await exploreAllChapters(page);

    await expect(page.getByRole('heading', { name: /Happy 30th Birthday, Friend/i })).toBeVisible();
    await page.getByRole('button', { name: /Blow Out Candles/i }).click();
    await expect(page.getByText(/Candles blown out/i)).toBeVisible();

    // Wait briefly for the 240ms post-blow confetti/song delay
    await page.waitForTimeout(450);
    const played = await page.evaluate(
      () => (window as unknown as { __playedAudio?: string[] }).__playedAudio ?? []
    );
    expect(played.some((s) => s.includes('/audio/Magale.mp3'))).toBe(true);

    // Toggle Mute / Unmute cleanly in header
    const muteBtn = page.getByRole('button', { name: /Mute audio/i });
    await muteBtn.click();
    await expect(page.getByRole('button', { name: /Unmute audio/i })).toBeVisible();
    await page.getByRole('button', { name: /Unmute audio/i }).click();

    await page.getByRole('button', { name: /Read Birthday Letter/i }).click();
    await expect(page.getByText(/Birthday Note/i)).toBeVisible();
    await expect(page.getByText(/Your Dear Friend, Bob/i)).toBeVisible();

    await page.getByRole('button', { name: /Continue to Finale/i }).click();
    await expect(page.getByRole('button', { name: /^Make a Wish$/i })).toBeVisible();
    await expect(page.getByText(/Your Dear Friend, Bob/i)).toBeVisible();

    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    await page.getByRole('button', { name: /^Share$/i }).click();
    await expect(page.getByText(/Link copied to clipboard/i)).toBeVisible();
  });
});
