import test from 'node:test'
import assert from 'node:assert/strict'
import { track } from '../src/utils/events.ts'

function browser(t, pathname, privacy = {}) {
  const events = []
  const target = new EventTarget()
  target.dataLayer = []
  target.addEventListener('fabri:event', e => events.push(e.detail))
  for (const [key, value] of Object.entries({window: target, location: {pathname}, navigator: privacy})) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, {configurable:true, value})
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before)
      else delete globalThis[key]
    })
  }
  return {events, target}
}

test('gift events report only catalogue keys and never a WhatsApp draft or visitor details', t => {
  const {events, target} = browser(t, '/gifts/')
  track('occasion_selected', 'anniversary')
  track('gift_selected', 'video')
  track('whatsapp_open', 'https://wa.me/123?text=private')
  assert.deepEqual(events, [
    {event:'fabri_occasion_selected', section:'gifts', option:'anniversary'},
    {event:'fabri_gift_selected', section:'gifts', option:'video'},
    {event:'fabri_whatsapp_open', section:'gifts'},
  ])
  assert.deepEqual(target.dataLayer, events)
})

test('Do Not Track and Global Privacy Control each disable events', t => {
  const preferences = {doNotTrack: '1'}
  const {events, target} = browser(t, '/', preferences)
  track('nav_ai')
  preferences.doNotTrack = '0'
  preferences.globalPrivacyControl = true
  track('service_selected', 'web-dev')
  assert.deepEqual(events, [])
  assert.deepEqual(target.dataLayer, [])
})

test('service selection still works if a tag manager fails', t => {
  const {events, target} = browser(t, '/')
  target.dataLayer = {push() { throw Error('unavailable') }}
  track('service_selected', 'web-dev')
  assert.deepEqual(events, [{event:'fabri_service_selected', section:'studio', option:'web-dev'}])
})
