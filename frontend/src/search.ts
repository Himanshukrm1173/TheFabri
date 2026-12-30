const services = ['Websites & Web Apps', 'AI Videos', 'AI Images', 'UI/UX & App Design', 'Logo & Brand Identity', 'Business Automation']
const gifts = ['Personalised AI images', 'Personalised videos', 'Surprise websites']
function sharingTags(origin: string, gift: boolean) {
  const image = origin + (gift ? '/assets/gifts/share.jpg' : '/studio/reel-cover.jpg')
  const alt = gift ? 'The Fabri Gifts — Your story, their surprise. A burgundy gift box with a gold bow.' : 'The Fabri studio showreel cover'
  return {
    'og:image': image, 'og:image:type': 'image/jpeg',
    'og:image:width': gift ? '1200' : '1280', 'og:image:height': gift ? '630' : '720',
    'og:image:alt': alt, 'twitter:image': image, 'twitter:image:alt': alt
  }
}

export function metadata(origin: string, gift: boolean) {
  const name = gift ? 'The Fabri Gifts' : 'The Fabri'
  const url = origin + (gift ? '/gifts/' : '/')
  const title = gift ? 'The Fabri Gifts | Personalised Videos, AI Images & Surprise Websites'
    : 'The Fabri | AI Video Production, Websites & Automation'
  const description = gift
    ? 'Create a personalised birthday video, AI image or interactive surprise website with The Fabri Gifts. Explore gifts for birthdays, proposals and festivals.'
    : 'Explore AI video production, custom websites, AI images, UI/UX, branding and business automation from The Fabri, a creative studio in Noida, India.'
  const sharing = sharingTags(origin, gift)
  const offers = gift ? gifts : services
  const publisher = { '@type': 'Organization', '@id': origin + '/#organization', name: 'The Fabri', url: origin + '/' }
  const schema = {
    '@context': 'https://schema.org',
    ...(gift ? { '@type': 'CollectionPage', publisher } : {
      ...publisher, logo: origin + '/assets/mark.svg', sameAs: ['https://www.linkedin.com/company/143608030/']
    }),
    name, url, description, image: sharing['og:image'],
    [gift ? 'mainEntity' : 'hasOfferCatalog']: {
      '@type': 'OfferCatalog', name: name + ' services',
      itemListElement: offers.map(service => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: service } }))
    }
  }
  return { title, description, name, url, schema, offers, sharing }
}

// Studio and Gifts switch without a document reload.
export function syncSearch(gift: boolean) {
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) return
  const data = metadata(new URL(canonical.href).origin, gift)
  canonical.href = data.url
  document.title = data.title
  for (const [key, value] of Object.entries({
    ...data.sharing, description: data.description, 'og:url': data.url, 'og:site_name': data.name,
    'og:title': data.title, 'twitter:title': data.title,
    'og:description': data.description, 'twitter:description': data.description
  })) {
    document.querySelector(`meta[name="${key}"],meta[property="${key}"]`)?.setAttribute('content', value)
  }
  const node = document.querySelector('script[type="application/ld+json"]')
  if (node) node.textContent = JSON.stringify(data.schema)
}
