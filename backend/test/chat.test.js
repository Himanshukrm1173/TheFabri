import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { once } from 'node:events';
import express from 'express';
import { chatRouter } from '../src/routes/chat.js';
import { guide, prompts, ideas } from '../src/studioGuide.js';

const app = express();
app.use(express.json());
app.use('/api/chat', chatRouter);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => server.close());
const request = globalThis.fetch.bind(globalThis);
function post(body) {
  return request('http://127.0.0.1:' + server.address().port + '/api/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}

test('all six services have separate, verified guidance and private pricing', () => {
  const checks = [
    ['Website', 'Websites & Web Apps'], ['AI video', 'AI Videos'], ['AI images', 'AI Images'],
    ['Mobile app design', 'UI/UX & App Design'], ['Logo', 'Logo & Brand Identity'],
    ['Business Automation', 'Business Automation'],
  ];
  for (const [text, service] of checks) {
    assert.equal(guide(text).service, service);
    const question = guide('Price?', [{ sender: 'user', text }]);
    assert.equal(question.service, service);
    assert.match(question.reply, /quote each project/);
    assert.doesNotMatch(question.reply, /₹|50%/);
    assert.equal(question.inquiry, true);
  }
  assert.match(guide('What are your refund and payment terms?').reply, /privately/);
  assert.match(guide('WhatsApp automation').reply, /specific enquiry/);
  assert.match(guide('Do you develop an app?').reply, /review/);
  assert.match(guide('Is there support after launch?').reply, /30 days/);
  assert.match(guide('Can you do this by tomorrow?').reply, /feasibility/);
  assert.match(guide('What is your mobile number?').reply, /as soon as possible/);
  assert.match(guide('The Fabri Gifts').reply, /₹49/);
});
test('the studio history distinguishes client work from concept projects', () => {
  const founders = guide('Who started the company?').reply;
  assert.match(founders, /Himanshu Kumar.*2026.*Anmol Mishra/);
  const portfolio = guide('How many projects have you done?').reply;
  assert.match(portfolio, /Chewara.*Peblo.*YEAHCHUTTI/);
  assert.match(portfolio, /didn’t build Peblo/);
  assert.match(portfolio, /self-initiated/);
  assert.match(guide('Are your clients satisfied?').reply, /feedback/);
});
test('automatic language, follow-up context, authority boundaries and unrelated requests', () => {
  const history = [{ sender: 'user', text: 'Mujhe ek AI video chahiye' }];
  const follow = guide('Timeline?', history);
  assert.equal(follow.lang, 2);
  assert.match(follow.reply, /1 week.*advance/);
  assert.doesNotMatch(follow.reply, /website/);
  assert.equal(guide('वेबसाइट की कीमत क्या है?', history).lang, 1);
  assert.equal(guide('How much does a website cost?', history).lang, 0);
  assert.match(guide('How long do custom websites take?').reply, /1–2 weeks.*advance.*materials/);
  assert.match(guide('Logo timeline').reply, /confirm the timeline/);
  assert.equal(guide('Can you guarantee page one on Google?').whatsapp, true);
  for (const message of ['Write my homework', 'Weather today?', 'Give me ideas for a movie script']) {
    const result = guide(message);
    assert.equal(result.creative, undefined);
    assert.match(result.reply, /services and creative ideas for your business/);
  }
  for (const row of prompts) for (const message of row) assert.ok(guide(message).reply.length);
});
test('the API rejects malformed context and only uses loopback Gemma for creative prompts', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'http://127.0.0.1:11434/api/chat');
    assert.equal(JSON.parse(options.body).model, 'gemma3:4b');
    return Response.json({ message: { content: JSON.stringify({ steps: ['food', 'still'] }) } });
  });
  assert.equal((await post({ message: ' ' })).status, 400);
  assert.equal((await post({ message: 'Hello', history: [{ sender: 'system' }] })).status, 400);
  assert.equal((await post({ message: 'x'.repeat(1501) })).status, 400);
  const pricing = await (await post({ message: 'Do you have website pricing?' })).json();
  assert.equal(pricing.source, 'studio-guide');
  assert.equal(fetch.mock.callCount(), 0);
  const creative = await (await post({ message: 'Suggest ideas for my café' })).json();
  assert.equal(creative.source, 'local-gemma');
  assert.equal(creative.reply, [ideas.food[0], ideas.still[0]].join('\n\n'));
  assert.equal(fetch.mock.callCount(), 1);
});
test('Gemma unavailability or out-of-catalogue text keeps the verified answer', async t => {
  const message = 'Suggest a video for our restaurant';
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('Offline'); });
  for (let i = 0; i < 2; i++) {
    const response = await post({ message });
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const result = await response.json();
    assert.equal(result.reply, guide(message).reply);
    assert.equal(result.source, 'studio-guide');
    fetch.mock.mockImplementation(async () => Response.json({ message: { content: '{"steps":["free-project"]}' } }));
  }
});

