import Link from 'next/link'
import QuickDesk from './QuickDesk'
import './quick-tools.css'

export const metadata={title:'Quick tools | MicroFreelanceHub',robots:{index:false,follow:false}}

export default function Page(){
  return <div className="quickdesk">
    <div className="qd-top"><Link href="/workspace">← Workspace</Link><strong>MicroFreelanceHub</strong></div>
    <header><span>PROJECT WORKSHEETS</span><h1>Quick tools</h1>
      <p>Draft a proposal, estimate costs or plan a visit. Related tools reuse matching fields while this page stays open.</p>
      <p className="qd-fine">Not saved to your account. Download results before leaving. Use project labels, not personal or confidential information. No messages, bookings or payments are sent.</p>
    </header>
    <QuickDesk/>
  </div>
}
