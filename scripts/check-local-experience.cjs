// Run against a local build with Chrome and Playwright available on NODE_PATH.
// One lab sample per viewport. No analytics or customer submissions reach a server.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const origin = new URL('http://localhost:' + Number(process.argv[2] || 4176)).origin

async function session(browser, width, privacy) {
  const mobile = width < 500
  const page = await browser.newPage({
    viewport:{width,height:mobile ? 844 : 900}, isMobile:mobile, hasTouch:mobile,
    serviceWorkers:'block',
  })
  page.setDefaultTimeout(12000)
  const events = [], errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/api/analytics' && req.method() === 'POST') {
      events.push(...req.postDataJSON().events)
      return route.fulfill({status:204})
    }
    return req.method() === 'GET' ? route.continue() : route.abort()
  })
  await page.addInitScript(signal => {
    if (signal) Object.defineProperty(navigator,signal,{value:signal === 'doNotTrack' ? '1' : true})
    const sample = window.lab = {lcp:null, shift:0, interactions:{}}
    window.labLabels = {}
    let start = 0, last = 0, score = 0
    for (const type of ['largest-contentful-paint','layout-shift','event']) {
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (type === 'largest-contentful-paint') sample.lcp = Math.round(e.startTime)
          if (type === 'event' && e.interactionId) {
            const label = window.labLabels[e.interactionId] ||= e.target?.closest?.('button')?.getAttribute('aria-label')
              || e.target?.textContent?.trim().slice(0,20) || e.name
            sample.interactions[label] = Math.max(sample.interactions[label] || 0,e.duration)
          }
          if (type !== 'layout-shift' || e.hadRecentInput) continue
          if (!score || e.startTime-last >= 1000 || e.startTime-start >= 5000) {
            score = 0
            start = e.startTime
          }
          last = e.startTime
          score += e.value
          sample.shift = Math.max(sample.shift,score)
        }
      }).observe({type,buffered:true,durationThreshold:16})
    }
  },privacy)
  return {page,events,errors}
}

const button = (page,name) => page.getByRole('button',{name,exact:true}).first()
async function sample(browser,width,path) {
  const {page,events,errors} = await session(browser,width)
  await page.goto(origin+path,{waitUntil:'domcontentloaded'})
  await button(page,'No thanks').waitFor()
  await page.waitForTimeout(3000)
  await button(page,'No thanks').click()
  await page.waitForTimeout(800)
  if (path === '/') {
    await button(page,'Next slide').click()
    await page.waitForTimeout(800)
    const grid = page.locator('.preview-pairs')
    await page.mouse.move(1,1)
    await grid.evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}))
    await page.waitForFunction(()=> {
      const images = [...document.querySelectorAll('.preview-pairs img')]
      return images.length === 3 && images.every(img=>img.naturalWidth>0)
    })
  } else {
    await page.locator('#occasions').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
    await page.waitForTimeout(1200)
    await button(page,'Anniversary').click()
    await page.waitForURL(/occasion=anniversary/)
  }
  await page.waitForTimeout(1300)
  console.log(width,path,await page.evaluate(()=>({...window.lab,shift:+window.lab.shift.toFixed(4)})))
  assert.equal(events.length,0,'optional analytics after decline')
  assert.deepEqual(errors,[])
  await page.close()
}

async function consent(browser) {
  const {page,events,errors} = await session(browser,1440)
  await page.goto(origin+'/?utm_source=local-check',{waitUntil:'domcontentloaded'})
  await button(page,'Allow analytics').waitFor()
  await page.waitForTimeout(1000)
  assert.equal(events.length,0)
  await button(page,'Allow analytics').click()
  await page.locator('a[aria-label="The Fabri Gifts"]:visible').first().click()
  await page.locator('.fg-traveller').waitFor()
  await button(page,'Anniversary').click()
  await page.waitForTimeout(1500)
  assert.deepEqual(events.filter(e=>e.action==='view').map(e=>e.channel),['FS','FG'])
  assert.ok(events.some(e=>e.channel==='FG' && e.action==='occasion_selected' && e.choice==='anniversary'))
  assert.ok(events.every(e=>Object.keys(e).every(k=>['action','channel','id','choice'].includes(k))))
  assert.ok(!JSON.stringify(events).includes('local-check'))
  await button(page,'Analytics choices').click()
  await button(page,'Turn off').click()
  const count = events.length
  await button(page,'Birthday').click()
  await page.waitForTimeout(1200)
  assert.equal(events.length,count)
  assert.deepEqual(errors,[])
  await page.close()
  for (const signal of ['doNotTrack','globalPrivacyControl']) {
    const check = await session(browser,1440,signal)
    await check.page.goto(origin+'/gifts/',{waitUntil:'domcontentloaded'})
    await button(check.page,'Anniversary').click()
    await check.page.waitForTimeout(1200)
    assert.equal(await button(check.page,'Allow analytics').count(),0)
    assert.equal(check.events.length,0)
    assert.deepEqual(check.errors,[])
    await check.page.close()
  }
  console.log('Consent, channel separation, withdrawal, DNT and GPC passed')
}

async function run() {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try {
    for (const width of [1440,390])
      for (const path of ['/','/gifts/']) await sample(browser,width,path)
    await consent(browser)
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1})
