'use strict';
const el = id => document.getElementById(id);
const login = el('login'), desk = el('desk'), modal = el('dialog'), editor = el('editor');
const names = { himanshu: 'Himanshu Kumar', anmol: 'Anmol Mishra' };
const kinds = { websites: 'Client website', images: 'AI image concept', videos: 'AI video concept' };
let channel = 'FS', archive = false;
let tab = 'Portfolio', page = 0, search = '', generation = 0, timer;
const date = value => new Date(value).toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' });
function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text != null) item.textContent = text;
  if (className) item.className = className;
  return item;
}
function message(text) {
  clearTimeout(timer);
  el('status').textContent = text;
  timer = setTimeout(() => { el('status').textContent = ''; }, 6500);
}
function button(label, fn, style) {
  const b = node('button', label, style);
  b.type = 'button';
  b.onclick = async () => {
    b.disabled = true;
    try { await fn(); } catch (err) { message(err.message); } finally { b.disabled = false; }
  };
  return b;
}
function signedOut() {
  generation++;
  modal.close();
  el('new-requests').hidden=true;
  login.reset();
  passwordStep(false);
  desk.hidden = el('logout').hidden = true;
  el('content').replaceChildren();
  el('tools').replaceChildren();
  el('account').textContent = 'Private studio';
  tab = 'Portfolio'; page = 0; search = '';
  login.hidden = false;
}
async function api(route, body) {
  const file = body instanceof File;
  const r = await fetch('/studio-admin/' + route, {
    cache: 'no-store', redirect: 'error',
    ...(body ? { method: 'POST', headers: { 'Content-Type': file ? body.type : 'application/json' },
      body: file ? body : JSON.stringify(body) } : {}),
  });
  const result = await r.json().catch(() => ({}));
  if (r.status === 401) signedOut();
  if (!r.ok) throw new Error(result.error || 'Could not complete the request. Please refresh and try again.');
  return result;
}
function field(title, key, value = '', type = 'text', required = true, parent = el('fields')) {
  const label = node('label', title);
  const control = node(type === 'area' ? 'textarea' : type === 'select' ? 'select' : 'input');
  if (type === 'area') control.rows = 3;
  else if (type !== 'select') control.type = type;
  if (type === 'checkbox') { control.checked = !!value; label.prepend(control); }
  else { control.value = value; label.append(control); }
  control.name = key;
  control.required = required;
  parent.append(label);
  return control;
}
function editDialog(title, label, save) {
  el('fields').replaceChildren();
  el('error').textContent = '';
  el('dialogTitle').textContent = title;
  el('submit').textContent = label;
  editor.onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(editor));
    el('submit').disabled = el('close').disabled = true;
    el('error').textContent = '';
    try {
      await save(data);
      modal.close();
      await refresh();
      message('Changes saved.');
    } catch (err) {
      if (modal.open) el('error').textContent = err.message;
      else message(err.message);
    } finally { el('submit').disabled = el('close').disabled = false; }
  };
  modal.showModal();
  modal.scrollTop = 0;
}
el('close').onclick = () => modal.close();
modal.oncancel = event => { if (el('submit').disabled) event.preventDefault(); };
modal.onclose = () => { el('fields').replaceChildren(); editor.onsubmit = null; };
function confirmAction(title, detail, route, data, secure = true) {
  editDialog(title, 'Confirm', fields => api(route, { ...data, ...fields }));
  el('fields').append(node('p', detail));
  if (data.action === 'purge') field('Type DELETE to confirm', 'confirm').pattern = 'DELETE';
  if (secure) {
    field('Your password', 'password', '', 'password').autocomplete = 'current-password';
    const code = field('Fresh six-digit authenticator code', 'code');
    code.autocomplete = 'one-time-code';
    code.inputMode = 'numeric'; code.pattern = '[0-9]{6}';
  }
}
function projectEditor(row) {
  const p = row?.project || {};
  const files = {};
  editDialog(row ? 'Edit project' : 'New project', 'Save project', async data => {
    const { publish, ...project } = data;
    project.featured = !!project.featured;
    for (const [key, control] of Object.entries(files)) {
      const selected = control.files[0];
      if (selected && !control.disabled) {
        if (!control.uploaded) control.uploaded = (await api('upload', selected)).url;
        project[key] = control.uploaded;
      }
    }
    await api('portfolio', {action:'save', id:row?._id, revision:row?.revision, project, publish:!!publish});
  });
  const category = field('Project type', 'category', '', 'select');
  for (const [key, label] of Object.entries(kinds)) category.add(new Option(label, key));
  category.value = p.category || 'websites';
  field('Project name', 'name', p.name).maxLength = 100;
  field('Category label', 'categoryLabel', p.categoryLabel).maxLength = 70;
  const site = node('div'), video = node('div');
  el('fields').append(site);
  field('Website address (HTTPS)', 'liveUrl', p.liveUrl, 'url', true, site);
  field('Client vision', 'vision', p.vision, 'area', true, site).maxLength = 600;
  field('Our approach', 'approach', p.approach, 'area', true, site).maxLength = 600;
  field('Feature on the homepage', 'featured', p.featured, 'checkbox', false, site);
  field('Description or final website', 'description', p.description, 'area').maxLength = 600;
  field('Image description', 'alt', p.alt, 'text', false).maxLength = 250;
  function media(key, title, parent, required) {
    const existing = p[key];
    const control = field(title + (existing ? ' · choose a file to replace' : ''), '', '', 'file', required && !existing, parent);
    control.removeAttribute('name');
    control.accept = key === 'video' ? 'video/mp4' : 'image/webp,image/png,image/jpeg';
    control.onchange = () => { control.uploaded = null; };
    files[key] = control;
    if (existing) {
      const input = field('Current media', key, existing, 'text', false, parent);
      input.readOnly = true;
      if (!required) parent.append(button('Remove current ' + title.toLowerCase(), () => { input.value = ''; }));
    }
  }
  media('thumbnail', 'Cover image', el('fields'), true);
  media('phone', 'Phone screenshot (optional)', site, false);
  media('scroll', 'Scrolling screenshot (optional)', site, false);
  el('fields').append(video);
  media('video', 'Video', video, true);
  category.onchange = () => {
    for (const [block, key] of [[site, 'websites'], [video, 'videos']]) {
      block.hidden = category.value !== key;
      block.querySelectorAll('input,textarea').forEach(c => { c.disabled = block.hidden; });
    }
  };
  category.onchange();
  el('fields').append(node('p', 'JPEG, PNG or WebP up to 10 MB. MP4 up to 32 MB. Only use work you have permission to share.', 'hint'));
  field('Show in the portfolio', 'publish', row?.state === 'published', 'checkbox', false);
}
function portfolio(info, tools, content) {
  const bin = tab === 'Recycle Bin';
  if (!bin) tools.append(node('small',info.cloud ? 'Cloudinary' : 'Local media'),button('Add project', () => projectEditor(), 'primary'));
  else content.append(node('p', 'Items are kept for 30 days. Restored projects return as drafts.'));
  const grid = node('div', '', 'grid');
  content.append(grid);
  for (const row of info.projects.filter(r => (r.state === 'bin') === bin)) {
    const p = row.project, item = node('article'), actions = node('div', '', 'line actions');
    const ref = { id:row._id, revision:row.revision };
    const img = node('img');
    img.loading = 'lazy'; img.alt = p.alt || p.name;
    img.src = p.thumbnail.startsWith('/api/portfolio/media/') ? '/studio-admin/media/' + p.thumbnail.split('/').pop() : p.thumbnail;
    item.append(img, node('small', kinds[p.category] + ' · ' + row.state), node('h3',p.name));
    if (bin) {
      item.append(node('p','Removal due ' + date(row.expiresAt)));
      actions.append(button('Restore draft', async()=>{ await api('portfolio',{...ref,action:'restore'}); await refresh(); }),
        button('Delete permanently',()=>confirmAction('Delete permanently?',p.name + ' will be removed from the catalogue. This cannot be undone.','portfolio',{...ref,action:'purge'}),'danger'));
    } else {
      actions.append(button('Edit',()=>projectEditor(row)),button('Move to bin',()=>confirmAction('Move to bin?',p.name + ' will disappear from the portfolio. You can restore it for 30 days.','portfolio',{...ref,action:'trash'},false)));
    }
    item.append(actions); grid.append(item);
  }
  if (!grid.childElementCount) content.append(node('p', bin ? 'The Recycle Bin is empty.' : 'No projects yet.'));
}
function founders({ founders:s, account }, content) {
  const target = s.owner === 'himanshu' ? 'anmol' : 'himanshu';
  const panel = node('article');
  panel.append(node('h2',names[s.owner] + ' · Super admin'),node('h3',names[target] + (s.suspended ? ' · Suspended' : ' · Admin')),
    node('p','Both founders have equal everyday access. Ownership transfers and access removal require two different founders to confirm within 48 hours.'));
  const pending = s.proposal;
  const act = (label,action,detail) => button(label,()=>confirmAction(label,detail,'founders',{action,target,id:pending?.id},action !== 'cancel'));
  if (pending && Date.now()-Date.parse(pending.at)<48*3600000) {
    const desc = (pending.action === 'owner' ? 'Transfer ownership to ' : 'Remove access for ') + names[pending.target];
    panel.append(node('p',desc + ' · Requested by ' + names[pending.by] + ' on ' + date(pending.at)));
    if (pending.by !== account) panel.append(act('Approve request','approve',desc));
    panel.append(act('Cancel request','cancel',desc));
  } else if (s.suspended) panel.append(act('Reinstate access','reinstate',names[target]));
  else panel.append(act('Transfer ownership','owner','Request ownership transfer to '+names[target]), act('Remove admin access','suspend','Request suspension of '+names[target]+'. To remove the owner, transfer ownership first.'));
  content.append(panel);
}
async function refresh() {
  const id = ++generation;
  const info = await api('overview');
  if (id !== generation) return;
  login.hidden = true;
  desk.hidden = el('logout').hidden = false;
  el('account').textContent = names[info.account];
  const tools = el('tools'), content = el('content');
  tools.replaceChildren(); content.replaceChildren(); content.className = "";
  el('title').textContent = tab;
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-current',b.dataset.tab === tab ? 'page' : 'false'));
  if (tab === 'Portfolio' || tab === 'Recycle Bin') return portfolio(info,tools,content);
  if (tab === 'Founders') return founders(info,content);
  content.className = 'stack';
  if (tab === 'Knowledge') return knowledgePanel(id,tools,content);
  if (tab === 'Conversations') return conversationPanel(id,tools,content);
  if (tab === 'Activity') {
    for (const event of info.log) {
      const article = node('article');
      article.append(node('time',date(event.at)),node('h3',(names[event.actor] || 'System') + ' · ' + event.action),node('p',event.item));
      content.append(article);
    }
    return;
  }
  const quote = node('a','Prepare quotation ↗','primary');
  quote.href = '/studio-admin/quotation'; quote.target = '_blank'; quote.rel = 'noopener';
  tools.append(quote,button('Refresh',refresh),
    button(channel === 'FS' ? 'View Gifts' : 'View studio',()=>{
      channel=channel==='FS'?'FG':'FS'; page=0; search=''; return refresh();
    }));
  if (info.managed) tools.append(button(archive?'View Supabase':'View local archive',()=>{
    archive=!archive; page=0; search=''; return refresh();
  }));
  el('title').textContent=(channel==='FS'?'Studio':'Gifts') + ' enquiries · ' +
    (info.managed ? archive ? 'Local archive' : 'Supabase' : 'Local');
  const filter = node('form',null,'line');
  const input = node('input'); input.placeholder = 'Find by reference'; input.setAttribute('aria-label','Enquiry reference'); input.value = search;
  filter.append(input,node('button','Search'),button('Clear',()=>{page=0;search='';return refresh()}));
  filter.onsubmit = e=>{e.preventDefault();search=input.value.trim().toUpperCase();page=0;refresh().catch(err=>message(err.message))};
  content.append(filter);
  const data = await api('inbox?channel='+channel+'&archive='+(archive?1:0)+'&page='+page+'&receipt='+encodeURIComponent(search));
  if (id !== generation) return;
  const copyStatus = {
    unavailable: 'Email copy off when saved', pending: 'Email copy pending confirmation',
    accepted: 'Mail server accepted the copy · Inbox delivery unconfirmed',
    failed: 'Email copy failed · Enquiry saved here',
  };
  for (const row of data.items) {
    const article = node('article');
    article.append(node('small',row.receipt+' · '+date(row.createdAt)),node('h3',row.name+' · '+(row.service || [row.occasion,row.packageId,(row.startingPrice?'From ':'')+'₹'+row.priceINR].join(' · '))),
      node('p',[row.phone,row.email,row.deliveryDate && 'Requested by '+row.deliveryDate].filter(Boolean).join(' · ')),node('p',row.message),
      node('small',copyStatus[row.emailCopy] || 'Email status unknown'));
    workTools(row,article);
    content.append(article);
  }
  if (!data.items.length) content.append(node('p','No matching enquiries.'));
  if (page) content.append(button('Previous',()=>{page--;return refresh()}));
  if (data.more) content.append(button('Next',()=>{page++;return refresh()}));
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
  tab=b.dataset.tab;page=0;search='';refresh().catch(e=>message(e.message));
});
el('logout').onclick=async()=>{try{await api('logout',{});signedOut()}catch(e){message(e.message)}};
function passwordStep(visible) {
  const box=el('new-password');
  box.hidden=!visible;
  for (const input of box.querySelectorAll('input')) { input.disabled=!visible; input.value=''; }
  login.querySelector('button').textContent=visible?'Set password':'Sign in ↗';
  if(visible)login.elements.nextPassword.focus();
}
login.elements.account.onchange=()=>{passwordStep(false);login.elements.password.value='';};
api('auth-mode').then(({mode})=>{
  if(mode==='supabase') el('signin-mode').textContent='Founder access · Supabase';
}).catch(()=>{});
login.onsubmit=async event=>{
  event.preventDefault();
  const button=login.querySelector('button');
  if(button.disabled)return;
  const {confirmPassword,...data}=Object.fromEntries(new FormData(login));
  if(data.nextPassword!==confirmPassword) {message('The new passwords must match.');return;}
  button.disabled=true;
  try {
    const result=await api('login',data);
    if(result.changeRequired){passwordStep(true);return;}
    login.elements.password.value='';
    passwordStep(false);
    if(result.changed){
      message('Password saved. Sign in with your new password.');
      login.elements.password.focus();return;
    }
    login.reset();await refresh();await checkInbox();
  } catch(err) {message(err.message);}
  finally {button.disabled=false;}
};
window.addEventListener('pageshow',()=>{refresh().catch(e=>{if(login.hidden){signedOut();message(e.message)}})});
// Expire the visible inbox as well as the server session, without polling for private records.
setInterval(() => {
  if (!desk.hidden) api('session').catch(() => signedOut());
}, 60000);

