const studio = 'https://thefabri.online';
const primaryHost = new URL(studio).hostname;

// Keep build and runtime overrides aligned. Redirects remain opt-in.
export function publicOrigin(value = process.env.STUDIO_PUBLIC_ORIGIN || studio) {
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

// Only allow known public routes. Never forward APIs, private pages, assets
// or arbitrary request paths to another host.
const aliases = new Set(['thefabri.onrender.com', 'www.thefabri.online']);
export function redirectPublicPage(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const work = req.path === '/work' || req.path === '/work/';
  const path = work ? '/' : pages.get(req.path);
  if (!path) return next();

  const mode = process.env.STUDIO_DOMAIN_REDIRECT;
  const host = req.hostname?.toLowerCase();
  const duplicateHost = aliases.has(host);
  const enabled = (mode === 'temporary' || mode === 'permanent') &&
    (host === primaryHost || duplicateHost) && publicOrigin() === studio;
  // Keep the legacy portfolio shortcut on the current host in local previews.
  if (!work && (!enabled || (!duplicateHost && req.path === path))) return next();

  const query = req.originalUrl.indexOf('?');
  const suffix = query === -1 ? '' : req.originalUrl.slice(query);
  const origin = enabled ? studio : '';
  const permanent = enabled && mode === 'permanent';
  if (!permanent) res.set('Cache-Control', 'no-store');
  res.redirect(permanent ? 301 : 302, origin + path + suffix + (work ? '#work' : ''));
}
