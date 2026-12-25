import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { disconnect, localAccount, saveVerifiedKey, verifyInbox } from '../src/localGmail.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

function ask(text, secret = false) {
  process.stdout.write(text);
  // Keep sensitive input off the screen and out of command-line arguments.
  const result = execFileSync('/bin/zsh', ['-f', '-c', 'read -r' + (secret ? 's' : '') + ' answer || exit 1; print -rn -- "$answer"'],
    { stdio: ['inherit', 'pipe', 'ignore'], encoding: 'utf8' });
  if (secret) console.log('');
  return result.trim();
}

async function setup() {
  const account = localAccount(process.env);
  if (process.platform !== 'darwin' || !process.stdin.isTTY || !account) {
    console.log('Open the setup on your Mac with the private Gmail recipient configured.');
    process.exitCode = 1;
    return;
  }
  console.log('The Fabri · Private Gmail setup\n');
  console.log('Connect sends one test code to your configured Gmail address. After you confirm it,');
  console.log('new studio and Gifts enquiries will be copied to that same inbox. No past enquiries are sent.');
  const choice = ask('Type CONNECT to continue or DISCONNECT to turn off local copies. Return cancels. ').toUpperCase();
  if (choice === 'DISCONNECT') {
    await disconnect(account);
    console.log('Local notifications disabled. Revoke the app password in your Google Account too.');
    return;
  }
  if (choice !== 'CONNECT') return;
  console.log('Use the Gmail account you chose for enquiries. Enable 2-Step Verification, then create');
  console.log('an app password named The Fabri at https://myaccount.google.com/apppasswords');
  console.log('Never use your normal Google password. Input is hidden. Press Return to cancel.');
  const key = ask('Paste the 16-character app password here and press Return: ', true).replace(/ /g, '');
  if (!/^[a-zA-Z0-9]{16}$/.test(key)) {
    console.log('Setup cancelled. No valid app password was entered.');
    return;
  }
  console.log('Sending one private test email…');
  let confirmed;
  try {
    confirmed = await verifyInbox(account.to, key, attempt => ask(attempt
      ? 'Code did not match. Try again or press Return to cancel: '
      : 'Check Gmail, including Spam. Enter the six-digit code from The Fabri within 10 minutes: ', true));
  } catch (error) {
    console.log(error.code === 'EAUTH' ? 'Google declined sign-in. Check the account and create a fresh app password.'
      : 'Could not confirm that Gmail accepted the message. Check the connection and try again.');
    process.exitCode = 1;
    return;
  }
  if (!confirmed) {
    console.log('Inbox not confirmed. No new settings were saved.');
    process.exitCode = 1;
    return;
  }
  await saveVerifiedKey(account, key);
  console.log('Inbox verified. Your app password is in macOS Keychain. New local enquiries will send a copy.');
}

setup().catch(() => {
  console.log('Setup stopped. Check your Mac Keychain and private folder permissions. No secret was printed.');
  process.exitCode = 1;
});
