import { test } from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import { localAccount, verifyInbox } from '../src/localGmail.js';
import { mailSettings, sendEnquiryCopy } from '../src/enquiryMail.js';

const inbox = 'example@example.invalid';
const env = {
  STUDIO_ENQUIRY_TO: 'test-only@gmail.com', STUDIO_LOCAL_DIR: '/nonexistent/fabri-test',
  STUDIO_GMAIL_KEYCHAIN: 'true', STUDIO_ADMIN: 'local', BIND_HOST: '127.0.0.1',
  ENQUIRY_MAIL_ENABLED: 'true',
};

test('Gmail setup is mailbox-specific and never falls through to unrelated credentials', () => {
  const first = localAccount(env);
  assert.ok(!first.marker.includes('@'));
  assert.notEqual(first.marker, localAccount({ ...env, STUDIO_ENQUIRY_TO: 'another-test@gmail.com' }).marker);
  assert.equal(localAccount({ ...env, STUDIO_ENQUIRY_TO: inbox }), null);
  assert.equal(mailSettings({ ...env, SMTP_HOST: 'mail.invalid', SMTP_PORT: '465', SMTP_PASS: 'mock',
    SMTP_USER: 'mock', SMTP_FROM: inbox }), null);
  assert.equal(mailSettings({ ...env, BIND_HOST: '0.0.0.0' }), null);
  assert.equal(mailSettings({ ...env, ENQUIRY_MAIL_ENABLED: 'false' }), null);
});

test('SMTP acceptance alone cannot enable Gmail and the code goes only to the configured inbox', async t => {
  let code, closed = 0;
  t.mock.method(nodemailer, 'createTransport', options => {
    assert.equal(options.host, 'smtp.gmail.com');
    assert.equal(options.secure, true);
    assert.equal(options.tls.rejectUnauthorized, true);
    assert.equal(options.auth.user, inbox);
    return {
      close: () => closed++,
      sendMail: async message => {
        assert.equal(message.to, inbox);
        assert.equal(message.from, inbox);
        assert.equal(message.bcc, undefined);
        code = message.text.match(/\b\d{6}\b/)[0];
        return { accepted: [inbox] };
      },
    };
  });
  const fakeKey = 'a'.repeat(16);
  assert.equal(await verifyInbox(inbox, fakeKey, () => '000000'), false);
  assert.equal(await verifyInbox(inbox, fakeKey, () => ''), false);
  assert.equal(await verifyInbox(inbox, fakeKey, () => code), true);
  assert.equal(closed, 3);
});

test('a locked Keychain cannot leak errors or send to a different destination', async t => {
  const mail = t.mock.method(nodemailer, 'createTransport', () => { throw new Error('unexpected transport'); });
  const settings = { getTransport: async () => { throw new Error('unavailable'); } };
  assert.equal(await sendEnquiryCopy(settings, { receipt: 'test' }), 'failed');
  assert.equal(mail.mock.callCount(), 0);
});

test('review mail can share only the verified identity, independently of admin data',async t=>{
  if(process.platform!=='darwin')return t.skip('Keychain integration is macOS only')
  const {mkdtemp,writeFile,unlink,rmdir}=await import('node:fs/promises')
  const {tmpdir}=await import('node:os')
  const {join}=await import('node:path')
  const root=await mkdtemp(join(tmpdir(),'fabri-mail-test-'))
  const marker=localAccount({...env,STUDIO_LOCAL_DIR:root}).marker
  await writeFile(marker,'verified\n',{mode:0o600})
  t.after(async()=>{await unlink(marker);await rmdir(root)})
  const review={...env,STUDIO_GMAIL_ACCESS_DIR:root}
  assert.equal(mailSettings(review).to,env.STUDIO_ENQUIRY_TO)
  assert.equal(mailSettings({...review,STUDIO_ENQUIRY_TO:'other-test@gmail.com'}),null)
  assert.equal(mailSettings({...review,ENQUIRY_MAIL_ENABLED:'false'}),null)
  assert.equal(mailSettings({...review,BIND_HOST:'0.0.0.0'}),null)
  assert.equal(mailSettings(env),null)
})
