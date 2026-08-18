"use client";

import { useEffect, useState } from "react";

interface PersistApi {
  hasHydrated: () => boolean;
  onFinishHydration: (cb: () => void) => () => void;
}

/**
 * Tracks whether a zustand `persist` store has finished reading its
 * localStorage snapshot. Must only run client-side (inside an effect) so
 * that server-side rendering / static prerendering never touches the
 * `persist` API, which is only meaningful in the browser.
 */
export function useHydrated(persistApi: PersistApi): boolean {
  // Intentionally start `false` on every render (server AND the client's
  // first render) so SSR/CSR output always matches - then flip to `true`
  // from an effect once the persist store confirms it read localStorage.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (persistApi.hasHydrated()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing from an external store (zustand persist), not derivable from props/state
      setHydrated(true);
      return;
    }
    const unsubscribe = persistApi.onFinishHydration(() => setHydrated(true));
    return unsubscribe;
  }, [persistApi]);

  return hydrated;
}
