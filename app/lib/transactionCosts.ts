/** Separate card surcharges require a verified provider/card/jurisdiction eligibility path. */
export const CARD_SURCHARGE_AVAILABLE = false;
export const TRANSACTION_COST_GUIDANCE = 'You can absorb transaction costs or include operating costs in your agreed service price for all payment methods. A separate credit-card surcharge is unavailable until provider, card-network and legal eligibility are verified. Do not add a debit/prepaid surcharge or rename a card surcharge.';
export const SURCHARGE_REVIEW_MESSAGE = 'This agreement includes an unverified card surcharge. Review and remove it from an unsigned draft before collecting payment. Signed terms must remain unchanged; use a separately reviewed change order.';
export function hasUnverifiedCardSurcharge(items: unknown): boolean {
  return Array.isArray(items) && items.some(item => item && typeof item === 'object' && (
    item.id === 'fee-auto' || (typeof item.description === 'string' && /(?:processing fee\s*\(3\.9%\)|(?:optional )?client surcharge\s*\(3\.9%\))/i.test(item.description))
  ));
}
