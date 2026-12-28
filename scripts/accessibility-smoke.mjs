import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const host = '127.0.0.1';
const port = Number(process.env.MBTECH_A11Y_PORT || 4175);
const baseUrl = `http://${host}:${port}`;
const checks = [];
let server;
let browser;

function check(condition, message) {
  assert.ok(condition, message);
  checks.push(message);
  console.log(`PASS ${message}`);
}

async function startPreview() {
  server = spawn(process.execPath, [
    'node_modules/vite/bin/vite.js', 'preview', '--host', host, '--port', String(port), '--strictPort',
  ], { stdio: 'inherit' });
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Vite preview exited with code ${server.exitCode}`);
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for preview server.');
}

async function blockExternalBackends(page) {
  const blocked = [
    /^https:\/\/firestore\.googleapis\.com\//,
    /^https:\/\/identitytoolkit\.googleapis\.com\//,
    /^https:\/\/securetoken\.googleapis\.com\//,
    /^https:\/\/firebaseinstallations\.googleapis\.com\//,
    /^https:\/\/firebasestorage\.googleapis\.com\//,
    /^https:\/\/js\.paystack\.co\//,
    /^https:\/\/www\.google-analytics\.com\//,
    /^https:\/\/www\.googletagmanager\.com\//,
    /^https:\/\/connect\.facebook\.net\//,
  ];
  await page.route('**/*', async (route) => {
    if (blocked.some((pattern) => pattern.test(route.request().url()))) return route.abort();
    return route.continue();
  });
}

try {
  await startPreview();
  browser = await chromium.launch({ headless: true });

  for (const path of ['/', '/admin.html', '/crm.html']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await blockExternalBackends(page);
    await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(350);

    const snapshot = await page.evaluate(() => {
      const duplicateIds = [...document.querySelectorAll('[id]')]
        .map((element) => element.id)
        .filter((id, index, all) => all.indexOf(id) !== index);
      const missingImageAlternatives = [...document.images]
        .filter((image) => !image.hasAttribute('alt'))
        .map((image) => image.currentSrc || image.src);
      const visibleFields = [...document.querySelectorAll('input:not([type="hidden"]), select, textarea')]
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
        });
      const unnamedFields = visibleFields
        .filter((element) => !element.labels?.length && !element.getAttribute('aria-label') && !element.getAttribute('aria-labelledby'))
        .map((element) => element.id || element.name || element.tagName.toLowerCase());
      const menuButton = document.querySelector('#navbar [aria-controls="mobile-menu"]');
      const menuName = menuButton?.getAttribute('aria-label') || menuButton?.innerText?.trim() || '';
      return {
        language: document.documentElement.getAttribute('lang'),
        title: document.title.trim(),
        duplicateIds,
        missingImageAlternatives,
        unnamedFields,
        hasMainLandmark: Boolean(document.querySelector('main')),
        menuName,
      };
    });

    check(Boolean(snapshot.language), `${path} declares a document language`);
    check(snapshot.title.length > 5, `${path} has a meaningful document title`);
    check(snapshot.duplicateIds.length === 0, `${path} has no duplicate element IDs`);
    check(snapshot.missingImageAlternatives.length === 0, `${path} images declare alternative text`);
    if (path === '/') {
      check(snapshot.hasMainLandmark, 'public page exposes a main landmark');
      check(snapshot.menuName.length > 0, 'mobile menu control has an accessible name');
      check(snapshot.unnamedFields.length === 0, `public form controls have programmatic names (${snapshot.unnamedFields.join(', ')})`);
    }
    check(pageErrors.length === 0, `${path} has no uncaught browser errors`);
    await page.close();
  }

  console.log(`Accessibility smoke checks: ${checks.length} passed.`);
} finally {
  if (browser) await browser.close();
  if (server && server.exitCode === null) server.kill('SIGTERM');
}
