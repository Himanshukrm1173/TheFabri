import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { publicOrigin, redirectPublicPage } from '../src/publicSite.js';

const studio = 'https://thefabri.online';
const activeSite = studio;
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
    assert.ok(!html.includes('https://thefabri.onrender.com') || builtOrigin === 'https://thefabri.onrender.com');
    assert.equal(html.match(/rel="canonical"/g)?.length, 1);
    assert.equal(html.match(/property="og:url"/g)?.length, 1);
    assert.ok(html.includes(`rel="canonical" href="${builtOrigin}${page}"`));
    assert.ok(html.includes(`property="og:url" content="${builtOrigin}${page}"`));
    const cover = page === '/' ? '/studio/reel-cover.jpg' : '/assets/gifts/share.jpg';
    for (const card of ['og:image', 'twitter:image']) {
      assert.ok(html.includes(`"${card}" content="${builtOrigin}${cover}"`));
    }
  }
  const data = JSON.parse(read('index.html').match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.url, builtOrigin + '/');
  assert.equal(data.logo, builtOrigin + '/assets/mark.svg');
  assert.equal(data.image, builtOrigin + '/studio/reel-cover.jpg');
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
  process.env.STUDIO_PUBLIC_ORIGIN = 'https://thefabri.onrender.com';
  assert.equal(check(render, '/'), 'pass');
  process.env.STUDIO_PUBLIC_ORIGIN = studio;
  assert.deepEqual(check(render, '/gifts?occasion=proposal&src=a%20b'), [302, studio + '/gifts/?occasion=proposal&src=a%20b']);
  process.env.STUDIO_DOMAIN_REDIRECT = 'permanent';
  assert.deepEqual(check('www.thefabri.online', '/index.html', 'HEAD'), [301, studio + '/']);
  assert.deepEqual(check(render, '/gifts/index.html'), [301, studio + '/gifts/']);
  for (const host of ['thefabri.online', 'localhost', '127.0.0.1', 'preview.onrender.com']) {
    assert.equal(check(host, '/'), 'pass');
  }
  for (const page of ['/api/health', '/studio-admin/', '/studio/reel-cover.jpg', '/robots.txt', '//example.org']) {
    assert.equal(check(render, page), 'pass');
  }
  assert.equal(check(render, '/', 'POST'), 'pass');
  process.env.STUDIO_PUBLIC_ORIGIN = 'https://preview.example.org';
  assert.equal(check(render, '/'), 'pass');
});

test('all sitemap destinations include readable content and working social assets', () => {
  const titles = new Set();
  const descriptions = new Set();
  const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
  for (const url of urls) {
    const path = new URL(url).pathname;
    const html = read(path.slice(1) + 'index.html');
    assert.equal(html.match(/<h1>/g)?.length, 1, path);
    assert.match(html, /<nav[\s>]/);
    assert.ok(html.includes('href="/site.webmanifest"'));
    assert.ok(html.includes('href="/favicon.ico"'));
    assert.ok(html.includes('href="/assets/apple-touch-icon.png"'));
    assert.equal(html.match(/rel="canonical"/g)?.length, 1);
    assert.equal(html.match(/type="application\/ld\+json"/g)?.length, 1);
    const home = path.startsWith('/gifts/') ? '/gifts/' : '/';
    assert.ok(html.includes(`href="${home}support/"`));
    assert.ok(html.includes(`href="${home}privacy/"`));
    assert.ok(html.includes('property="og:url" content="' + url + '"'));
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.match(html, /<script[^>]*src="\/assets\//);
    assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).url, url);
    const image = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
    assert.equal(image.origin, builtOrigin);
    const gift = home === '/gifts/';
    assert.equal(image.pathname, gift ? '/assets/gifts/share.jpg' : '/studio/reel-cover.jpg');
    assert.ok(html.includes(`name="twitter:image" content="${image.href}"`));
    assert.ok(html.includes(`property="og:image:width" content="${gift ? 1200 : 1280}"`));
    assert.ok(html.includes(`property="og:image:height" content="${gift ? 630 : 720}"`));
    assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).image, image.href);
    assert.equal(readFileSync(new URL('../../frontend/dist' + image.pathname, import.meta.url)).readUInt16BE(), 0xffd8);
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
  }
  assert.equal(titles.size, 10);
  assert.equal(descriptions.size, 10);
});

test('all ten public pages redirect in one hop, with no primary-host loop', t => {
  const oldMode = process.env.STUDIO_DOMAIN_REDIRECT;
  const oldOrigin = process.env.STUDIO_PUBLIC_ORIGIN;
  t.after(() => {
    if (oldMode === undefined) delete process.env.STUDIO_DOMAIN_REDIRECT;
    else process.env.STUDIO_DOMAIN_REDIRECT = oldMode;
    if (oldOrigin === undefined) delete process.env.STUDIO_PUBLIC_ORIGIN;
    else process.env.STUDIO_PUBLIC_ORIGIN = oldOrigin;
  });
  process.env.STUDIO_PUBLIC_ORIGIN = studio;
  const query = '?utm_source=studio&tag=a%20b&tag=c+z&occasion=proposal';
  const paths = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  for (const [mode, code] of [['temporary',302],['permanent',301]]) {
    process.env.STUDIO_DOMAIN_REDIRECT = mode;
    for (const hostname of ['thefabri.onrender.com','www.thefabri.online','thefabri.online']) {
      for (const canonical of paths) {
        const forms = [canonical, canonical+'index.html'];
        if (canonical !== '/') forms.push(canonical.slice(0,-1));
        for (const path of forms) {
          const req = {hostname, path, method:'GET', originalUrl:path+query};
          let result;
          redirectPublicPage(req, {
            set() {},
            redirect(status, target) { result = [status, target]; },
          }, () => { result = 'pass'; });
          const canonicalRequest = hostname === 'thefabri.online' && path === canonical;
          assert.deepEqual(result, canonicalRequest ? 'pass' : [code,studio+canonical+query]);
        }
      }
    }
  }
});
