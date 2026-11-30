import { chromium } from 'playwright-core';

const b = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
});
try {
  const p = await b.newPage();
  await p.goto('http://127.0.0.1:5174/', { waitUntil: 'networkidle' });
  await p.click('button[aria-label="Open navigation menu"]');
  const menuLinks = await p.locator('.mobile-drawer-float a').allInnerTexts();

  await p.goto('http://127.0.0.1:5174/admin', { waitUntil: 'networkidle' });
  await p.fill('#admin-email', 'wrong@pec.com');
  await p.fill('#admin-password', 'bad');
  await p.click('button:has-text("Sign In")');
  const errText = await p.locator('.admin-banner--err').innerText();

  await p.fill('#admin-email', 'pragati@pec.com');
  await p.fill('#admin-password', 'password@pec2027');
  await p.click('button:has-text("Sign In")');
  await p.waitForSelector('text=Manage Departments');
  const adminLoggedIn = await p.locator('text=Manage Departments').isVisible();

  console.log({ menuLinks, errText, adminLoggedIn });
} finally {
  await b.close();
}
