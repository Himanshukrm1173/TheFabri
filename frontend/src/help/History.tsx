import {useEffect,useState} from 'react'
import {pathFor} from './content'

type Entry = {receipt:string,date:string,created:string}
const key='fabri.references.v1'
function read():Entry[] {
  const rows = JSON.parse(localStorage.getItem(key)||'[]')
  return Array.isArray(rows) ? rows.filter(row=>/^F[SG]-[A-F0-9]{16}$/.test(row?.receipt) &&
    /^\d{4}-\d\d-\d\d$/.test(row.created) && (row.date==='' || /^\d{4}-\d\d-\d\d$/.test(row.date))) : []
}
function calendar(row:Entry){
  const day=row.date.replace(/-/g,'')
  const stamp=new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//The Fabri//Requested date//EN',
    'BEGIN:VEVENT','UID:'+row.receipt+'@thefabri.online','DTSTAMP:'+stamp,
    'DTSTART;VALUE=DATE:'+day,'SUMMARY:The Fabri requested delivery (unconfirmed)',
    'DESCRIPTION:Check progress with the studio using '+row.receipt,'STATUS:TENTATIVE',
    'END:VEVENT','END:VCALENDAR','']
  return 'data:text/calendar;charset=utf-8,'+encodeURIComponent(lines.join('\r\n'))
}
export function History({gift,receipt,date=''}:{gift:boolean,receipt?:string,date?:string}) {
  const [rows,setRows]=useState<Entry[]>([])
  const [error,fail]=useState(false)
  useEffect(()=>{
    function refresh(){
      try {setRows(read().filter(row=>row.receipt.startsWith(gift?'FG':'FS')))}
      catch {fail(true)}
    }
    refresh()
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[gift])
  function change(id:string,add=false){
    try {
      const next=read().filter(row=>row.receipt!==id)
      if(add) {
        const now=new Date()
        const created=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
        next.unshift({receipt:id,date,created})
      }
      if(next.length) localStorage.setItem(key,JSON.stringify(next))
      else localStorage.removeItem(key)
      window.dispatchEvent(new Event('storage'))
    } catch {fail(true)}
  }
  if(error) return receipt?<p>Browser storage unavailable. Copy your reference above.</p>:null
  if(receipt) return rows.some(row=>row.receipt===receipt)?
    <button type="button" onClick={()=>change(receipt)}>Remove saved reference</button>:
    <button type="button" onClick={()=>change(receipt,true)}>Save reference{date?' & date':''} on this device</button>
  if(!rows.length) return null
  return <details className="mt-5 text-sm"><summary className="cursor-pointer">Saved enquiries ({rows.length})</summary>
    {rows.map(row=><div key={row.receipt} className="mt-4 grid gap-2">
      <strong>{row.receipt}</strong>Saved {row.created}
      {row.date && <><span>Requested {row.date} · Confirm with studio</span>
        <a download="fabri-request.ics" href={calendar(row)}>Add to calendar</a></>}
      <a href={pathFor('support',gift)+'#request-'+row.receipt}>Ask for an update</a>
      <button type="button" onClick={()=>change(row.receipt)}>Remove</button>
    </div>)}
  </details>
}
