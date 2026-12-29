const studio = 'https://thefabri.online';

// Set STUDIO_PUBLIC_ORIGIN at build and runtime once the custom domain serves the site.
const activeSite = 'https://thefabri.onrender.com';
export function publicOrigin(value = process.env.STUDIO_PUBLIC_ORIGIN || activeSite) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.href !== url.origin + '/' ||
      !/^[a-z0-9.-]+$/.test(url.hostname)) {
    throw new Error('Set STUDIO_PUBLIC_ORIGIN to an HTTPS origin without a path');
  }
  return url.origin;
}

const pages = new Map([
  ['/', '/'], ['/index.html', '/'],
  ['/gifts', '/gifts/'], ['/gifts/', '/gifts/'], ['/gifts/index.html', '/gifts/'],
]);

export const helpPages = ['/', '/gifts/'].flatMap(base => ['faq','support','terms','privacy'].map(page => base + page + '/'));
for (const path of helpPages) {
  for (const alias of [path, path.slice(0,-1), path+'index.html']) pages.set(alias,path);
}

export function pageChannel(path) {
  const page = pages.get(path);
  if (page) return page.startsWith('/gifts/') ? 'FG' : 'FS';
}

// Enable only after the apex certificate is live. Never move form submissions,
// health checks, media or the private preview across origins.
export function redirectPublicPage(req, res, next) {
  const mode = process.env.STUDIO_DOMAIN_REDIRECT;
  if (mode !== 'temporary' && mode !== 'permanent') return next();
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const host = req.hostname?.toLowerCase();
  if (host !== 'thefabri.onrender.com' && host !== 'www.thefabri.online') return next();
  const path = pages.get(req.path);
  if (!path || publicOrigin() !== studio) return next();
  const query = req.originalUrl.indexOf('?');
  const target = studio + path + (query === -1 ? '' : req.originalUrl.slice(query));
  if (mode === 'temporary') res.set('Cache-Control', 'no-store');
  res.redirect(mode === 'permanent' ? 301 : 302, target);
}
