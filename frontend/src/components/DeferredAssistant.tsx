import { useEffect, useState, type ComponentProps } from 'react'

type Panel = typeof import('./StudioAssistant').StudioAssistant

// Load the local answer library on first use, then retain the conversation.
export function StudioAssistant(props:ComponentProps<Panel>) {
  const [Panel, setPanel] = useState<Panel>()
  const [failed, setFailed] = useState(false)
  useEffect(()=>{
    if (!props.isOpen || Panel) return
    let active=true
    setFailed(false)
    void import('./StudioAssistant').then(module=>{
      if(active)setPanel(()=>module.StudioAssistant)
    }).catch(()=>{if(active)setFailed(true)})
    return ()=>{active=false}
  },[props.isOpen, Panel])
  if(Panel)return <Panel {...props}/>
  if(!props.isOpen)return null
  return <div className="fixed bottom-5 right-4 z-[65] rounded-2xl bg-[#121216] text-white p-4 shadow-xl">
    <span role="status">{failed?'Chat failed to load. Please try again.':'Opening chat…'}</span>
    <button type="button" className="ml-3 underline" onClick={props.onClose}>Close</button>
  </div>
}
