import test from 'node:test'
import assert from 'node:assert/strict'
import {summary} from '../src/help/summary.ts'
test('WhatsApp uses a brief, explicit budget and deadline, never a transcript',()=>{
  const draft=summary(['My budget is ₹50,000 by 12 January 2028','I need a restaurant website with booking','OTP 234567','+1 202 555 0109','test@example.invalid'],'Websites')
  for(const re of [/₹50,000/,/12 January 2028/,/website/,/restaurant/,/booking/])assert.match(draft,re)
  assert.doesNotMatch(draft,/234567|202 555|test@|I need/)
  assert.doesNotMatch(summary(['How much for a ₹499 gift?']),/Budget/)
  assert.match(summary(['birthday video budget 5000 for 21/04/2028']),/5000[\s\S]*21\/04\/2028/)
})