function assistantReady(data,content) {
  if (!data.disabled) return true;
  content.append(node('p','Assistant storage is off. Enable it only after the private Supabase tables are ready.'));
  return false;
}
const answerName = ({key,entry}) => entry.questions?.[0] || entry.name || key.replace('.', ' · ').replace(/^./, c=>c.toUpperCase());
function answerEditor(row = {key:'new', revision:0, entry:{questions:[], answers:['','',''], enabled:false}}) {
  const {key,entry,revision} = row;
  const lines = text => text.split('\n').map(x=>x.trim()).filter(Boolean);
  editDialog(key==='new' ? 'New FAQ' : answerName(row), entry.questions ? 'Save FAQ' : 'Publish answer', async data=>{
    const value = {answers:entry.answers.map((_,i)=>data['answer'+i])};
    if (entry.questions) Object.assign(value,{questions:lines(data.questions), enabled:!!data.enabled});
    if (entry.price) Object.assign(value,{price:Number(data.price),name:data.name,time:data.time,details:lines(data.details)});
    await api('knowledge',{key,revision,entry:value});
  });
  el('fields').append(node('small','Published answers are public. Never include customer details or private notes.'));
  if (entry.questions) {
    field('Question variants · one per line, up to 10','questions',entry.questions.join('\n'),'area');
    field('Publish this FAQ', 'enabled',entry.enabled,'checkbox',false);
  }
  if (entry.price) {
    el('fields').append(node('small','These details also update the gift cards and order price. Keep all three answers consistent.'));
    field('Package','name',entry.name);
    field('Price in ₹ · ending in 9','price',entry.price,'number');
    field('Delivery time','time',entry.time);
    field('What’s included · one item per line','details',entry.details.join('\n'),'area');
  }
  if (key === 'policy.delivery') el('fields').append(node('small','Keep {time} in each answer. It uses the package’s current delivery time.'));
  entry.answers.forEach((text,i)=>{
    field(['English','Hindi','Hinglish'][i],'answer'+i,text,'area').maxLength=entry.price?230:700;
  });
}
async function knowledgePanel(id,tools,content) {
  const data = await api('knowledge');
  if (generation!==id || !assistantReady(data,content)) return;
  const filter=node('input');
  filter.type='search';
  filter.placeholder='Search answers';
  filter.setAttribute('aria-label','Search answers');
  tools.append(filter,button('Add FAQ',()=>answerEditor(),'primary'),button('Refresh',refresh));
  filter.oninput=()=>{
    content.replaceChildren();
    for(const row of data.rows) {
      const {entry,key}=row;
      if(!JSON.stringify(row).toLowerCase().includes(filter.value.trim().toLowerCase())) continue;
      const card=node('article');
      const kind=entry.questions ? (entry.enabled ? 'Published FAQ' : 'Unpublished FAQ') : key.split('.')[0];
      card.append(node('small',kind+' · v'+row.revision),node('h3',answerName(row)),node('p',entry.answers[0]));
      if(entry.price) card.append(node('p','₹'+entry.price+' · '+entry.time));
      card.append(button('Edit',()=>answerEditor(row)));
      content.append(card);
    }
    if (!content.childElementCount) content.append(node('p','No matches. Try another term or add an FAQ.'));
  };
  filter.oninput();
}
let reviewOnly=false;
async function conversationPanel(id,tools,content) {
  const data=await api('conversations?page='+page+'&review='+Number(reviewOnly));
  if(generation!==id || !assistantReady(data,content)) return;
  tools.append(button(reviewOnly?'Show all':'Needs review',()=>{
    reviewOnly=!reviewOnly; page=0; return refresh();
  }),button('Refresh',refresh));
  content.append(node('small','Only messages visitors chose to share. Chats expire after 90 days. Treat messages as unverified and keep them private.'));
  if(!data.items.length) content.append(node('p','No matching conversations.'));
  for(const item of data.items) {
    const card=node('article');
    card.append(node('time',date(item.at)),node('h3',item.service+(item.needsReview?' · Needs review':'')),
      node('p',item.preview),button('Read chat ('+item.count+')',async()=>{
        const chat=await api('conversations/'+item.id);
        if(generation!==id) return;
        tools.replaceChildren(button('Back to chats',refresh),button('Add FAQ',()=>answerEditor()));
        content.replaceChildren();
        for(const turn of chat.turns) {
          const row=node('article');
          row.append(node('time',date(turn.at)),node('small',turn.lang+' · '+turn.service+(turn.needsReview?' · Needs review':'')),
            node('h3','Visitor'),node('p',turn.question),node('h3','Assistant'),node('p',turn.answer));
          content.append(row);
        }
        tools.querySelector('button').focus();
      }));
    content.append(card);
  }
  if(page>0) tools.append(button('Previous',()=>{page--;return refresh()}));
  if(data.more) tools.append(button('Next',()=>{page++;return refresh()}));
}
