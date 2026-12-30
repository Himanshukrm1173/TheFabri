import { articles, email, pages, pathFor, type Page } from './src/help/content'
import { metadata } from './src/search'

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function searchHtml(html: string, origin: string, path: string) {
  const gift = path.startsWith('/gifts/')
  const home = gift ? '/gifts/' : '/'
  const base = metadata(origin, gift)
  const page = path.slice(home.length, -1) as Page
  const { name } = base
  const url = origin + path
  const descriptions = {
    faq: 'Find answers about pricing, delivery, revisions and ordering from ',
    terms: 'Review payment, approval, cancellation, refund and ownership terms for ',
    privacy: 'Learn how we handle contact details, uploaded files and deletion requests at ',
    support: 'Request a callback, ask about progress or report an issue to '
  }
  const title = page ? pages[page] + ' | ' + name : base.title
  const description = page ? descriptions[page] + name + '.' : base.description
  const schema = page ? {
    '@context': 'https://schema.org', '@type': 'WebPage', name: title, url, description, image: base.sharing['og:image'],
    publisher: { '@type': 'Organization', '@id': origin + '/#organization', name: 'The Fabri' }
  } : base.schema
  const tags = { description, 'og:site_name': name, 'og:type': 'website', 'og:url': url, 'og:locale': 'en_IN',
    'og:title': title, 'og:description': description, ...base.sharing,
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description }
  // Avoid flashing the fallback during a normal app start. With JS off it is
  // immediate, and if the module fails to load the browser reveals it on its own.
  const fallbackStyle = `<style>
    @media (scripting: enabled) {
      .initial-content { animation: studio-fallback 0s 800ms backwards; }
      @keyframes studio-fallback { from { visibility: hidden; } to { visibility: visible; } }
    }
  </style>`
  const head = [
    fallbackStyle,
    '<title>' + escape(title) + '</title>',
    '<link rel="canonical" href="' + url + '" />',
    ...Object.entries(tags).map(([key, value]) => `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${escape(value)}" />`),
    '<script type="application/ld+json">' + JSON.stringify(schema).replaceAll('<', '\\u003c') + '</script>'
  ].join('\n    ')
  // React replaces these public summaries at mount. Reuse the help articles,
  // excluding live prices that can change independently of a deployment.
  const details = page ? articles(page, gift).filter(([id]) => !gift || id !== 'pricing')
    .map(([id,,question,answer]) => `<section id="${id}"><h2>${escape(question)}</h2><p>${escape(answer)}</p></section>`).join('')
    : '<ul>' + base.offers.map(label => '<li>' + escape(label) + '</li>').join('') + '</ul>'
  const links = (Object.keys(pages) as Page[]).map(key => `<a href="${pathFor(key, gift)}">${escape(pages[key])}</a>`).join(' · ')
  const body = `<main class="initial-content" style="max-width:64ch;margin:auto;padding:6vw;background:#131316;color:white;font:1rem/1.6 system-ui">
    <nav><a href="/">The Fabri</a> · <a href="/gifts/">The Fabri Gifts</a></nav>
    <h1>${escape(title)}</h1><p>${escape(description)}</p>
    <nav aria-label="${name} help">${links}</nav>${details}
    <p>Contact <a href="mailto:${email}">${email}</a></p>
  </main>`
  // The built home template is reused for help pages. Replace only our two slots,
  // leaving Vite's scripts, preloads, app icons and the page shell intact.
  return html
    .replace(/<!--search-->[\s\S]*?<!--end-search-->/, () => '<!--search-->' + head + '<!--end-search-->')
    .replace(/<!--summary-->[\s\S]*?<!--end-summary-->/, () => '<!--summary-->' + body + '<!--end-summary-->')
}
