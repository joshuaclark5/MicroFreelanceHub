import Link from 'next/link';

/** Shared disclosure; refunds are reviewed by support, not submitted by this component. */
export default function SubscriptionRefundPolicy() {
  return <section aria-label="Subscription refunds and cancellation" className="my-6 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-700">
    <h2 className="font-semibold text-slate-900">Seven-day first-purchase refund</h2>
    <p className="mt-2">For new subscriptions, request a full refund of your first MicroFreelanceHub subscription purchase within seven calendar days of the successful charge. This applies to the initial monthly or annual purchase only. Renewals, upgrades and subsequent purchases do not restart the guarantee.</p>
    <p className="mt-2">Normally, cancellation stops future renewal and keeps access until the end of the paid billing period; it does not automatically create a prorated refund. Billing errors, duplicate charges, mandatory refund rights and more favorable existing commitments remain exceptions.</p>
    <p className="mt-2">After an approved full initial-purchase refund is confirmed, we stop renewal and update paid access without deleting your records. This policy does not cover payments clients make to businesses for services.</p>
    <p className="mt-2"><Link className="font-semibold underline" href="/support#subscription-refunds">Request a refund through support</Link>. Include your account email, charge date and invoice reference, not card details or passwords. <Link className="underline" href="/terms-of-service#subscription-refunds">Read the policy</Link>.</p>
  </section>;
}
