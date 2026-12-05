import { NextResponse } from 'next/server';
import { hasUnverifiedCardSurcharge, SURCHARGE_REVIEW_MESSAGE } from '../../../lib/transactionCosts';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { agreementBalance } from '../../../lib/agreementPayment';
import { createHash } from 'node:crypto';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { AgreementCheckoutConflict, directAgreementEnabled, ownedDirectAgreementCheckout } from '../../../lib/server/directAgreementPayments';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16' as any,
});

// We need the Service Role Key to look up the freelancer's Stripe ID securely
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    // 1. Get SOW ID & Optional Amount from Frontend
    const { sowId } = await request.json();
    if (typeof sowId !== 'string' || !/^[0-9a-f-]{36}$/i.test(sowId)) {
      return NextResponse.json({ error: 'Invalid agreement' }, { status: 400 });
    }

    // Resolve the actor and document through recipient/owner RLS before provider access.
    const auth = createRouteHandlerClient({ cookies });
    const user = await auth.auth.getUser();
    if (user.error || !user.data.user) return NextResponse.json({ error: 'Sign in with the intended recipient account.' }, { status: 401 });
    const { data: sow, error: sowError } = await auth
      .from('sow_documents')
      .select('*')
      .eq('id', sowId)
      .single();

    if (sowError || !sow) {
      return NextResponse.json({ error: 'Contract not found' }, { status: 404 });
    }
    if (!sow.signed_by || !sow.provider_sign || sow.payment_type === 'none' || ['Cancelled', 'Canceled'].includes(sow.status)) {
      return NextResponse.json({ error: 'This agreement is not ready for payment.' }, { status: 409 });
    }
    if (sow.payment_received_cents === undefined) {
      return NextResponse.json({ error: 'Payment reconciliation is not available yet.' }, { status: 503 });
    }
    const balance = agreementBalance(sow);
    if (balance.due <= 0) return NextResponse.json({ error: 'This agreement is already paid.' }, { status: 409 });

    if (hasUnverifiedCardSurcharge(sow.line_items)) {
      return NextResponse.json({ error: SURCHARGE_REVIEW_MESSAGE }, { status: 409 });
    }

    // 3. Get Freelancer's Stripe Connected ID
    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_account_id')
      .eq('id', sow.user_id)
      .single();

    // STOP if the freelancer hasn't connected Stripe yet
    if (!profile?.stripe_account_id) {
       return NextResponse.json(
         { error: 'This freelancer has not set up payouts yet.' },
         { status: 400 }
       );
    }
    const merchant = await stripe.accounts.retrieve(profile.stripe_account_id);
    if (!merchant.charges_enabled || !merchant.payouts_enabled || merchant.capabilities?.card_payments !== 'active' || merchant.capabilities?.transfers !== 'active') {
      return NextResponse.json({ error: 'The agreement owner must finish payment setup before accepting payments.' }, { status: 409 });
    }

    // 4. Determine Mode & Price
    const isSubscription = sow.payment_type === 'monthly';

    // âš¡ MAGIC FIX: Use the specific amount from frontend if provided (for deposits/splits),
    // otherwise fallback to the full database price.
    const priceInCents = balance.due;
    const chargeAmount = priceInCents / 100;

    // 5. Construct the Session Config
    let sessionConfig: Stripe.Checkout.SessionCreateParams = {
      client_reference_id: sow.id,
      metadata: {
        purpose: 'agreement_payment', sow_id: sow.id, owner_id: sow.user_id,
        expected_amount_cents: String(priceInCents),
        document_version: String(sow.document_version),
      },
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: isSubscription ? `Retainer: ${sow.title}` : `Payment: ${sow.title}`,
            description: isSubscription
                ? `Monthly recurring payment for ${sow.client_name}`
                : `Payment of $${chargeAmount.toLocaleString()} for ${sow.client_name}`,
          },
          unit_amount: priceInCents,
          // ðŸ”„ THE MAGIC SWITCH: If monthly, add recurring interval
          ...(isSubscription && { recurring: { interval: 'month' } }),
        },
        quantity: 1,
      }],
      // Redirects
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/sow/${sowId}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/sow/${sowId}?payment=cancelled`,
    };

    // 6. Handle Fees & Transfers (Logic differs for Subscriptions vs Payments)
    if (isSubscription) {
      // ðŸ”„ SUBSCRIPTION MODE
      sessionConfig.mode = 'subscription';
      sessionConfig.subscription_data = {
        application_fee_percent: 1, // You get 1% of every monthly payment automatically ðŸ’¸
        transfer_data: {
          destination: profile.stripe_account_id,
        },
      };
    } else {
      // ðŸ’³ ONE-TIME PAYMENT MODE
      const platformFee = Math.round(priceInCents * 0.01);
      sessionConfig.mode = 'payment';
      sessionConfig.payment_intent_data = {
        application_fee_amount: platformFee, // You get 1% of the total once
        transfer_data: {
          destination: profile.stripe_account_id,
        },
      };
    }

    // Direct collection is rollout-gated until scoped webhook/config acceptance.
    // Preserve existing destination sessions and subscriptions; never migrate them.
    if (!isSubscription && directAgreementEnabled()) {
      const session = await ownedDirectAgreementCheckout(stripe, supabase, sow, merchant, sessionConfig);
      return NextResponse.json({ url: session.url });
    }

    // 7. Legacy destination checkout (unchanged until the verified rollout switch).
    const key = 'agreement-' + createHash('sha256').update(JSON.stringify({ sessionConfig, received: balance.received })).digest('hex');
    let session = await stripe.checkout.sessions.create(sessionConfig, { idempotencyKey: key });
    if (session.status === 'expired') {
      session = await stripe.checkout.sessions.create(sessionConfig, { idempotencyKey: `${key}-${session.id}` });
    }
    if (session.status === 'complete' || !session.url) {
      return NextResponse.json({ error: 'This payment is being reconciled. Refresh the agreement shortly.' }, { status: 409 });
    }

    return NextResponse.json({ url: session.url });

  } catch (err: any) {
    if (err instanceof AgreementCheckoutConflict) return NextResponse.json({ error: err.message }, { status: 409 });
    console.warn('agreement_checkout_unavailable');
    return NextResponse.json({ error: 'Unable to start payment. Please try again or contact the agreement owner.' }, { status: 500 });
  }
}
