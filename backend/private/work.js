'use strict';
// Loaded after studio.js. All DOM text is inserted as text, never as HTML.
function workTools(row, article){
  const tools=node('div',null,'line')
  article.append(tools)
  const phone=row.phone.replace(/\D/g,'')
  if(phone.length>=7 && phone.length<=15){
    if(row.method!=='WhatsApp'){
      const call=node('a','Call')
      call.href='tel:+'+phone
      tools.append(call)
    }
    if(row.method!=='Phone call'){
      const contact=node('a','Reply on WhatsApp ↗')
      const brand=row.receipt.startsWith('FG')?'The Fabri Gifts':'The Fabri'
      contact.href='https://wa.me/'+phone+'?text='+encodeURIComponent('Hello from '+brand+'! We received your request '+row.receipt+'. How can we help?')
      contact.target='_blank'
      contact.rel='noopener noreferrer'
      tools.append(contact)
    }
  }
  if(row.kind || archive || !row.termsVersion) return
  const path='work/'+row.receipt
  const area=node('div',null,'stack')
  article.append(area)
  tools.append(button('Project & documents',async()=>{
    if(area.childElementCount){area.replaceChildren();return}
    const job=await api(path)
    const confirmed=job.confirmed
    const bar=node('div',null,'line')
    const money=cents=>confirmed.currency+' '+(cents/100).toFixed(2)
    area.append(node('small','Terms '+row.termsVersion+' accepted · '+date(row.createdAt)+' · Photos: '+row.photoPreference))
    if(confirmed) area.append(node('p',confirmed.scope+' · '+money(confirmed.total)+' · Accepted '+date(confirmed.at)+' · '+confirmed.proof))
    const save=(action,title,setup)=>{
      bar.append(button(title,()=>{
        editDialog(title,'Save record',async data=>{
          for(const key of ['approved','verified','allowed']) data[key]=data[key]==='on'
          if(data.delivered)data.delivered=new Date(data.delivered).toISOString()
          if(data.until)data.until=new Date(data.until).toISOString()
          await api(path,{...data,action})
        })
        setup()
      }))
    }
    if(!confirmed)save('confirm','Confirm order',()=>{
      field('Accepted scope and milestones','scope','','area')
      field('Total agreed amount','total',row.priceINR?.toString()||'')
      field('Currency code','currency','INR')
      field('Written approval reference and date','proof')
      field('Customer approved scope, price, timing and terms in writing','approved',false,'checkbox')
    })
    area.append(node('p','Third-party AI: '+(job.ai?'permitted':'no permission')+' · Portfolio: '+(job.showcase?'permitted':'no permission')))
    save('permission','Record or withdraw permission',()=>{
      const use=field('Use','use','','select')
      use.add(new Option('Personal photos with a named AI provider','ai'))
      use.add(new Option('Portfolio display','showcase'))
      field('Written evidence, scope, provider if applicable and date','proof')
      field('Explicitly permitted (leave unchecked to withdraw)','allowed',false,'checkbox',false)
    })
    if(confirmed){
      const paid=(job.payments||[]).reduce((sum,p)=>sum+p.amount,0)
      area.append(node('p','Paid '+money(paid)+' · Balance '+money(confirmed.total-paid)))
      if(paid<confirmed.total)save('payment','Record payment',()=>{
        field('Received amount in '+confirmed.currency,'amount')
        field('Unique transaction reference','reference')
        field('I verified this payment was received','verified',false,'checkbox')
      })
      if(!job.delivered)save('delivery','Record delivery',()=>{
        field('Actual delivery date and time','delivered','','datetime-local').step='1'
        field('Approval and delivery reference','proof')
        field('Final preview approved, payment settled or exception agreed, and work delivered','approved',false,'checkbox')
      })
      function documentButton(item,invoice){
        bar.append(button((invoice?'Invoice':'Receipt')+' · '+money(item.total??item.amount),()=>{
          const sheet=node('div',null,'print-sheet')
          sheet.append(node('small',row.receipt.startsWith('FG')?'THE FABRI GIFTS':'THE FABRI'),
            node('h1',invoice?'Final invoice':'Payment receipt'),node('p',item.id+' · '+date(item.at)),
            node('h2',row.name),node('p',row.receipt+' · '+confirmed.scope),
            node('h2',(invoice?'Total invoiced ':'Payment received ')+money(item.total??item.amount)),
            node('p',invoice?'Delivered '+date(job.delivered):'Payment reference '+item.reference),
            node('p','The Fabri · Noida, Uttar Pradesh, India · hello@thefabri.online'))
          document.body.append(sheet)
          const old=document.title
          document.title=item.id
          try{window.print()}finally{sheet.remove();document.title=old}
        }))
      }
      for(const payment of job.payments||[]) documentButton(payment,false)
      if(job.invoice)documentButton(job.invoice,true)
      if(job.expires)area.append(node('p','Delivery '+date(job.delivered)+' · Working files expire '+date(job.expires)))
      if(job.clearedAt)area.append(node('small','Files removed '+date(job.clearedAt)))
      else if(!job.delivered){
        const file=field('Managed working copy · up to 100 MB per file','upload','','file',false,area)
        bar.append(button('Save private copy',async()=>{
          const source=file.files[0]
          if(!source||source.size>100*1024*1024)throw Error('Select a file up to 100 MB.')
          const r=await fetch('/studio-admin/'+path+'/files?name='+encodeURIComponent(source.name),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:source})
          if(!r.ok) throw Error('Upload failed. Check the file and project status.')
          await refresh()
          message('Private working copy saved.')
        }))
      }
      if(job.files?.length){
        for(const file of job.files){
          const link=node('a','Download · '+file.name)
          link.href='/studio-admin/'+path+'/files/'+file.id
          area.append(link)
        }
        if(job.expires)save('extend','Extend retention',()=>{
          field('New agreed expiry','until','','datetime-local')
          field('Written client permission reference and date','proof')
          field('Client explicitly approved this extension','approved',false,'checkbox')
        })
        save('clear','Delete working files',()=>field('Permanently delete working copies only. Type '+row.receipt,'proof'))
      }
    }
    area.append(bar)
    for(const event of (job.events||[]).slice().reverse()){
      area.append(node('small',[date(event.at),event.actor,event.action,event.use,event.use?(event.allowed?'allowed':'withdrawn'):'',event.proof].filter(Boolean).join(' · ')))
    }
  }))
}

let previousInbox
async function checkInbox(){
  if(desk.hidden){previousInbox=undefined;return}
  try{
    const latest=await api('latest')
    if(desk.hidden)return
    for(const key of ['FS','FG']){
      if(previousInbox && latest[key] && previousInbox[key]!==latest[key]){
        const notice=el('new-requests')
        notice.hidden=false
        notice.textContent='New '+(key==='FG'?'Gifts':'studio')+' enquiry · Open inbox'
        notice.onclick=()=>{
          notice.hidden=true
          channel=key;archive=false;tab='Enquiries';page=0;search=''
          refresh().catch(e=>message(e.message))
        }
      }
    }
    previousInbox=latest
  }catch{ /* The session check handles expiry. */ }
}
setInterval(checkInbox,12000)
