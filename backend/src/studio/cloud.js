import { v2 as cloudinary } from 'cloudinary';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { active, load } from './keychain.js';

const manifest = JSON.parse(readFileSync(new URL('./portfolio-media.json',import.meta.url),'utf8'));
let config, cached, checkedUntil=0;
export function cloudEnabled() {
  return active('cloudinary') || (process.env.STUDIO_CLOUDINARY_ENABLED === 'true' &&
    ['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'].every(key=>!!process.env[key]));
}
function client() {
  if (!cloudEnabled()) throw Error('Cloudinary is disabled.');
  config ??= active('cloudinary') ? load('cloudinary') : {
    cloud_name:process.env.CLOUDINARY_CLOUD_NAME, api_key:process.env.CLOUDINARY_API_KEY, api_secret:process.env.CLOUDINARY_API_SECRET,
  };
  cloudinary.config({...config,secure:true});
  return cloudinary;
}

export function freeCapacity({plan,credits}) {
  return plan === 'Free' && Number.isFinite(credits?.usage) && Number.isFinite(credits?.limit) &&
    credits.usage >= 0 && credits.limit-credits.usage >= 1;
}

export async function checkAccount(settings, progress = () => {}, api = cloudinary.api) {
  cloudinary.config({...settings,secure:true});
  const options={timeout:15000,upload_prefix:'https://api.cloudinary.com'};
  const usage=await api.usage(options);
  if (usage?.plan!=='Free') throw Object.assign(Error('Free plan required.'),{code:'NOT_FREE'});
  if (!freeCapacity(usage)) throw Object.assign(Error('Check available credits.'),{code:'CAPACITY'});
  progress('portfolio');
  const expected=manifest['01.webp'];
  const asset=await api.resource(expected.cloudId,{...options,type:'authenticated',resource_type:'image'});
  // Some Admin API responses omit the dynamic folder. Still require the
  // exact authenticated public ID, environment, resource type and byte count.
  if (settings.cloud_name!=='ycaecbwi' || asset.public_id!==expected.cloudId ||
      asset.type!=='authenticated' || asset.resource_type!=='image' ||
      asset.bytes!==expected.bytes || (asset.asset_folder!=null && asset.asset_folder!=='The Fabri/Portfolio')) {
    throw Object.assign(Error('Check the media environment.'),{code:'WRONG_ASSET'});
  }
}

export async function uploadPrivate(bytes,resource,id) {
  const sdk=client();
  if (Date.now()>=checkedUntil) {
    await checkAccount(config);
    checkedUntil=Date.now()+60000;
  }
  const cloudId='the-fabri/studio/'+id;
  const result=await new Promise((resolve,reject)=>sdk.uploader.upload_stream({
    public_id:cloudId,asset_folder:'The Fabri/Studio',resource_type:resource,type:'authenticated',
    overwrite:false,timeout:45000,
  },(error,data)=>error?reject(error):resolve(data)).end(bytes));
  if (result.type!=='authenticated' || result.public_id!==cloudId || result.bytes!==bytes.length) throw Error('Upload could not be verified.');
  return {cloudId,version:result.version};
}

export async function removeCloud(record) {
  if (!/^the-fabri\/(studio\/)?[a-f0-9-]{36}$/.test(record.cloudId) ||
      record.cloudId.split('/').at(-1)!==record._id) throw Error('Unknown media.');
  return client().uploader.destroy(record.cloudId,{resource_type:record.resource,
    type:record.version?'authenticated':'upload',invalidate:true});
}

function signed(file) {
  return client().url(file.cloudId,{type:'authenticated',resource_type:file.resource,
    version:file.version,sign_url:true,secure:true,format:file.format || file.type.split('/')[1]});
}

export function validLink(url,file) {
  if (typeof url !== 'string') return false;
  const parsed = new URL(url);
  return parsed.origin==='https://res.cloudinary.com' && !parsed.username && !parsed.password &&
    !parsed.search && !parsed.hash && parsed.pathname.startsWith('/ycaecbwi/'+file.resource+'/authenticated/s--') &&
    parsed.pathname.endsWith('/'+file.cloudId+'.'+file.format);
}

// Keep signed links server-side. Forward ranges for seeking and cancel upstream
// downloads when the visitor closes the player. Never forward cookies or auth.
export async function serveCloud(req,res,file,url=signed(file)) {
  const controller = new AbortController();
  const stop = () => controller.abort();
  res.once('close',stop);
  try {
    const range=req.get('range');
    const response=await fetch(url,{
      method:req.method==='HEAD'?'HEAD':'GET', redirect:'error',
      headers:range && /^bytes=\d*-\d*$/.test(range)?{range}:{},
      signal:AbortSignal.any([controller.signal,AbortSignal.timeout(file.resource==='image'?8000:90000)]),
    });
    const type=response.headers.get('content-type')?.split(';')[0];
    if (![200,206].includes(response.status) || !['image/webp','image/jpeg','image/png','video/mp4'].includes(type) ||
        !type.startsWith(file.resource+'/') || (file.bytes && response.status===200 &&
          Number(response.headers.get('content-length'))!==file.bytes)) {
      await response.body?.cancel();
      throw Error('Media unavailable.');
    }
    res.status(response.status).set({'Content-Type':type,'X-Content-Type-Options':'nosniff',
      'Cache-Control':file.bytes?'private, max-age=3600':'private, no-store'});
    for (const h of ['content-length','content-range','accept-ranges']) {
      if(response.headers.has(h)) res.set(h,response.headers.get(h));
    }
    if (!response.body) return res.end();
    await pipeline(Readable.fromWeb(response.body),res);
  } finally {res.off('close',stop);}
}

export async function bundledMedia(req,res,next) {
  const {name}=req.params;
  if (!Object.hasOwn(manifest,name)) return next();
  const file=manifest[name];
  try {
    let url;
    if (!cloudEnabled()) {
      if (process.env.STUDIO_ADMIN!=='local' || process.env.BIND_HOST!=='127.0.0.1' || !process.env.STUDIO_LOCAL_DIR || process.env.STUDIO_PORTFOLIO_CLOUD!=='true') return next();
      cached ??= JSON.parse(readFileSync(join(process.env.STUDIO_LOCAL_DIR,'portfolio-links.json'),'utf8'));
      url=cached[name];
      if (!validLink(url,file)) return next();
    }
    await serveCloud(req,res,file,url);
  } catch {
    if (!res.headersSent && !res.destroyed) next();
    else if (!res.destroyed) res.destroy();
  }
}
