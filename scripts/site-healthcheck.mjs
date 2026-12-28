import assert from 'node:assert/strict';

const baseUrl = new URL(process.env.SITE_URL || 'https://mbtech.com.ng');
const pages = [
  { path: '/', kind: 'home' },
  { path: '/admin.html', kind: 'admin' },
  { path: '/crm.html', kind: 'crm' },
  { path: '/robots.txt', kind: 'robots' },
  { path: '/sitemap.xml', kind: 'sitemap' },
];

async function fetchWithRetry(path) {
  let lastError;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const response = await fetch(new URL(path, baseUrl), {
        redirect: 'follow',
        signal: AbortSignal.timeout(12000),
        headers: { 'user-agent': 'MBTECH-free-deployment-healthcheck/1.0' },
      });
      if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
      return { response, body: await response.text() };
    } catch (error) {
      lastError = error;
      if (attempt < 5) await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
  throw lastError;
}

for (const item of pages) {
  const { response, body } = await fetchWithRetry(item.path);
  assert.equal(response.status, 200, `${item.path} must return HTTP 200`);
  if (item.kind === 'home') {
    assert.match(body, /<title>[^<]*MBTECH NG/i, 'homepage title must be present');
    assert.match(body, /rel="canonical"\s+href="https:\/\/mbtech\.com\.ng\//i, 'homepage canonical URL must be present');
  }
  if (item.kind === 'admin' || item.kind === 'crm') {
    assert.match(body, /noindex, nofollow/i, `${item.path} must remain excluded from search indexing`);
  }
  if (item.kind === 'robots') {
    assert.match(body, /Sitemap:\s*https:\/\/mbtech\.com\.ng\/sitemap\.xml/i, 'robots.txt must publish the sitemap');
  }
  if (item.kind === 'sitemap') {
    assert.match(body, /<urlset[\s>]/i, 'sitemap must return XML urlset content');
    assert.match(body, /https:\/\/mbtech\.com\.ng\//i, 'sitemap must reference the production hostname');
  }
  console.log(`PASS ${item.path} HTTP 200 and content checks`);
}

console.log(`Site health: ${pages.length} endpoints healthy at ${baseUrl.origin}.`);
