import { randomUUID } from 'node:crypto'
import express from 'express'
import { managed, store } from '../studio/postgres.js'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const validId = value => typeof value === 'string' && uuid.test(value)
const services = ['web-dev','brand-film','ai-images','ui-ux','graphic-design','interactive-systems']
const gifts = ['image','video','custom-video','greeting','interactive','proposal-site','custom-site']
const choices = {
  section_open: ['occasions','packages','how-it-works','work','pricing'],
  view: ['home','support','privacy','terms','faq'],
  service_view: services, service_selected: services,
  occasion_selected: ['birthday','proposal','anniversary','new-year','friendship','farewell','festival','just-because'],
  gift_selected: gifts, whatsapp_open: [undefined, ...gifts],
  gift_style: ['romantic','playful','minimal','cinematic'],
  plan_selected: ['enquiries','trust','bookings'],
}
const simple = new Set(['nav_home','nav_ai','nav_services','nav_gifts','enquiry_open','callback_open','install_prompt'])
const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).every(key => keys.includes(key))
function validEvent(event) {
  if (!exact(event, ['id','channel','action','choice']) || !validId(event.id)) return false
  const {channel, action, choice} = event
  if (!['FS','FG'].includes(channel) || typeof action !== 'string') return false
  if (simple.has(action)) return choice === undefined
  if (!Object.hasOwn(choices,action) || !choices[action].includes(choice)) return false
  if (action === 'section_open') return channel === (['work','pricing'].includes(choice) ? 'FS' : 'FG')
  if (action === 'view' || (action === 'whatsapp_open' && !choice)) return true
  return channel === (['service_view','service_selected','plan_selected'].includes(action) ? 'FS' : 'FG')
}
function optedOut(req) {
  return req.get('DNT') === '1' || req.get('Sec-GPC') === '1'
}
const router = express.Router()
const buckets = new Map()
function permitted(ip, count) {
  const now = Date.now()
  let bucket = buckets.get(ip)
  if (!bucket || now >= bucket.until) {
    if (buckets.size >= 4096) buckets.delete(buckets.keys().next().value)
    bucket = {until:now+60000, count:0}
    buckets.set(ip,bucket)
  }
  return (bucket.count += count) <= 240
}
router.post('/', (req,res,next) => {
  res.set('Cache-Control','no-store')
  if (optedOut(req)) return res.sendStatus(204)
  if (req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site') !== 'same-origin') return res.sendStatus(403)
  if (!req.is('application/json')) return res.sendStatus(415)
  next()
}, express.json({limit:'6kb'}), async (req,res) => {
  const {visitor,events} = req.body ?? {}
  if (!exact(req.body,['visitor','events']) || !validId(visitor) || !Array.isArray(events) ||
      events.length < 1 || events.length > 16 || !events.every(validEvent)) return res.sendStatus(400)
  if (!permitted(req.ip,events.length)) return res.sendStatus(429)
  if (!managed()) return res.sendStatus(503)
  try {
    await store().recordAnalytics(visitor,events)
    res.sendStatus(204)
  } catch { res.sendStatus(503) }
})
router.use((error,req,res,next) => res.sendStatus(error.status === 413 ? 413 : 400))
export const analyticsRouter = router

// The winning form insert is the only source of a visitor conversion. Keep
// analytics out of the receipt, contact details, mail and success response.
export async function recordConversion(req,channel) {
  const visitor = req.body?.analyticsVisitor
  if (!validId(visitor) || optedOut(req) || !managed()) return
  await store().recordAnalytics(visitor,[{id:randomUUID(), channel, action:'converted'}])
}
