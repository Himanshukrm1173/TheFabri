import test from 'node:test'
import assert from 'node:assert/strict'
import { countries, findCountries, internationalPhone, splitNumber } from '../src/help/phone.ts'

const india = countries.find(c=>c.iso==='IN')
const pk = countries.find(c=>c.iso==='PK')

test('countries can be found by name, ISO, alias and calling code',()=>{
  assert.ok(countries.length>=240)
  for (const country of countries) {
    assert.ok(findCountries('+'+country.code).includes(country))
    assert.ok(findCountries(country.name).includes(country))
  }
  for (const query of ['92','+92','0092','pAKis','pk']) assert.deepEqual(findCountries(query),[pk])
  assert.equal(findCountries('UK')[0].iso,'GB')
  assert.equal(findCountries('UAE')[0].iso,'AE')
  assert.ok(findCountries('1').length>1)
  assert.equal(findCountries('no match here').length,0)
})
test('local mobile numbers that start in 92 do not change the default +91',()=>{
  assert.equal(india.code,'91')
  const local=splitNumber('9230012345',india)
  assert.equal(local.country,india)
  assert.equal(internationalPhone(local.value,india.iso),'+919230012345')
  assert.equal(internationalPhone('0300 1234567',pk.iso),'+923001234567')
  assert.equal(internationalPhone('919876543210',india.iso),'+919876543210')
})
test('international paste, autofill and trunk prefixes yield a single country code',()=>{
  for(const [input,iso,expected] of [
    ['+92 300 1234567','PK','+923001234567'],
    ['0092 300 1234567','PK','+923001234567'],
    ['+44 (0) 7700 900123','GB','+447700900123'],
    ['+1 416 555 0123','CA','+14165550123'],
    ['+971 50 123 4567','AE','+971501234567'],
    ['+91 9876543210','IN','+919876543210']
  ]) {
    const {country,value}=splitNumber(input,india)
    assert.equal(country.iso,iso)
    assert.equal(internationalPhone(value,country.iso),expected)
  }
})
test('incomplete or malformed numbers stay invalid',()=>{
  for (const input of ['','+92','1','+99912345678','123abc456','9876543210987654']){
    const {country,value}=splitNumber(input,india)
    assert.equal(internationalPhone(value,country.iso),'')
  }
})
