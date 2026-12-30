import { readdirSync, readFileSync } from 'node:fs';
import { gunzipSync, brotliDecompressSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, test } from 'node:test';
import nodemailer from 'nodemailer';
import { GiftOrder } from '../src/models/GiftOrder.js';
import { Inquiry } from '../src/models/Inquiry.js';

// Use an ephemeral port and never connect tests to a configured production database.
process.env.PORT = '0';
process.env.STUDIO_ADMIN = 'off';
process.env.STUDIO_DATABASE = 'off';
process.env.STUDIO_CLOUDINARY_ENABLED = 'false';
process.env.STUDIO_GMAIL_KEYCHAIN = 'false';
process.env.BIND_HOST = '127.0.0.1';
process.env.ENQUIRY_MAIL_ENABLED = 'false';
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/test';
const { server } = await import('../src/index.js');
if (!server.listening) await once(server, 'listening');
after(() => server.close());
const request = (path, options) => fetch(`http://127.0.0.1:${server.address().port}${path}`, options);

test('production homepage serves its JavaScript and CSS', async () => {
  const html = await (await request('/')).text();
  assert.match(html, /<title>The Fabri/);
  for (const [extension, type] of [['js', 'javascript'], ['css', 'text/css']]) {
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)]
      .map(match => match[1]).filter(url => url.endsWith('.' + extension));
    assert.ok(assets.length > 0, 'Run npm run build before testing');
    for (const url of assets) {
      const asset = await request(url);
      assert.equal(asset.status, 200, url);
      assert.ok(asset.headers.get('content-type').includes(type), url);
      await asset.body.cancel();
    }
  }
});

test('Studio and Gifts serve the Fabri logo with PNG and browser icon fallbacks', async () => {
  for (const path of ['/', '/gifts/', '/privacy/', '/gifts/privacy/']) {
    const html = await (await request(path)).text();
    const icons = [...html.matchAll(/<link rel="icon"[^>]*href="([^"]+)"/g)].map(match => match[1]);
    for (const url of ['/favicon.ico', '/assets/favicon-32.png', '/assets/mark.svg']) {
      assert.ok(icons.includes(url), path + ' missing ' + url);
    }
  }
  const ico = await request('/favicon.ico');
  assert.equal(ico.status, 200);
  assert.match(ico.headers.get('content-type'), /^image\//);
  const bytes = Buffer.from(await ico.arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 6)], [0, 0, 1, 0, 3, 0]);
  assert.deepEqual([bytes[6], bytes[22], bytes[38]], [16, 32, 48]);
  const png = await request('/assets/favicon-32.png');
  assert.equal(png.status, 200);
  assert.match(png.headers.get('content-type'), /^image\/png/);
  await png.body.cancel();
});

test('the gift landing page can be opened directly or shared', async () => {
  const response = await request('/gifts?occasion=proposal');
  assert.equal(response.status, 200);
  assert.match(await response.text(), /<title>The Fabri Gifts/);
  assert.equal(new URL(response.url).searchParams.get('occasion'), 'proposal');
});

test('legacy portfolio link reaches Studio and preserves attribution', async () => {
  const shortcut = await request('/work?utm_source=sample', {redirect:'manual'});
  assert.equal(shortcut.headers.get('location'), '/?utm_source=sample#work');
  assert.match(await (await request('/work')).text(), /<title>The Fabri/);
});

test('unknown public pages return brand-specific 404s without analytics or homepage metadata', async () => {
  for (const path of ['/missing-page/', '/gifts/missing-page/', '/missing.html']) {
    const response = await request(path+'?q=private-example',{redirect:'manual'});
    assert.equal(response.status,404);
    assert.equal(response.headers.get('x-robots-tag'),'noindex');
    assert.equal(response.headers.get('cache-control'),'no-store');
    const html = await response.text();
    assert.match(html, /<h1>Page not found<\/h1>/);
    assert.doesNotMatch(html,/canonical|private-example|<script/);
    const home = path.startsWith('/gifts/') ? '/gifts/' : '/';
    assert.ok(html.includes('href="'+home+'support/"'));
    for (const link of ['/', '/gifts/', home+'support/']) assert.ok(html.includes('href="'+link+'"'));
    const head = await request(path,{method:'HEAD'});
    assert.equal(head.status,404);
    assert.equal(await head.text(),'');
  }
});

