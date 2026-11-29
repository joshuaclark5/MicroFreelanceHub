type DraftInsert = Record<string, any> & { id: string; user_id: string };

// Storage failure is fail-closed: never send an insert without a retained identity.
export function pendingAgreementInsert(storage: Pick<Storage, 'getItem' | 'setItem'>, key: string, ownerId: string, fields: Record<string, any>): DraftInsert {
  const saved = storage.getItem(key);
  if (saved) {
    const pending = JSON.parse(saved);
    if (pending.user_id !== ownerId || typeof pending.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(pending.id)) {
      throw new Error('Pending agreement does not match this account');
    }
    if (fields._project_id) {
      if ((pending._project_id && pending._project_id !== fields._project_id) ||
          (pending._client_id && pending._client_id !== fields._client_id)) {
        throw new Error('Pending agreement project context changed');
      }
      // Upgrade an older retained request before sending it. An already-saved
      // unlinked legacy record is refused by the RPC, not silently relinked.
      pending._project_id = fields._project_id;
      pending._client_id = fields._client_id;
      storage.setItem(key, JSON.stringify(pending));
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
  if (payload._project_id || payload._client_id) {
    // Context is retained with the original payload. Recovery must confirm the
    // document AND its link, never merely find a standalone document by UUID.
    const { _project_id, _client_id, ...document } = payload;
    if (!_project_id || !_client_id) throw new Error('Incomplete project context');
    const result = await db.rpc('mfh_create_project_agreement', {
      p_document: document, p_project: _project_id, p_client: _client_id,
    });
    if (result.error) throw result.error;
    if (!result.data?.id) throw new Error('Project save was not confirmed');
    return result.data;
  }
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
