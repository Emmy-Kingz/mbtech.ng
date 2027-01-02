import { chromium, webkit } from 'playwright';
import { spawn } from 'node:child_process';

const host = '127.0.0.1';
const port = Number(process.env.MBTECH_PREVIEW_PORT || 4173);
const baseUrl = `http://${host}:${port}`;
const widths = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 430, height: 932 },
];
const modes = [
  { name: 'full', path: '/' },
  { name: 'lite', path: '/?lite=1' },
];

const failures = [];
let checks = 0;
let server;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function startPreview() {
  server = spawn(process.execPath, [
    'node_modules/vite/bin/vite.js',
    'preview',
    '--host', host,
    '--port', String(port),
    '--strictPort',
  ], { stdio: 'inherit' });

  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Vite preview exited early with code ${server.exitCode}`);
    }
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // The preview server is still starting.
    }
    await sleep(250);
  }
  throw new Error('Timed out waiting for the Vite preview server.');
}

function record(ok, label, detail = '') {
  checks += 1;
  if (ok) {
    console.log(`PASS ${label}`);
  } else {
    failures.push({ label, detail });
    console.error(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
}

async function runEngine(engineName, browserType) {
  let browser;
  try {
    browser = await browserType.launch({ headless: true });
  } catch (error) {
    failures.push({ label: `${engineName} browser launch`, detail: error.message });
    return;
  }

  try {
    for (const viewport of widths) {
      for (const mode of modes) {
        const context = await browser.newContext({
          viewport,
          deviceScaleFactor: 2,
          isMobile: true,
          hasTouch: true,
          reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        // Keep browser smoke tests offline from production Firebase/Paystack services.
        await page.route('**/*', (route) => {
          const url = route.request().url();
          if (/^https:\/\/(?:firestore|identitytoolkit|securetoken|firebaseinstallations|firebasestorage)\.googleapis\.com\//.test(url)
            || /^https:\/\/js\.paystack\.co\//.test(url)) return route.abort();
          return route.continue();
        });
        const pageErrors = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));

        const label = `${engineName} ${viewport.width}x${viewport.height} ${mode.name}`;
        try {
          await page.goto(`${baseUrl}${mode.path}`, {
            waitUntil: 'domcontentloaded',
            timeout: 45000,
          });
          await page.waitForFunction(
            (expected) => document.documentElement.dataset.browserMode === expected,
            mode.name,
            { timeout: 15000 },
          );
          await page.locator('#view-home h1').waitFor({ state: 'visible', timeout: 10000 });
          await sleep(100);

          const top = await page.evaluate(() => {
            const header = document.querySelector('#navbar');
            const hero = document.querySelector('#view-home h1');
            const bottomNav = document.querySelector('body > div.md\\:hidden.fixed');
            const headerRect = header?.getBoundingClientRect();
            const heroRect = hero?.getBoundingClientRect();
            const navRect = bottomNav?.getBoundingClientRect();
            const visibleAnimatedContent = [...document.querySelectorAll('#view-home .fade-in-up')]
              .filter((element) => {
                const rect = element.getBoundingClientRect();
                return rect.width > 0 && rect.height > 0;
              });
            return {
              viewportWidth: window.innerWidth,
              documentWidth: document.documentElement.scrollWidth,
              bodyWidth: document.body.scrollWidth,
              header: headerRect && { left: headerRect.left, right: headerRect.right, height: headerRect.height },
              hero: heroRect && {
                width: heroRect.width,
                height: heroRect.height,
                opacity: Number.parseFloat(getComputedStyle(hero).opacity),
                display: getComputedStyle(hero).display,
                text: hero.textContent.trim(),
              },
              bottomNav: navRect && { display: getComputedStyle(bottomNav).display, bottom: navRect.bottom },
              animatedContent: visibleAnimatedContent.map((element) => ({
                opacity: Number.parseFloat(getComputedStyle(element).opacity),
                display: getComputedStyle(element).display,
              })),
            };
          });

          record(top.viewportWidth === viewport.width, `${label}: viewport`);
          record(
            top.documentWidth <= viewport.width + 1 && top.bodyWidth <= viewport.width + 1,
            `${label}: no horizontal page overflow`,
            `html=${top.documentWidth}px body=${top.bodyWidth}px viewport=${viewport.width}px`,
          );
          record(
            top.header && top.header.left >= -1 && top.header.right <= viewport.width + 1,
            `${label}: header fits the screen`,
            JSON.stringify(top.header),
          );
          record(
            top.hero && top.hero.display !== 'none' && top.hero.opacity > 0.95 && top.hero.text.length > 10,
            `${label}: hero heading is visible`,
            JSON.stringify(top.hero),
          );
          record(
            top.bottomNav && top.bottomNav.display !== 'none' && top.bottomNav.bottom <= viewport.height + 1,
            `${label}: mobile bottom navigation is visible`,
            JSON.stringify(top.bottomNav),
          );

          if (mode.name === 'lite') {
            const hiddenAnimated = top.animatedContent.filter((item) => item.display === 'none' || item.opacity < 0.95);
            record(
              top.animatedContent.length > 0 && hiddenAnimated.length === 0,
              `${label}: Lite Mode keeps homepage animated content visible`,
              JSON.stringify(hiddenAnimated),
            );
          }

          // Exercise the most crowded mobile header state (signed-in + cart).
          await page.evaluate(() => {
            document.getElementById('mobile-profile-bubble')?.classList.remove('hidden-safely');
            document.getElementById('mobile-profile-bubble')?.classList.add('flex');
            document.getElementById('mobile-cart-badge')?.classList.remove('hidden-safely');
          });
          const crowdedHeader = await page.evaluate(() => {
            const header = document.querySelector('#navbar');
            const inner = header?.firstElementChild;
            return {
              pageWidth: document.documentElement.scrollWidth,
              innerWidth: inner?.scrollWidth,
              clientWidth: inner?.clientWidth,
              right: inner?.getBoundingClientRect().right,
            };
          });
          record(
            crowdedHeader.pageWidth <= viewport.width + 1
              && crowdedHeader.innerWidth <= crowdedHeader.clientWidth + 1
              && crowdedHeader.right <= viewport.width + 1,
            `${label}: header fits with profile and cart visible`,
            JSON.stringify(crowdedHeader),
          );

          const menuButton = page.locator('#navbar [aria-controls="mobile-menu"]');
          // This context emulates a real phone; use touch input so WebKit exercises its mobile path.
          await menuButton.tap();
          const menu = page.locator('#mobile-menu');
          await menu.waitFor({ state: 'visible', timeout: 5000 });
          const menuMetrics = await page.evaluate(() => {
            const menuElement = document.getElementById('mobile-menu');
            const rect = menuElement.getBoundingClientRect();
            const headerRect = document.getElementById('navbar').getBoundingClientRect();
            return {
              top: rect.top,
              right: rect.right,
              bottom: rect.bottom,
              headerBottom: headerRect.bottom,
              scrollable: getComputedStyle(menuElement).overflowY,
            };
          });
          record(
            menuMetrics.top >= menuMetrics.headerBottom - 1
              && menuMetrics.right <= viewport.width + 1
              && menuMetrics.bottom <= viewport.height + 1
              && menuMetrics.scrollable === 'auto',
            `${label}: mobile menu fits and can scroll`,
            JSON.stringify(menuMetrics),
          );
          await menuButton.tap();

          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          await sleep(80);
          const footer = await page.evaluate(() => {
            const element = document.querySelector('footer');
            const rect = element.getBoundingClientRect();
            return {
              visible: rect.height > 0,
              left: rect.left,
              right: rect.right,
              bottom: rect.bottom,
              viewportHeight: window.innerHeight,
              documentWidth: document.documentElement.scrollWidth,
              textLength: element.innerText.trim().length,
            };
          });
          record(
            footer.visible && footer.right <= viewport.width + 1 && footer.left >= -1,
            `${label}: footer fits the screen`,
            JSON.stringify(footer),
          );
          record(
            footer.bottom <= footer.viewportHeight + 2 && footer.textLength > 80,
            `${label}: footer content is reachable at page bottom`,
            JSON.stringify(footer),
          );
          for (const source of ['home', 'store']) {
            await page.evaluate((view) => { location.hash = view; }, source);
            const entry = page.locator('#view-' + source + ' a[href="#solar"]');
            await entry.waitFor({ state: 'visible', timeout: 5000 });
            await entry.evaluate((link) => link.click());
            await page.locator('#solar-quote').waitFor({ state: 'visible', timeout: 5000 });
            const bounds = await page.locator('#sq-area').boundingBox();
            record(bounds && bounds.x >= 0 && bounds.x + bounds.width <= viewport.width + 1,
              label + ': solar quote fits from ' + source, JSON.stringify(bounds));
          }
          record(pageErrors.length === 0, `${label}: no uncaught page errors`, pageErrors.join(' | '));
        } catch (error) {
          record(false, label, error.stack || error.message);
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}

try {
  await startPreview();
  await runEngine('Chrome (Chromium)', chromium);
  await runEngine('Safari (WebKit)', webkit);
} finally {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
  }
}

console.log(`\nMobile responsive checks: ${checks - failures.length}/${checks} passed.`);
if (failures.length) {
  console.error('\nFailures:');
  for (const failure of failures) {
    console.error(`- ${failure.label}: ${failure.detail}`);
  }
  process.exitCode = 1;
}

