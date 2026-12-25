import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { publicOrigin, redirectPublicPage } from '../src/publicSite.js';

const studio = 'https://thefabri.online';
const activeSite = 'https://thefabri.onrender.com';
const builtOrigin = process.env.STUDIO_PUBLIC_ORIGIN || activeSite;
const read = path => readFileSync(new URL('../../frontend/dist/' + path, import.meta.url), 'utf8');

test('only an explicit HTTPS origin can override the public domain', () => {
  process.env.RENDER_EXTERNAL_URL = 'https://other-service.onrender.com';
  delete process.env.STUDIO_PUBLIC_ORIGIN;
  assert.equal(publicOrigin(), activeSite);
  assert.equal(publicOrigin(studio), studio);
  assert.equal(publicOrigin('https://preview.example.org/'), 'https://preview.example.org');
  for (const value of ['http://example.org', 'https://user@example.org', 'https://example.org/gifts/',
    'https://example.org/?tracking=1', 'https://example.org/#home']) {
    assert.throws(() => publicOrigin(value));
  }
});

test('the built studio and Gifts pages have matching canonical and social URLs', () => {
  for (const page of ['/', '/gifts/']) {
    const html = read(page.slice(1) + 'index.html');
    assert.doesNotMatch(html, /__STUDIO_ORIGIN__/);
    if (builtOrigin === activeSite) assert.doesNotMatch(html, /https:\/\/thefabri\.online/);
    assert.equal(html.match(/rel="canonical"/g)?.length, 1);
    assert.equal(html.match(/property="og:url"/g)?.length, 1);
    assert.ok(html.includes(`rel="canonical" href="${builtOrigin}${page}"`));
    assert.ok(html.includes(`property="og:url" content="${builtOrigin}${page}"`));
    for (const card of ['og:image', 'twitter:image']) {
      assert.ok(html.includes(`"${card}" content="${builtOrigin}/studio/cinema.jpg"`));
    }
  }
  const data = JSON.parse(read('index.html').match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.url, builtOrigin + '/');
  assert.equal(data.logo, builtOrigin + '/assets/mark.svg');
  assert.equal(data.image, builtOrigin + '/studio/cinema.jpg');
});

test('robots keeps private route exclusions and points to both sites and their help pages', () => {
  const robots = read('robots.txt').split(/\r?\n/);
  for (const path of ['/api/', '/studio-admin/']) assert.ok(robots.includes('Disallow: ' + path));
  assert.deepEqual(robots.filter(line => line.startsWith('Sitemap:')), ['Sitemap: ' + builtOrigin + '/sitemap.xml']);
  const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  const help = ['/', '/gifts/'].flatMap(base => ['faq','support','terms','privacy'].map(page => base + page + '/'));
  assert.deepEqual(urls, [builtOrigin + '/', builtOrigin + '/gifts/', ...help.map(p=>builtOrigin+p)]);
  for (const path of help) assert.ok(read(path.slice(1)+'index.html').includes('rel="canonical" href="'+builtOrigin+path+'"'));
});

test('domain redirects require opt-in, retain query strings and leave local and API traffic alone', () => {
  const render = 'thefabri.onrender.com';
  function check(hostname, originalUrl, method = 'GET') {
    const req = { hostname, originalUrl, method, path: originalUrl.split('?')[0] };
    const res = { set() {}, redirect(status, location) { result = [status, location]; } };
    let result;
    redirectPublicPage(req, res, () => { result = 'pass'; });
    return result;
  }
  delete process.env.STUDIO_DOMAIN_REDIRECT;
  delete process.env.STUDIO_PUBLIC_ORIGIN;
  assert.equal(check(render, '/'), 'pass');
  process.env.STUDIO_DOMAIN_REDIRECT = 'temporary';
  assert.equal(check(render, '/'), 'pass');
  process.env.STUDIO_PUBLIC_ORIGIN = studio;
  assert.deepEqual(check(render, '/gifts?occasion=proposal&src=a%20b'), [302, studio + '/gifts/?occasion=proposal&src=a%20b']);
  process.env.STUDIO_DOMAIN_REDIRECT = 'permanent';
  assert.deepEqual(check('www.thefabri.online', '/index.html', 'HEAD'), [301, studio + '/']);
  assert.deepEqual(check(render, '/gifts/index.html'), [301, studio + '/gifts/']);
  for (const host of ['thefabri.online', 'localhost', '127.0.0.1', 'preview.onrender.com']) {
    assert.equal(check(host, '/'), 'pass');
  }
  for (const page of ['/api/health', '/studio-admin/', '/studio/cinema.jpg', '/robots.txt', '//example.org']) {
    assert.equal(check(render, page), 'pass');
  }
  assert.equal(check(render, '/', 'POST'), 'pass');
  process.env.STUDIO_PUBLIC_ORIGIN = 'https://preview.example.org';
  assert.equal(check(render, '/'), 'pass');
});
