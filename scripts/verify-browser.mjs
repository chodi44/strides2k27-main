import { chromium } from 'playwright-core';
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
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
    });

    console.log('1. Loading desktop homepage...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2200); // allow GLB load + entrance camera pull-back
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '01-desktop-hero.png') });

    // Check nav capsule and hero text
    const navText = await page.locator('.nav-capsule').innerText();
    console.log('Navbar text:', navText.replace(/\s+/g, ' ').trim());

    // 2. Scroll through runner stride frames & stop at Gate Opening (p ~ 0.84)
    const expBox = await page.locator('#experience').boundingBox();
    if (expBox) {
      const distance = expBox.height - 800;
      for (const [idx, frac] of [0.25, 0.31, 0.37, 0.43].entries()) {
        await page.evaluate((y) => window.scrollTo(0, y), distance * frac);
        await page.waitForTimeout(350);
        await page.screenshot({ path: path.join(ARTIFACT_DIR, `runner-frame-${idx + 1}.png`) });
      }

      await page.evaluate((y) => window.scrollTo(0, y), distance * 0.84);
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(ARTIFACT_DIR, '07-desktop-gate-opening.png') });

      // Reverse scroll back to top
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
    }

    // 3. Jump to Departments & test Search ("Civil")
    await page.locator('.nav-cta-departments').click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '03-desktop-departments.png') });

    const searchInput = page.locator('#dept-search-input');
    await searchInput.fill('Civil');
    await page.waitForTimeout(400);
    const civilCount = await page.locator('.dept-card').count();
    const civilTitle = await page.locator('.dept-card__title').first().innerText();
    console.log(`Search "Civil" -> ${civilCount} card(s): ${civilTitle}`);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '04-desktop-search-civil.png') });

    // Test 0 results & clear
    await searchInput.fill('zzzzz');
    await page.waitForTimeout(300);
    const emptyText = await page.locator('.dept-empty__title').innerText();
    console.log('Search "zzzzz" ->', emptyText);

    await page.locator('button:has-text("Clear search")').click();
    await page.waitForTimeout(400);
    const restoredCount = await page.locator('.dept-card').count();
    console.log('After clear search -> cards:', restoredCount);

    // 4. Countdown check
    await page.locator('#dates').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const datesText = await page.locator('#dates').innerText();
    console.log('Dates section loaded:', datesText.includes('2027') && !datesText.includes('-'));

    // 5. Mobile viewport check (390x844)
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    mobilePage.on('pageerror', (err) => pageErrors.push(`mobile: ${err.message}`));

    await mobilePage.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await mobilePage.waitForTimeout(2200);
    const overflowX = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    console.log('Mobile horizontal overflow:', overflowX);
    await mobilePage.screenshot({ path: path.join(ARTIFACT_DIR, '05-mobile-hero.png') });

    await mobilePage.locator('#departments').scrollIntoViewIfNeeded();
    await mobilePage.waitForTimeout(500);
    await mobilePage.screenshot({ path: path.join(ARTIFACT_DIR, '06-mobile-departments.png') });

    // 6. Admin portal check
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await page.fill('#admin-email', 'organiser@pragati.edu');
    await page.fill('#admin-password', 'demo1234');
    await page.click('button:has-text("Sign In")');
    await page.waitForTimeout(400);
    const adminVisible = await page.locator('text=Manage Departments').isVisible();
    console.log('Admin portal sign-in & Manage Departments visible:', adminVisible);

    // 7. Standalone /runner-preview check
    await page.goto(`${BASE_URL}/runner-preview`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '08-runner-preview.png') });
    console.log('Standalone /runner-preview verified.');

    console.log('Console errors:', consoleErrors.length, consoleErrors);
    console.log('Page errors:', pageErrors.length, pageErrors);
    console.log('Failed requests:', failedRequests.length, failedRequests);

    if (pageErrors.length > 0 || failedRequests.length > 0) {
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
