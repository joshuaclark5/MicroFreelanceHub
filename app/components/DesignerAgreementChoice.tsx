'use client';

import Link from 'next/link';
import { trackAgreementEvent } from '../lib/agreementEvents';

export default function DesignerAgreementChoice({ editor }: { editor: string }) {
  return <section aria-label="Choose how to draft" className="space-y-3">
    <h2 className="text-xl font-semibold">How would you like to draft?</h2>
    <p>Start with the same designer agreement either way. AI editing requires a paid plan; opening the editor does not subscribe you.</p>
    <div className="flex flex-wrap gap-3">
      <Link href={editor} onClick={() => trackAgreementEvent('designer_manual_selected')} className="rounded-md border border-gray-800 px-4 py-3 font-semibold">Edit manually for free</Link>
      <Link href={editor + '&mode=designer-ai'} onClick={() => trackAgreementEvent('designer_ai_selected')} className="rounded-md border border-gray-800 px-4 py-3 font-semibold">Use paid AI assistance</Link>
    </div>
  </section>;
}
