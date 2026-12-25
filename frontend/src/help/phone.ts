/// <reference lib="es2021.intl" />
import { AsYouType, getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min'

const names = new Intl.DisplayNames(['en'], { type: 'region' })
const aliases: Partial<Record<CountryCode,string>> = {
  US:'USA America', GB:'UK Britain England Scotland Wales', AE:'UAE Dubai', IN:'Bharat',
  KR:'South Korea', HK:'Hong Kong', SA:'KSA', NZ:'New Zealand', ZA:'South Africa'
}
const plain = (s:string) => s.normalize('NFD').replace(/\p{Mark}/gu,'').toLowerCase().trim()
export const countries = getCountries().map(iso => {
  const name = names.of(iso) || iso
  const flag = String.fromCodePoint(...[...iso].map(c=>127397+c.charCodeAt(0)))
  return {iso, name, flag, code:getCountryCallingCode(iso), search:plain([name,iso,aliases[iso]].join(' '))}
}).sort((a,b)=>a.name.localeCompare(b.name,'en'))
export type Country = typeof countries[number]

export function findCountries(query:string) {
  const value = plain(query)
  if (!value || value === '+') return countries
  if (/^\+?[\d\s-]+$/.test(value)) {
    const code = value.replace(/\D/g,'').replace(/^00/,'')
    return countries.filter(c=>c.code.startsWith(code))
  }
  return countries.filter(c=>c.search.includes(value))
    .sort((a,b)=>rank(a)-rank(b))
  function rank(c:Country) {
    if(c.iso.toLowerCase()===value || plain(aliases[c.iso]||'').split(' ').includes(value)) return 0
    return c.search.startsWith(value) ? 1 : 2
  }
}

// Only an explicit international prefix changes the selected country.
// A local Indian mobile number may itself begin with 92.
export function splitNumber(value:string, current:Country) {
  const raw = value.trimStart().replace(/^00/, '+')
  if (!/^\+[\d\s().-]+$/.test(raw)) return {value:raw,country:current}
  const parser = new AsYouType()
  parser.input(raw)
  const code = parser.getCallingCode()
  if (!code) return {value:raw,country:current}
  const country = countries.find(c=>c.iso===parser.getCountry()) ||
    (current.code===code ? current : countries.find(c=>c.iso===({1:'US',7:'RU',44:'GB'} as Record<string,string>)[code])) ||
    countries.find(c=>c.code===code)
  if (!country) return {value:raw,country:current}
  return {country,value:raw.replace(/\D/g,'').slice(code.length)}
}

export function internationalPhone(value:string, iso:CountryCode) {
  if (!/^[\d\s().-]+$/.test(value)) return ''
  const phone = parsePhoneNumberFromString(value,{defaultCountry:iso, extract:false})
  if (!phone?.isPossible() || phone.countryCallingCode!==getCountryCallingCode(iso)) return ''
  return /^\+\d{7,15}$/.test(phone.number) ? phone.number : ''
}
