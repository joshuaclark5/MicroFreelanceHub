import { confirmAgreementInsert } from './agreementInsertRetry';

// Bind anonymous luggage on its first authenticated import, before any request.
// Retain the original v2 identity and never rewrite an existing saved agreement.
export async function importPendingAgreement(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, db: any, ownerId: string) {
  const raw = storage.getItem('pendingSOW');
  if (!raw) return;
  const sowData = JSON.parse(raw);
  if (sowData.import_owner && sowData.import_owner !== ownerId) throw new Error('This pending draft belongs to another account. Sign in to that account to recover it.');
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (sowData.import_id && !uuid.test(sowData.import_id)) throw new Error('The pending draft identity is invalid. Your draft remains in this browser.');
  sowData.import_id = sowData.import_id || (sowData.version === 2 && uuid.test(sowData.id) ? sowData.id : crypto.randomUUID());
  sowData.import_owner = ownerId;
  const retained = JSON.stringify(sowData);
  storage.setItem('pendingSOW', retained);
  const isVersionTwo = sowData.version === 2 && typeof sowData.id === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sowData.id) &&
      Number.isFinite(sowData.price) && sowData.price >= 0;

  // Calculate totals for recovery
  let grandTotal = 0;
  if (sowData.line_items && sowData.line_items.length > 0) {
     grandTotal = sowData.line_items.reduce((acc: any, item: any) => acc + (item.quantity * item.amount), 0);
     const taxRate = parseFloat(sowData.tax_rate) || 0;
     if (taxRate > 0) {
         grandTotal = grandTotal + (grandTotal * (taxRate/100));
     }
  }

  const payload = {
      ...(isVersionTwo ? {
          client_data: { name: sowData.client_name, email: sowData.client_data?.email || '' },
          due_date: sowData.due_date || null,
          dunning_enabled: sowData.dunning_enabled === true,
      } : {}),
      id: sowData.import_id,
      user_id: ownerId,
      client_name: sowData.client_name,
      title: sowData.title,
      price: isVersionTwo ? sowData.price : grandTotal > 0 ? grandTotal : 0,
      line_items: sowData.line_items,
      deliverables: sowData.deliverables,
      status: 'Draft',
      payment_type: sowData.payment_type || 'one_time',
      payment_schedule_structured: isVersionTwo ? sowData.payment_schedule_structured : {
          depositAmount: sowData.deposit_amount || 0,
          type: sowData.deposit_amount ? 'fixed' : 'none'
      }
  };


  const result = await confirmAgreementInsert(db, payload);
  // Do not discard a newer draft saved while this request was in flight.
  if (storage.getItem('pendingSOW') === retained) storage.removeItem('pendingSOW');
  return result;
}
