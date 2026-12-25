import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Search, X, Check } from 'lucide-react'
import { countries, findCountries, internationalPhone, splitNumber, type Country } from './phone'
import './phone.css'

const india = countries.find(c=>c.iso==='IN')!

export function PhoneField({label='Phone number', onEdit, draft, onDraft}:{
  label?:string
  onEdit:()=>void
  draft?:{phoneCountry?:string; localPhone?:string}
  onDraft?:(iso:string, value:string)=>void
}) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const phone = useRef<HTMLInputElement>(null)
  const [open,setOpen] = useState(false)
  const [country,setCountry] = useState(()=>countries.find(c=>c.iso===draft?.phoneCountry) ?? india)
  const [number,setNumber] = useState(draft?.localPhone ?? '')
  const [query,setQuery] = useState('')
  const [active,setActive] = useState(0)
  const matches = open ? findCountries(query) : []
  const full = internationalPhone(number,country.iso)
  function choose(c:Country) {
    setCountry(c)
    onDraft?.(c.iso,number)
    phone.current?.setCustomValidity('')
    onEdit()
    dialog.current?.close()
    phone.current?.focus({preventScroll:true})
  }
  function show() {
    setOpen(true)
    setQuery('')
    setActive(0)
    dialog.current?.showModal()
    search.current?.focus()
    const list = document.getElementById(id+'-list')
    if (list) list.scrollTop = 0
  }
  return <div className="fp-field">
    <label htmlFor={id}>{label}</label>
    <div className="fp-number">
      <button className="fp-code" type="button" onClick={show} aria-haspopup="dialog"
        aria-label={'Choose country, '+country.name+' +'+country.code} title={country.name}>
        <span aria-hidden="true">{country.flag}</span> +{country.code}<ChevronDown size={14}/>
      </button>
      <input ref={phone} id={id} type="tel" name="localPhone" required maxLength={35} autoComplete="tel"
        placeholder="Your number" value={number} onChange={e=>{
          const next=splitNumber(e.target.value,country)
          setNumber(next.value)
          setCountry(next.country)
          onDraft?.(next.country.iso,next.value)
          e.target.setCustomValidity('')
        }}/>
      <input type="hidden" name="phone" value={full}/>
    </div>
    {createPortal(<dialog className="fp-dialog" ref={dialog} onClose={()=>setOpen(false)} aria-labelledby={id+'-title'}
      onKeyDown={e=>e.stopPropagation()} onCancel={e=>e.stopPropagation()}
      onClick={e=>{e.stopPropagation();if(e.target===dialog.current) dialog.current?.close()}}>
      <div className="fp-body">
        <div className="fp-header"><strong id={id+'-title'}>Choose country or region</strong>
          <button type="button" aria-label="Close country list" onClick={()=>dialog.current?.close()}><X size={19}/></button>
        </div>
        <div className="fp-search"><Search size={18}/>
          <input type="search" ref={search} role="combobox" aria-label="Search country or calling code"
            aria-controls={id+'-list'} aria-expanded="true" aria-autocomplete="list" autoComplete="off"
            aria-activedescendant={matches.length?id+'-'+active:undefined}
            placeholder="Country or code, e.g. 92" value={query}
            onChange={e=>{e.stopPropagation();setQuery(e.target.value);setActive(0);const list=document.getElementById(id+'-list');if(list)list.scrollTop=0}}
            onKeyDown={e=>{
              if (e.key==='Enter') {e.preventDefault();if(matches[active])choose(matches[active]);return}
              if (!matches.length || !['ArrowUp','ArrowDown'].includes(e.key)) return
              e.preventDefault()
              const next=(active+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length
              setActive(next)
              document.getElementById(id+'-'+next)?.scrollIntoView({block:'nearest'})
            }}/>
        </div>
        <div role="listbox" aria-label="Countries and calling codes" id={id+'-list'} className="fp-options">
          {open&&matches.map((c,i)=><button key={c.iso} role="option" type="button" id={id+'-'+i} tabIndex={-1}
            aria-selected={c.iso===country.iso} data-active={active===i} onClick={()=>choose(c)}>
            <span aria-hidden="true">{c.flag}</span>{c.name}
            {c.iso===country.iso&&<Check size={16}/>}<b>+{c.code}</b>
          </button>)}
        </div>
        {!matches.length&&<p role="status">No match. Try a country name or calling code.</p>}
      </div>
    </dialog>,document.body)}
  </div>
}