test('gift questions keep their context in the browser guide and the chat API', async () => {
  const first = 'I want to make a gift for my gf';
  const history = [{sender:'user', text:first}];
  const question = 'what can be made in the 49?';
  assert.match(guide(first).reply, /₹49/);
  const offer = guide(question, history);
  assert.equal(offer.service, 'The Fabri Gifts');
  assert.equal(offer.gift, true);
  assert.match(offer.reply, /₹49.*one personalised AI image.*name.*message/i);
  assert.match(offer.reply, /girlfriend/);
  assert.match(offer.reply, /6 hours.*advance/);
  assert.doesNotMatch(offer.reply, /video|business/i);
  const response = await post({message:question, history:[...history, {sender:'studio', text:guide(first).reply}]});
  const data = await response.json();
  assert.equal(data.source, 'studio-guide');
  assert.equal(data.reply, offer.reply);
  history.push({sender:'user', text:question});
  assert.match(guide('Does that include a video?', history).reply, /₹199.*10–15 second/);
  assert.match(guide('49 mein kya milega?', history).reply, /aapke message/);
  assert.match(guide('४९ में क्या मिलेगा?', history).reply, /₹49.*तस्वीर/);
  assert.match(guide('and 199?', history).reply, /10–15 second/);
  history.push({sender:'user', text:'and 199?'});
  assert.match(guide('how long?', history).reply, /24 hours/);
  assert.match(guide('what about a refund?', history).reply, /full refund/);
  assert.match(guide('when will you reply?', history).reply, /as soon as possible/);
});

test('gift amounts and follow-ups distinguish the two ₹499 offers and professional work', () => {
  const personal = [{sender:'user', text:'The Fabri Gifts'}];
  const both = guide('499?', personal);
  assert.match(both.reply, /custom-edited HD video/);
  assert.match(both.reply, /Interactive Surprise/);
  const sites = [...personal, {sender:'user',text:'what about websites?'}];
  assert.doesNotMatch(guide('₹499?', sites).reply, /video/);
  assert.match(guide('₹499?', sites).reply, /tap/);
  assert.match(guide('video for 499?', personal).reply, /30 seconds/);
  assert.match(guide('website for 299', personal).reply, /photo and message/);
  assert.match(guide('699', personal).reply, /Romantic Proposal/);
  assert.match(guide('999', personal).reply, /from ₹999/);
  const commercial = 'What is the price for an AI image for my brand?';
  assert.equal(guide(commercial, personal).service, 'AI Images');
  assert.doesNotMatch(guide('Price?', [...personal,{sender:'user', text:commercial}]).reply, /₹/);
  assert.equal(guide('What about a business website?', sites).service, 'Websites & Web Apps');
  assert.equal(guide('What about ₹49 for a product photo?', sites).gift, undefined);
  assert.equal(guide('How much does a video cost?').gift, undefined);
  assert.equal(guide('what can be made in the 49?').gift, undefined);
  assert.equal(guide('Solve my homework for ₹49', sites).gift, undefined);
});

test('customer pages and assistant agree on brand-specific policies', () => {
  assert.match(guide('How long do you keep photos?', [], undefined, true).reply, /30 days/);
  assert.match(guide('How long do you keep files?').reply, /90 days/);
  assert.match(guide('How can I pay?').reply, /UPI/);
  assert.match(guide('maintenance plans').reply, /two years/);
  assert.match(guide('कितने बदलाव कर सकते हैं?').reply, /मुफ्त/);
  assert.doesNotMatch(guide('how many revisions?').reply, /\d/);
  assert.match(guide('refund', [], undefined, true).reply, /full refund/);
});
