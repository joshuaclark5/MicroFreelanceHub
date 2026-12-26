'use client';

import { useEffect, useRef, useState } from 'react';
import { applyProjectView, parseSavedProjectView, savedProjectViewKey, serializeSavedProjectView, snapshotProjectView, type SavedProjectView } from './projectSavedView';

/** Device-only presentation preferences: never cache records or search text. */
export function ProjectSavedViewControls({ ownerId, verifyOwner }: {
  ownerId: string;
  verifyOwner: () => Promise<string>;
}) {
  const [saved, setSaved] = useState<SavedProjectView | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const read = () => {
      try { setSaved(parseSavedProjectView(window.localStorage.getItem(savedProjectViewKey(ownerId)))); }
      catch { setSaved(null); setMessage('Device storage is unavailable. Project controls still work.'); }
    };
    read();
    const changed = (event: StorageEvent) => {
      if (event.key === null || event.key === savedProjectViewKey(ownerId)) read();
    };
    window.addEventListener('storage', changed);
    return () => { mounted.current = false; window.removeEventListener('storage', changed); };
  }, [ownerId]);

  async function act(action: 'save' | 'apply' | 'forget') {
    if (busy) return;
    const startedUrl = window.location.href;
    setBusy(true); setMessage('');
    try {
      // Reuse the existing session guard; a switched account cannot use this view.
      if (await verifyOwner() !== ownerId) throw Error('Account changed');
      if (!mounted.current) return;
      if (window.location.href !== startedUrl) {
        setMessage('The list changed. Choose the saved-view action again.');
        return;
      }
      const key = savedProjectViewKey(ownerId);
      if (action === 'save') {
        const view = snapshotProjectView(new URL(window.location.href).searchParams);
        window.localStorage.setItem(key, serializeSavedProjectView(view));
        setSaved(view); setMessage('View saved on this device.');
      } else if (action === 'forget') {
        window.localStorage.removeItem(key);
        setSaved(null); setMessage('Saved view forgotten. Current controls are unchanged.');
      } else {
        // Read again so another tab's delete/update cannot apply stale preferences.
        const view = parseSavedProjectView(window.localStorage.getItem(key));
        setSaved(view);
        if (!view) { setMessage('No saved view is available on this device.'); return; }
        const url = new URL(window.location.href);
        url.search = applyProjectView(url.searchParams, view).toString();
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
        setMessage('Saved view applied. Search text is unchanged.');
      }
    } catch {
      setMessage('Unable to use the saved view. Check your session and device storage; project controls still work.');
    } finally { setBusy(false); }
  }

  return <div className="suite-saved-view">
    <div className="suite-toolbar">
      <button type="button" disabled={busy} onClick={() => void act('save')}>Save view on this device</button>
      <button type="button" disabled={busy || !saved} onClick={() => void act('apply')}>Apply saved view</button>
      <button type="button" disabled={busy || !saved} onClick={() => void act('forget')}>Forget saved view</button>
    </div>
    <p>Saved on this device for this account. Search text and record links are not saved.</p>
    <p role="status">{message}</p>
  </div>;
}
