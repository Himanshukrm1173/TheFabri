// Only display fixed messages. The API can echo credentials in an error.
export function cleanField(value, label) {
  return value.trim().replace(new RegExp('^' + label + '\\s*[:=]\\s*', 'i'), '')
    .trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}
export function credentials(key, secret) {
  const api_key=cleanField(key,'(?:CLOUDINARY_)?API[ _]?KEY');
  const api_secret=cleanField(secret,'(?:CLOUDINARY_)?API[ _]?SECRET');
  if(!/^\d{8,30}$/.test(api_key)) return {error:'KEY_FORMAT'};
  if(!/^[!-~]{12,128}$/.test(api_secret) || /\*{3}|^cloudinary:\/\//i.test(api_secret)) return {error:'SECRET_FORMAT'};
  return {settings:{cloud_name:'ycaecbwi',api_key,api_secret}};
}
const messages={
  KEY_FORMAT:'The API key should contain digits only. Copy the API Key field, not the cloud name or a URL.',
  SECRET_FORMAT:'Copy the actual API Secret from the same row. Use the reveal or copy button, not the masked dots or the full connection URL.',
  NOT_FREE:'Cloudinary did not confirm a Free plan. Setup stopped before enabling uploads.',
  CAPACITY:'Cloudinary did not confirm at least one available credit. Uploads remain off.',
  WRONG_ASSET:'The portfolio image did not match this project. Check the environment and The Fabri/Portfolio folder.',
};
export function setupMessage(error,stage) {
  if(Object.hasOwn(messages,error?.code))return messages[error.code];
  if(stage==='keychain')return 'Cloudinary accepted the credentials. macOS could not save or verify them. Unlock your login Keychain and allow access when prompted.';
  if(stage==='input')return 'Terminal could not read the hidden input. Reopen the setup in Terminal.';
  const status=Number(error?.error?.http_code ?? error?.http_code ?? error?.status);
  if(status===401)return 'Cloudinary rejected the key and secret (401). Use the enabled key and matching secret from the same row in ycaecbwi.';
  if(status===403)return 'Cloudinary denied access (403). Check that the key is enabled and can read usage and authenticated media in ycaecbwi.';
  if(status===404 && stage==='portfolio')return 'Cloudinary accepted the key but could not find the private portfolio image (404). Check The Fabri/Portfolio in ycaecbwi.';
  if(status===420 || status===429)return 'Cloudinary has temporarily limited requests. Wait before trying again.';
  if(status>=500 && status<600)return 'Cloudinary is temporarily unavailable. Try again later.';
  if(['ECONNRESET','ENOTFOUND','EAI_AGAIN','ETIMEDOUT','ECONNREFUSED','ECONNABORTED','TIMEOUT'].includes(error?.code))return 'The connection to Cloudinary failed or timed out. Check your internet connection and retry.';
  if(/CERT|TLS|SSL/.test(error?.code||''))return 'The secure connection to Cloudinary could not be verified. Check your Mac clock and network.';
  return stage==='portfolio'?'Cloudinary could not verify the portfolio image.':'Cloudinary could not verify the account and plan.';
}
