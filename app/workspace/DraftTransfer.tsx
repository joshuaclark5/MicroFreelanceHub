'use client'

import {createContext,useContext,useEffect,useRef,type ReactNode} from 'react'
import {usePathname} from 'next/navigation'
import type {InvoiceDocument} from '../lib/workspaceInvoices'

type Transfer={lines:InvoiceDocument['lines'];expires:number}
const Context=createContext<{current:Transfer|null}|null>(null)

export function useDraftTransfer(){
  const slot=useContext(Context)
  if(!slot)throw Error('Workspace layout required')
  return slot
}

// One same-tab navigation only. Never serialize worksheet data into history,
// query parameters, browser storage or server components.
export default function DraftTransfer({children}:{children:ReactNode}){
  const slot=useRef<Transfer|null>(null)
  const path=usePathname()
  useEffect(()=>{
    if(path!=='/workspace/invoices')slot.current=null
    const clear=()=>{slot.current=null}
    window.addEventListener('pagehide',clear)
    return ()=>window.removeEventListener('pagehide',clear)
  },[path])
  return <Context.Provider value={slot}>{children}</Context.Provider>
}