test('missing assets, non-HTML and API requests do not get branded pages', async () => {
  for (const path of ['/api/missing', '/assets/missing.js', '/studio/missing.mp4', '/assets/unknown']) {
    const response = await request(path);
    assert.equal(response.status, 404);
    assert.doesNotMatch(await response.text(), /<h1>Page not found/);
  }
});

test('public builds keep the local dashboard and private data out of reach', async () => {
  for (const path of ['/studio-admin/', '/studio-admin/inbox', '/studio-admin/knowledge',
    '/studio-admin/conversations', '/studio-admin/conversations/00000000-0000-0000-0000-000000000000', '/studio-admin/quotation',
    '/private/studio.html', '/.env', '/backend/.env']) {
    const response = await request(path, { headers: { Accept: 'text/html' } });
    assert.equal(response.status, 404, path);
  }
});

test('health reports when durable enquiry storage is unavailable', async () => {
  const health = await (await request('/api/health')).json();
  assert.equal(health.database, 'unavailable');
});

test('health and portfolio respond without MongoDB', async () => {
  assert.equal((await (await request('/api/health')).json()).status, 'healthy');
  const portfolio = await (await request('/api/portfolio')).json();
  assert.ok(portfolio.success);
  assert.deepEqual(portfolio.data.filter(project => project.category === 'websites').map(project => project.liveUrl), [
    'https://chutti-g7ye.onrender.com/',
    'https://srikrishnahschewara.school.in/#home',
    'https://peblo.online/',
    'https://auren-navy.vercel.app/',
    'https://v-loce.onrender.com/',
  ]);
  assert.equal(portfolio.count, 13);
  assert.equal(new Set(portfolio.data.map(project => project.id)).size, portfolio.count);
  const sites = await (await request('/api/portfolio?category=websites')).json();
  assert.equal(sites.count, 5);
  assert.ok(sites.data.every(project => project.vision && project.approach));
  const clientWebsites = sites.data.filter(project => project.featured);
  assert.equal(clientWebsites.length, 3);
  assert.ok(clientWebsites.every(project => project.scroll && project.phone));
  const conceptWebsites = sites.data.filter(project => /^concept website\b/i.test(project.categoryLabel));
  assert.equal(conceptWebsites.length, 2);
  assert.ok(conceptWebsites.every(project => !project.featured && /concept/i.test(project.description)));
  for (const [category, count] of [['videos', 2], ['images', 6]]) {
    const concepts = await (await request('/api/portfolio?category=' + category)).json();
    assert.equal(concepts.count, count);
    assert.ok(concepts.data.every(project => project.category === category && !project.liveUrl));
    if (category === 'videos') assert.ok(concepts.data.every(project => project.video && /independent concept/i.test(project.description)));
  }
  for (const project of portfolio.data) {
    for (const path of [project.thumbnail, project.video, project.phone, project.scroll].filter(Boolean)) {
      const media = await request(path, { method: 'HEAD' });
      assert.equal(media.status, 200, path);
      assert.match(media.headers.get('content-type'), /^(image|video)\//, path);
    }
  }
  assert.deepEqual((await (await request('/api/portfolio?category=unknown')).json()).data, []);
});

const contact = {
  requestId: '00000000-0000-4000-8000-000000000001',
  acceptedTerms:true, name: 'Synthetic Test', phone: '+1 (202) 555-0109', message: 'Example request',
};
const gifts = '/api/gift-orders';
const studio = '/api/inquiries';
const gift = { ...contact, occasion: 'birthday', packageId: 'video' };
const brief = { ...contact, service: 'Business Automation', email: 'test@example.invalid' };
const post = (path, body) => request(path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

function mockStore(t, model) {
  const saved = new Map();
  t.mock.method(model, 'findOneAndUpdate', async (filter, update, options) => {
    assert.equal(options.upsert, true);
    assert.equal(options.writeConcern.w, 'majority');
    assert.equal(options.writeConcern.j, true);
    if (!saved.has(filter._id)) saved.set(filter._id, update.$setOnInsert);
    return { ...saved.get(filter._id) };
  });
  t.mock.method(model, 'updateOne', async (filter, update) => {
    Object.assign(saved.get(filter._id), update.$set);
  });
  return saved;
}

function mockMail(t, sendMail) {
  Object.assign(process.env, {
    ENQUIRY_MAIL_ENABLED: 'true', SMTP_FROM: 'studio@example.invalid',
    STUDIO_ENQUIRY_TO: 'inbox@example.invalid', SMTP_HOST: 'mail.example.invalid',
    SMTP_PORT: '587', SMTP_USER: 'mock', SMTP_PASS: 'test-only',
  });
  t.after(() => { process.env.ENQUIRY_MAIL_ENABLED = 'false'; });
  return t.mock.method(nodemailer, 'createTransport', () => ({ sendMail }));
}

test('both forms reject invalid data and never echo malformed JSON', async () => {
  for (const [path, input] of [[gifts, gift], [studio, brief]]) {
    for (const invalid of [
      { acceptedTerms:false }, { acceptedTerms:undefined }, { requestId: 'no' }, { name: '  ' }, { name: 'a'.repeat(81) }, { name: 'a\nb' },
      { phone: '123456' }, { phone: '1'.repeat(16) }, { phone: '+1 202 55A 0109' },
      { email: 'invalid' }, { email: 'a'.repeat(250) + '@test.invalid' }, { email: null },
      { message: '  ' }, { message: 'a'.repeat(1501) }, { deliveryDate: '2027-02-29' },
      { deliveryDate: 'Feb 18' }, { deliveryDate: {} },
    ]) {
      assert.equal((await post(path, { ...input, ...invalid })).status, 400);
    }
    const malformed = await post(path, '{"name":"synthetic private text');
    assert.equal(malformed.status, 400);
    assert.doesNotMatch(await malformed.text(), /synthetic private text/);
    assert.equal((await post(path, { ...input, message: 'a'.repeat(20000) })).status, 413);
    assert.equal((await post(path, {})).status, 400);
  }
  for (const selection of [
    { occasion: 'winter' }, { packageId: 'toString' }, { packageId: 'proposal-site' },
    { packageId: { $gt: '' } },
  ]) {
    assert.equal((await post(gifts, { ...gift, ...selection })).status, 400);
  }
  for (const service of ['', null, 'a'.repeat(101), 'one\ntwo']) {
    assert.equal((await post(studio, { ...brief, service })).status, 400);
  }
});

test('both forms have no public read route and never send mail without storage', async t => {
  const transport = mockMail(t, async () => {});
  for (const [path, input] of [[gifts, gift], [studio, brief]]) {
    for (const suffix of ['', '/' + input.requestId]) {
      assert.equal((await request(path + suffix)).status, 404);
    }
    const result = await post(path, input);
    assert.equal(result.status, 503);
    assert.equal((await result.json()).success, false);
  }
  assert.equal(transport.mock.callCount(), 0);
});

test('a stored gift gets the server price and a receipt when mail is disabled', async t => {
  const saved = mockStore(t, GiftOrder);
  const stale = await post(gifts, {...gift,displayedPrice:99});
  assert.equal(stale.status,409);
  assert.equal((await stale.json()).code,'PRICE_CHANGED');
  assert.equal(saved.has(gift.requestId),false);
  const original = await post(gifts, { ...gift, priceINR: 1, startingPrice: true });
  assert.equal(original.status, 201);
  const receipt = await original.json();
  assert.match(receipt.receipt, /^FG-[A-F0-9]{16}$/);
  assert.deepEqual(receipt, { success: true, receipt: receipt.receipt, emailCopy: 'unavailable' });
  assert.equal(saved.get(gift.requestId).priceINR, 199);
  assert.equal(saved.get(gift.requestId).startingPrice, false);
  assert.deepEqual(await (await post(gifts, gift)).json(), receipt);
  assert.equal((await post(gifts, { ...gift, packageId: 'custom-site' })).status, 409);
  assert.equal(saved.size, 1);
});

test('one private plain-text copy per receipt, even with retries and custom recipient fields', async t => {
  const capture = nodemailer.createTransport({ jsonTransport: true });
  const messages = [];
  const transport = mockMail(t, async mail => {
    messages.push(JSON.parse((await capture.sendMail(mail)).message));
    return { accepted: [mail.to] };
  });
  for (const [path, input, model, pattern] of [
    [studio, { ...brief, email: '', deliveryDate: '2028-02-29' }, Inquiry, /^FS-[A-F0-9]{16}$/],
    [gifts, { ...gift, email: 'customer@example.invalid', packageId: 'custom-site' }, GiftOrder, /^FG-[A-F0-9]{16}$/],
  ]) {
    const saved = mockStore(t, model);
    const result = await post(path, { ...input, to: 'override@example.invalid', bcc: 'bad@example.invalid' });
    assert.equal(result.status, 201);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.equal(result.headers.has('access-control-allow-origin'), false);
    const receipt = await result.json();
    assert.match(receipt.receipt, pattern);
    assert.deepEqual(receipt, { success: true, receipt: receipt.receipt, emailCopy: 'accepted' });
    assert.equal(saved.get(input.requestId).emailCopy, 'accepted');
    assert.equal(saved.get(input.requestId).to, undefined);
    const copy = messages.at(-1);
    assert.deepEqual(copy.to.map(({ address }) => address), ['inbox@example.invalid']);
    assert.equal(copy.bcc, undefined);
    assert.equal(copy.html, undefined);
    assert.ok(copy.subject.includes(receipt.receipt));
    assert.ok(copy.text.includes(input.phone));
    assert.ok(copy.text.includes(input.message));
    assert.ok(copy.text.includes(input.email || 'Not supplied'));
    assert.ok(copy.text.includes(path === gifts ? 'From ₹999' : 'Business Automation'));
    assert.deepEqual(await (await post(path, input)).json(), receipt);
    assert.equal((await post(path, { ...input, phone: '1234567' })).status, 409);
    assert.equal(saved.size, 1);
  }
  assert.equal(messages.length, 2);
  const [options] = transport.mock.calls[0].arguments;
  assert.equal(options.requireTLS, true);
  assert.equal(options.disableFileAccess, true);
  assert.equal(options.disableUrlAccess, true);
});

test('a mail failure preserves the receipt without exposing SMTP errors or resending', async t => {
  const saved = mockStore(t, Inquiry);
  const transport = mockMail(t, async () => { throw new Error('private transport details'); });
  const receipt = await (await post(studio, brief)).json();
  assert.deepEqual(receipt, { success: true, receipt: receipt.receipt, emailCopy: 'failed' });
  assert.equal(saved.get(brief.requestId).emailCopy, 'failed');
  assert.deepEqual(await (await post(studio, brief)).json(), receipt);
  assert.equal(transport.mock.callCount(), 1);
});

test('a concurrent retry sees the saved request while the single email copy is pending', async t => {
  mockStore(t, Inquiry);
  const { promise: started, resolve: start } = Promise.withResolvers();
  const { promise: pending, resolve: finish } = Promise.withResolvers();
  const transport = mockMail(t, async mail => {
    start();
    await pending;
    return { accepted: [mail.to] };
  });
  const original = post(studio, brief);
  await started;
  const retry = await (await post(studio, brief)).json();
  finish();
  const accepted = await (await original).json();
  assert.equal(retry.emailCopy, 'pending');
  assert.deepEqual(accepted, { ...retry, emailCopy: 'accepted' });
  assert.equal(transport.mock.callCount(), 1);
});

test('a destination alone cannot enable SMTP, and incomplete credentials still allow a receipt', async t => {
  mockStore(t, Inquiry);
  const transport = mockMail(t, async () => {});
  process.env.SMTP_PASS = '';
  const result = await post(studio, { ...brief, email: '', deliveryDate: '', message: 'x'.repeat(1500) });
  assert.equal(result.status, 201);
  assert.equal((await result.json()).emailCopy, 'unavailable');
  assert.equal(transport.mock.callCount(), 0);
});

test('callbacks, quick enquiries and support preserve brand and method without terms, email once',async t=>{
  const sent=[]
  mockMail(t, async mail=>{sent.push(mail);return {accepted:[mail.to]}})
  for(const [path,model,label] of [[gifts,GiftOrder,'The Fabri Gifts'],[studio,Inquiry,'The Fabri Studio']]){
    const saved=mockStore(t,model)
    for(const kind of ['Callback','Support','Enquiry']){
      const data={...contact,requestId:crypto.randomUUID(),kind,method:'Phone call',acceptedTerms:undefined}
      const r=await post(path,data)
      assert.equal(r.status,201)
      const body=await r.json()
      assert.equal(body.emailCopy,'accepted')
      assert.ok(sent.at(-1).subject.startsWith(label+' · '+kind+' · Phone call'))
      assert.equal(saved.get(data.requestId).method,'Phone call')
      assert.equal((await (await post(path,data)).json()).receipt,body.receipt)
    }
  }
  assert.equal(sent.length,6)
})

test('excessive valid submissions are throttled before reaching the database', async t => {
  mockStore(t, Inquiry);
  let result;
  for (let count = 0; count < 31; count++) {
    result = await post(studio, brief);
    await result.body.cancel();
    if (result.status === 429) break;
    assert.equal(result.status, 201);
  }
  assert.equal(result.status, 429);
});

test('immutable bundles negotiate Brotli or Gzip while HTML stays revalidatable', async () => {
  const page = await request('/');
  assert.doesNotMatch(page.headers.get('cache-control') || '', /immutable/);
  const src = (await page.text()).match(/src="(\/assets\/vendor-react-[^"]+\.js)"/)[1];
  const plain = await request(src, {headers:{'Accept-Encoding':'identity'}});
  assert.equal(plain.headers.get('content-encoding'), null);
  const original = await plain.text();
  for (const encoding of ['br', 'gzip']) {
    const asset = await request(src, {headers:{'Accept-Encoding':encoding}});
    assert.equal(asset.headers.get('content-encoding'), encoding);
    assert.match(asset.headers.get('cache-control'), /immutable/);
    assert.match(asset.headers.get('vary'), /Accept-Encoding/i);
    assert.equal(await asset.text(), original);
  }
});

test('card sound stays byte-identical, revalidatable and seekable', async () => {
  const url = '/assets/card-tap.wav';
  const original = readFileSync(new URL('../../frontend/dist' + url, import.meta.url));
  for (const encoding of ['br', 'gzip', 'identity']) {
    const audio = await request(url, {headers:{'Accept-Encoding':encoding}});
    assert.equal(audio.headers.get('content-encoding'), encoding === 'identity' ? null : encoding);
    assert.match(audio.headers.get('content-type'), /^audio\//);
    assert.doesNotMatch(audio.headers.get('cache-control') || '', /immutable/);
    assert.deepEqual(Buffer.from(await audio.arrayBuffer()), original);
  }
  const part = await request(url, {headers:{Range:'bytes=0-15','Accept-Encoding':'br'}});
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-encoding'), null);
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), original.subarray(0,16));
});

test('every compressed JS and CSS asset matches the final build byte for byte', () => {
  const assets = new URL('../../frontend/dist/assets/', import.meta.url);
  const variants = readdirSync(assets).filter(name => /\.(js|css)\.(br|gz)$/.test(name));
  for (const type of ['br', 'gz']) {
    assert.ok(variants.some(name => name.startsWith('main-') && name.endsWith('.js.' + type)));
  }
  for (const name of variants) {
    const decode = name.endsWith('.br') ? brotliDecompressSync : gunzipSync;
    const actual = decode(readFileSync(new URL(name, assets)));
    const original = readFileSync(new URL(name.slice(0, -3), assets));
    assert.ok(actual.equals(original), name);
  }
});
