import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';

const ARTIFACT_DIR = 'C:\\Users\\chodi\\.gemini\\antigravity\\brain\\79d0db15-0649-4f4f-b373-7defc95645fc';
const BASE_URL = 'http://127.0.0.1:5174';

async function run() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist'],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  try {
    // 1. Standalone Runner Preview Recording
    const runnerCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: ARTIFACT_DIR, size: { width: 1280, height: 800 } },
    });
    const runnerPage = await runnerCtx.newPage();
    runnerPage.on('pageerror', (e) => pageErrors.push(`runner: ${e.message}`));

    await runnerPage.goto(`${BASE_URL}/runner-preview`, { waitUntil: 'networkidle' });
    await runnerPage.waitForTimeout(800);
    await runnerPage.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-runner-1.png') });
    await runnerPage.waitForTimeout(350);
    await runnerPage.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-runner-2.png') });
    await runnerPage.waitForTimeout(350);
    await runnerPage.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-runner-3.png') });
    await runnerPage.waitForTimeout(600);

    const runnerVideoPath = await runnerPage.video()?.path();
    await runnerCtx.close();
    if (runnerVideoPath && fs.existsSync(runnerVideoPath)) {
      fs.renameSync(runnerVideoPath, path.join(ARTIFACT_DIR, 'runner-preview-recording.webm'));
    }

    // 2. Desktop Journey + Gate + Reverse Scroll + Department Search/View Switch
    const deskCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: ARTIFACT_DIR, size: { width: 1280, height: 800 } },
    });
    const page = await deskCtx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => pageErrors.push(`desktop: ${e.message}`));
    page.on('response', (r) => {
      if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`);
    });

    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-desktop-hero.png') });

    const expBox = await page.locator('#experience').boundingBox();
    const distance = expBox ? expBox.height - 800 : 2800;

    // Gate closed -> opening -> pass-through -> reverse
    await page.evaluate((y) => window.scrollTo(0, y), distance * 0.74);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-gate-closed.png') });

    await page.evaluate((y) => window.scrollTo(0, y), distance * 0.85);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-gate-open.png') });

    await page.evaluate((y) => window.scrollTo(0, y), distance * 0.96);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-gate-pass.png') });

    // Reverse scroll back to gate closed
    await page.evaluate((y) => window.scrollTo(0, y), distance * 0.74);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-gate-reverse.png') });

    // Department search, clear, and view switching
    await page.locator('#departments').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const yBeforeSearch = await page.evaluate(() => window.scrollY);

    const searchInput = page.locator('#dept-search-input');
    await searchInput.fill('Civil');
    await page.waitForTimeout(350);
    const yAfterCivil = await page.evaluate(() => window.scrollY);
    const civilCount = await page.locator('.dept-card').count();

    await searchInput.fill('zzzzz');
    await page.waitForTimeout(300);
    const zeroCount = await page.locator('.dept-card').count();

    await page.locator('button:has-text("Clear search")').click();
    await page.waitForTimeout(350);
    const yAfterClear = await page.evaluate(() => window.scrollY);
    const restoredCount = await page.locator('.dept-card').count();

    // Switch Panorama -> Grid -> Panorama
    await page.locator('button:has-text("Grid")').click();
    await page.waitForTimeout(300);
    const gridCards = await page.locator('.dept-grid .dept-card').count();
    await page.locator('button:has-text("Panorama")').click();
    await page.waitForTimeout(300);

    console.log({
      civilCount,
      zeroCount,
      restoredCount,
      gridCards,
      yBeforeSearch: Math.round(yBeforeSearch),
      yAfterCivil: Math.round(yAfterCivil),
      yAfterClear: Math.round(yAfterClear),
    });

    const deskVideoPath = await page.video()?.path();
    await deskCtx.close();
    if (deskVideoPath && fs.existsSync(deskVideoPath)) {
      fs.renameSync(deskVideoPath, path.join(ARTIFACT_DIR, 'desktop-journey-recording.webm'));
    }

    // 3. Mobile (390x844) Hero, Runner & Gate Visualization
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobPage = await mobCtx.newPage();
    mobPage.on('pageerror', (e) => pageErrors.push(`mobile: ${e.message}`));

    await mobPage.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await mobPage.waitForTimeout(1600);
    const mobileOverflow = await mobPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    await mobPage.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-mobile-hero.png') });

    const mobExp = await mobPage.locator('#experience').boundingBox();
    const mobDist = mobExp ? mobExp.height - 844 : 2800;

    await mobPage.evaluate((y) => window.scrollTo(0, y), mobDist * 0.35);
    await mobPage.waitForTimeout(500);
    await mobPage.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-mobile-runner.png') });

    await mobPage.evaluate((y) => window.scrollTo(0, y), mobDist * 0.85);
    await mobPage.waitForTimeout(500);
    await mobPage.screenshot({ path: path.join(ARTIFACT_DIR, 'verify-mobile-gate.png') });

    await mobCtx.close();

    console.log({
      mobileOverflow,
      consoleErrors,
      pageErrors,
      failedRequests,
    });

    if (consoleErrors.length > 0 || pageErrors.length > 0 || failedRequests.length > 0 || mobileOverflow) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
