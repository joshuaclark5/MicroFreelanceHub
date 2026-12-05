import 'server-only';
import { validateAgreementReceipt } from '../agreementPayment';

export class AgreementCheckoutConflict extends Error {}
const operationPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function directAgreementEnabled() {
  const mode = process.env.MFH_DIRECT_AGREEMENT_PAYMENTS;
  if (!mode) return false; // Pre-rollout legacy configuration only.
  if (mode !== 'enabled' || !process.env.STRIPE_CONNECT_WEBHOOK_SECRET) {
    throw new AgreementCheckoutConflict('New project payments are temporarily paused. Existing payment confirmations remain available.');
  }
  return true;
}

async function rpc(db: any, name: string, args: Record<string, unknown>) {
  const result = await db.rpc(name, args);
  if (result.error || !result.data) throw new Error('Agreement checkout custody unavailable');
  return result.data;
}

function verifySession(session: any, attempt: any) {
  const m = session.metadata || {};
  if (session.livemode !== attempt.livemode || session.client_reference_id !== attempt.sow_id ||
      m.purpose !== 'agreement_payment' || m.payment_scope !== 'direct_v1' ||
      m.checkout_operation !== attempt.operation_id || m.merchant_account !== attempt.merchant_account ||
      m.sow_id !== attempt.sow_id || m.owner_id !== attempt.owner_id ||
      m.document_version !== String(attempt.document_version) ||
      m.expected_amount_cents !== String(attempt.amount_cents) ||
      session.amount_total !== attempt.amount_cents || session.currency !== attempt.currency ||
      (attempt.session_id && session.id !== attempt.session_id)) throw new Error('Agreement checkout scope mismatch');
}

// Only new checkout attempts use direct charges. Existing sessions/subscriptions
// retain their original platform destination-charge scope and are never migrated.
export async function ownedDirectAgreementCheckout(stripe: any, db: any, document: any, merchant: any, config: any) {
  const live = process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_') === true;
  // OAuth Standard merchants pay their own processor fees. Custom accounts are
  // permitted only in our isolated TEST proof, not silently adopted in production.
  if (merchant.type !== 'standard' && (live || merchant.controller?.fees?.payer !== 'application_custom')) {
    throw new AgreementCheckoutConflict('This payment account needs a supported collection setup. Contact support.');
  }
  if (merchant.controller?.fees?.payer && !['account', 'application_custom'].includes(merchant.controller.fees.payer)) {
    throw new AgreementCheckoutConflict('Processing-fee responsibility needs review before collecting payment.');
  }
  if (config.mode !== 'payment' || document.payment_type === 'monthly') throw new AgreementCheckoutConflict('Recurring agreements keep their existing payment setup.');
  const request = JSON.parse(JSON.stringify(config));
  if (request.payment_intent_data) delete request.payment_intent_data.transfer_data;
  if (request.subscription_data) delete request.subscription_data.transfer_data;
  const args = { p_sow: document.id, p_owner: document.user_id, p_merchant: merchant.id,
    p_version: document.document_version, p_received: document.payment_received_cents,
    p_amount: Number(config.metadata.expected_amount_cents), p_currency: 'usd', p_live: live, p_request: request };
  let attempt = await rpc(db, 'mfh_agreement_checkout_attempt', args);
  for (let pass = 0; pass < 2; pass++) {
    const scope = { stripeAccount: attempt.merchant_account };
    let session: any = null;
    if (attempt.session_id) {
      session = await stripe.checkout.sessions.retrieve(attempt.session_id, scope);
      verifySession(session, attempt);
      if (session.status === 'expired') {
        attempt = await rpc(db, 'mfh_agreement_checkout_attempt', { ...args, p_expired_operation: attempt.operation_id });
        continue;
      }
      if (session.status === 'complete') throw new AgreementCheckoutConflict('This payment is being reconciled. Refresh the agreement shortly.');
    }
    if (!attempt.matches) throw new AgreementCheckoutConflict('A different payment checkout is already open. Finish it or wait for it to expire.');
    if (!session) {
      const age = Date.now() - Date.parse(attempt.created_at);
      if (!Number.isFinite(age) || age < -60000 || age > 23 * 3600000) {
        throw new AgreementCheckoutConflict('This payment attempt needs reconciliation before another can start. Contact support.');
      }
      const metadata = { ...attempt.request.metadata, payment_scope: 'direct_v1',
        checkout_operation: attempt.operation_id, merchant_account: attempt.merchant_account };
      const params = { ...attempt.request, metadata,
        expires_at: Math.floor(Date.parse(attempt.created_at) / 1000) + 3600,
        ...(attempt.request.payment_intent_data ? { payment_intent_data: { ...attempt.request.payment_intent_data, metadata } } : {}),
        ...(attempt.request.subscription_data ? { subscription_data: { ...attempt.request.subscription_data, metadata } } : {}),
      };
      session = await stripe.checkout.sessions.create(params, { ...scope, idempotencyKey: `mfh-agreement-${attempt.operation_id}` });
      verifySession(session, attempt);
      await rpc(db, 'mfh_agreement_checkout_record', { p_operation: attempt.operation_id, p_session: session.id, p_merchant: attempt.merchant_account });
    }
    if (session.status !== 'open' || !session.url) throw new AgreementCheckoutConflict('This payment is being reconciled. Refresh the agreement shortly.');
    return session;
  }
  throw new AgreementCheckoutConflict('Checkout changed while loading. Please retry.');
}

export async function retrieveAgreementSession(stripe: any, db: any, sessionId: string, sowId: string) {
  try {
    const legacy = await stripe.checkout.sessions.retrieve(sessionId);
    if (legacy.metadata?.payment_scope || legacy.metadata?.checkout_operation) throw new Error('Unexpected platform checkout scope');
    return { session: legacy, account: null };
  } catch (error: any) {
    // Do not fall back after network/auth/provider errors or malformed platform sessions.
    if (error.code !== 'resource_missing') throw error;
  }
  const { data: attempt, error } = await db.from('agreement_checkout_attempts').select('*').eq('session_id', sessionId).eq('sow_id', sowId).maybeSingle();
  if (error || !attempt) throw new Error('Agreement checkout unknown');
  const session = await stripe.checkout.sessions.retrieve(sessionId, { stripeAccount: attempt.merchant_account });
  verifySession(session, attempt);
  return { session, account: attempt.merchant_account };
}

export async function recordDirectAgreementPayment(stripe: any, db: any, observed: any, document: any, account: string | null) {
  const operation = observed.metadata?.checkout_operation;
  if (!account || !operationPattern.test(operation || '') || observed.metadata?.payment_scope !== 'direct_v1') throw new Error('Direct receipt scope required');
  const { data: attempt, error } = await db.from('agreement_checkout_attempts').select('*').eq('operation_id', operation).maybeSingle();
  if (error || !attempt || attempt.sow_id !== document.id || attempt.owner_id !== document.user_id ||
      attempt.merchant_account !== account || attempt.expired_at) throw new Error('Direct receipt custody mismatch');
  // Authoritative account-scoped read. Event bodies never decide paid state alone.
  const session = await stripe.checkout.sessions.retrieve(observed.id, { stripeAccount: account });
  verifySession(session, attempt);
  const live = process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_') === true;
  if (session.livemode !== live) throw new Error('Payment environment mismatch');
  const amount = validateAgreementReceipt(session, document);
  const result = await db.rpc('record_direct_agreement_payment', { p_operation: operation, p_session: session.id,
    p_merchant: account, p_amount: amount, p_currency: session.currency, p_live: live });
  if (result.error) throw new Error('Direct payment confirmation unavailable');
}
