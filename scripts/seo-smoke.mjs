import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const dist = resolve(root, 'dist');
const read = (path) => readFile(resolve(dist, path), 'utf8');
const checks = [];

function check(condition, message) {
  assert.ok(condition, message);
  checks.push(message);
}

const [home, admin, crm, robots, sitemap, cname] = await Promise.all([
  read('index.html'),
  read('admin.html'),
  read('crm.html'),
  read('robots.txt'),
  read('sitemap.xml'),
  readFile(resolve(root, 'public/CNAME'), 'utf8'),
]);

check(/<title>[^<]*MBTECH NG[^<]*<\/title>/i.test(home), 'public homepage has a branded title');
check(/<meta\s+name="description"\s+content="[^"]{40,}"/i.test(home), 'public homepage has a descriptive meta description');
check(/<link\s+rel="canonical"\s+href="https:\/\/mbtech\.com\.ng\/"\s*\/?\s*>/i.test(home), 'public homepage has the canonical production URL');
check(/property="og:title"/i.test(home) && /property="og:description"/i.test(home) && /property="og:image"/i.test(home), 'Open Graph title, description and image are present');
check(/name="twitter:card"\s+content="summary_large_image"/i.test(home), 'Twitter large-image metadata is present');

const jsonLd = [...home.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
check(jsonLd.length > 0, 'structured data is present');
for (const match of jsonLd) JSON.parse(match[1]);
check(jsonLd.some((match) => /"@type":\s*"Organization"/.test(match[1])), 'structured data includes the Organization entity');
check(/name="robots"\s+content="noindex, nofollow"/i.test(admin), 'admin portal is excluded from search indexing');
check(/name="robots"\s+content="noindex, nofollow"/i.test(crm), 'CRM is excluded from search indexing');
check(/Disallow:\s*\/admin\.html/.test(robots) && /Disallow:\s*\/crm\.html/.test(robots), 'robots.txt blocks staff-only entry points');
check(/Sitemap:\s*https:\/\/mbtech\.com\.ng\/sitemap\.xml/.test(robots), 'robots.txt publishes the production sitemap');
check(/<loc>https:\/\/mbtech\.com\.ng\/<\/loc>/.test(sitemap), 'sitemap includes the canonical homepage URL');
check(cname.trim() === 'mbtech.com.ng', 'GitHub Pages custom-domain file is preserved');

console.log(`SEO checks: ${checks.length} passed.`);
for (const message of checks) console.log(`PASS ${message}`);
