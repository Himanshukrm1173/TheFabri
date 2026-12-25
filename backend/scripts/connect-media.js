import { execFileSync } from 'node:child_process';
import { checkAccount } from '../src/studio/cloud.js';
import { save, disable } from '../src/studio/keychain.js';
import { credentials, setupMessage } from '../src/studio/mediaSetup.js';

function ask(prompt,hidden=false) {
  process.stdout.write(prompt);
  try {
    return execFileSync('/bin/zsh',['-f','-c','IFS= read -r'+(hidden?'s':'')+' answer || exit 1; print -rn -- "$answer"'],
      {stdio:['inherit','pipe','ignore'],encoding:'utf8'}).trim();
  } finally { if(hidden) console.log(); }
}
async function main() {
  if(process.platform!=='darwin'||!process.stdin.isTTY)throw Error();
  console.log('The Fabri · Private Cloudinary setup\nEnvironment: ycaecbwi · Folder: The Fabri/Portfolio');
  console.log('Checks your Free plan and one existing image. No uploads or payments.');
  const choice=ask('Type CONNECT to continue, DISCONNECT to disable uploads, or Return to cancel. ').toUpperCase();
  if(choice==='DISCONNECT'){
    try { disable('cloudinary'); console.log('Local upload access disabled. Restart the preview.'); }
    catch { console.log('Could not confirm removal. Check your login Keychain.'); process.exitCode=1; }
    return;
  }
  if(choice!=='CONNECT')return;
  console.log('In Settings → API Keys, copy the key and secret from the same enabled row.');
  console.log('Both fields are hidden. A blank line cancels. Never paste credentials into chat.');
  for (;;) {
    const key=ask('Paste API Key, then press Return: ',true);
    if (!key)return;
    if (credentials(key,'').error==='KEY_FORMAT') {
      console.log(setupMessage({code:'KEY_FORMAT'}));
      continue;
    }
    const secret=ask('Paste matching API Secret, then press Return: ',true);
    if (!secret)return;
    const {settings,error}=credentials(key,secret);
    let stage='account';
    try {
      if(error)throw {code:error};
      console.log('1/3  Checking the key, Free plan and available credits…');
      await checkAccount(settings,()=>{stage='portfolio';console.log('2/3  Free plan verified. Checking the private portfolio…');});
      stage='keychain';
      console.log('3/3  Portfolio verified. Saving to macOS Keychain…');
      save('cloudinary',settings);
      console.log('Connected. The Fabri credentials were verified in macOS Keychain.');
      return;
    } catch(e) {
      console.log(setupMessage(e,stage));
      if(ask('Type RETRY to re-enter the pair, or press Return to close. ').toUpperCase()!=='RETRY'){
        process.exitCode=1;
        return;
      }
    }
  }
}
main().catch(()=>{console.log(setupMessage(null,'input'));process.exitCode=1;});
