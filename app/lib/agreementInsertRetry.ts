type DraftInsert = Record<string, any> & { id: string; user_id: string };

// Storage failure is fail-closed: never send an insert without a retained identity.
export function pendingAgreementInsert(storage: Pick<Storage, 'getItem' | 'setItem'>, key: string, ownerId: string, fields: Record<string, any>): DraftInsert {
  const saved = storage.getItem(key);
  if (saved) {
    const pending = JSON.parse(saved);
    if (pending.user_id !== ownerId || typeof pending.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(pending.id)) {
      throw new Error('Pending agreement does not match this account');
    }
    return pending;
  }
  const pending = { ...fields, id: crypto.randomUUID(), user_id: ownerId };
  storage.setItem(key, JSON.stringify(pending));
  return pending;
}

// RLS remains authoritative. No upsert and no update on conflict: saved/signed
// records must never be overwritten by a replay of an earlier creation request.
export async function confirmAgreementInsert(db: any, payload: DraftInsert, allowNew = true): Promise<any> {
  const lookup = () => db.from('sow_documents').select('*').eq('id', payload.id).eq('user_id', payload.user_id).maybeSingle();
  const previous = await lookup();
  if (previous.error) throw previous.error;
  if (previous.data) return previous.data;
  if (!allowNew) throw { code: '23514', message: 'Free includes three currently saved agreements.' };
  let failure: any;
  try {
    const result = await db.from('sow_documents').insert(payload).select().single();
    if (!result.error && result.data) return result.data;
    failure = result.error || new Error('Insert response was not confirmed');
  } catch (error) { failure = error; }
  // Even a transport error can follow a committed insert. Resolve by owner+ID.
  const recovered = await lookup();
  if (!recovered.error && recovered.data) return recovered.data;
  throw failure;
}
