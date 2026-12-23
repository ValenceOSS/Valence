import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { createServer } from 'vite';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import { STILL_SIZE } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/STILL_SIZE';
import { STILL_WIDTHS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/STILL_WIDTHS';
import { stillPathOf } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/stillPathOf';

const LANDING = join(import.meta.dirname, '..');

const THEMES = ['light', 'dark'] as const;

const SETTLES_FOR_MS = 1500;

const QUALITY = 82;

/**
 * Draws the pictures of the app the home page shows on phones and tablets, by opening the same
 * running app a computer is shown in a headless browser, one kind and one theme at a time, and
 * saves each at every width it is served at.
 */
const drawStills = async (): Promise<void> => {
  const server = await createServer({
    root: LANDING,
    configFile: join(LANDING, 'vite.config.ts'),
    server: { port: 0, host: '127.0.0.1' },
    logLevel: 'error',
  });

  await server.listen();

  const [address] = server.resolvedUrls?.local ?? [];
  const browser = await chromium.launch();

  try {
    const page = await browser.newPage({
      viewport: STILL_SIZE,
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });

    for (const { id } of HOME_FEATURES) {
      for (const theme of THEMES) {
        await page.goto(new URL(`/stills.html?shown=${id}&theme=${theme}`, address).href);
        await page.locator('[inert] header').first().waitFor();
        await page.waitForLoadState('networkidle');
        await page.evaluate(() => document.fonts.ready.then(() => null));
        await page.waitForTimeout(SETTLES_FOR_MS);

        const drawn = await page.screenshot();

        for (const width of STILL_WIDTHS) {
          const file = join(LANDING, 'public', stillPathOf(id, theme, width));

          await mkdir(dirname(file), { recursive: true });
          await sharp(drawn).resize({ width }).webp({ quality: QUALITY }).toFile(file);
        }

        process.stdout.write(`${id}, ${theme}\n`);
      }
    }
  } finally {
    await browser.close();
    await server.close();
  }
};

await drawStills();
