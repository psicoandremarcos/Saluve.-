import { useCallback, useEffect, useRef, useState } from 'react';
import type { PetLocalPrefs, PetWorldConfig } from '../lib/petWorldTypes';
import { getPetWorldState, savePetWorldState } from '../lib/firestoreService';

type PrefsUpdater = (updater: (previous: PetLocalPrefs) => PetLocalPrefs) => void;
type PendingSnapshot = { prefs: PetLocalPrefs; basePrefs?: PetLocalPrefs; updatedAt: number };

function queueKey(ownerUid: string, patientId: string, species: string) {
  return `saluve:pet-world-pending:${ownerUid}:${patientId}:${species}`;
}

function mergePrefs(config: PetWorldConfig, value: unknown): PetLocalPrefs {
  const incoming = value && typeof value === 'object' ? (value as Partial<PetLocalPrefs>) : {};
  const care = incoming.care && typeof incoming.care === 'object' ? incoming.care : {};
  return {
    ...config.defaultPrefs,
    ...incoming,
    care: { ...config.defaultPrefs.care, ...care },
    discoveredZones: Array.isArray(incoming.discoveredZones)
      ? incoming.discoveredZones
      : [...config.defaultPrefs.discoveredZones],
  } as PetLocalPrefs;
}

function readPending(key: string): PendingSnapshot | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingSnapshot;
    if (!parsed || !parsed.prefs || typeof parsed.updatedAt !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Cloud-first preferences with a local compatibility copy and an explicit
 * retry queue. Local changes are never discarded when Firestore is offline.
 */
export function usePetWorldPrefs(
  ownerUid: string,
  patientId: string,
  config: PetWorldConfig,
  onCalmModeChange?: (calm: boolean) => void
): { prefs: PetLocalPrefs; updatePrefs: PrefsUpdater; syncStatus: 'loading' | 'synced' | 'pending' | 'offline' } {
  if (config.species !== 'fox' && config.species !== 'rabbit') {
    throw new Error('Pet world cloud preferences are available only for Fox and Rabbit.');
  }
  const worldSpecies = config.species;
  const [prefs, setPrefs] = useState<PetLocalPrefs>(() => config.loadPrefs(ownerUid, patientId));
  const [syncStatus, setSyncStatus] = useState<'loading' | 'synced' | 'pending' | 'offline'>('loading');
  const prefsRef = useRef(prefs);
  const baselineRef = useRef<PetLocalPrefs>(prefs);
  const dirtyRef = useRef(false);
  const hydratedRef = useRef(false);
  const revisionRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const calmCallbackRef = useRef(onCalmModeChange);
  const key = queueKey(ownerUid, patientId, worldSpecies);

  useEffect(() => { calmCallbackRef.current = onCalmModeChange; }, [onCalmModeChange]);

  const syncNow = useCallback(async () => {
    if (!ownerUid || !patientId || !dirtyRef.current || !hydratedRef.current) return;
    const revision = revisionRef.current;
    const snapshot = prefsRef.current;
    const baseSnapshot = baselineRef.current;
    setSyncStatus(navigator.onLine ? 'pending' : 'offline');
    try {
      const saved = await savePetWorldState(ownerUid, patientId, worldSpecies, snapshot, baseSnapshot);
      baselineRef.current = saved;
      if (revision === revisionRef.current) {
        prefsRef.current = saved;
        setPrefs(saved);
        config.savePrefs(ownerUid, patientId, saved);
        dirtyRef.current = false;
        try { window.localStorage.removeItem(key); } catch { /* storage may be unavailable */ }
        setSyncStatus('synced');
      } else {
        try {
          window.localStorage.setItem(key, JSON.stringify({
            prefs: prefsRef.current,
            basePrefs: saved,
            updatedAt: Date.now(),
          }));
        } catch { /* keep the latest in-memory snapshot */ }
        setSyncStatus('pending');
      }
    } catch {
      setSyncStatus(navigator.onLine ? 'pending' : 'offline');
      // Keep the last complete snapshot in local storage for the next retry.
    }
  }, [ownerUid, patientId, config, key]);

  const scheduleSync = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => { void syncNow(); }, 900);
  }, [syncNow]);

  const updatePrefs = useCallback<PrefsUpdater>((updater) => {
    const previous = prefsRef.current;
    const next = updater(previous);
    prefsRef.current = next;
    dirtyRef.current = true;
    revisionRef.current += 1;
    setPrefs(next);
    try {
      config.savePrefs(ownerUid, patientId, next);
      window.localStorage.setItem(key, JSON.stringify({ prefs: next, basePrefs: baselineRef.current, updatedAt: Date.now() }));
    } catch {
      // Firestore retry remains available even if browser storage is full.
    }
    if (next.calmMode !== previous.calmMode) calmCallbackRef.current?.(next.calmMode);
  }, [config, ownerUid, patientId, key]);

  useEffect(() => {
    let active = true;
    hydratedRef.current = false;
    dirtyRef.current = false;
    setSyncStatus('loading');
    const localPrefs = config.loadPrefs(ownerUid, patientId);
    const pending = readPending(key);
    const initialPrefs = pending ? mergePrefs(config, pending.prefs) : localPrefs;
    prefsRef.current = initialPrefs;
    baselineRef.current = pending
      ? mergePrefs(config, pending.basePrefs ?? config.defaultPrefs)
      : localPrefs;
    setPrefs(initialPrefs);

    void (async () => {
      try {
        const cloud = await getPetWorldState(ownerUid, patientId, worldSpecies);
        if (!active) return;
        if (dirtyRef.current) {
          hydratedRef.current = true;
          setSyncStatus('pending');
          scheduleSync();
          calmCallbackRef.current?.(prefsRef.current.calmMode);
          return;
        }
        if (pending) {
          const recovered = mergePrefs(config, pending.prefs);
          baselineRef.current = mergePrefs(config, pending.basePrefs ?? config.defaultPrefs);
          prefsRef.current = recovered;
          revisionRef.current += 1;
          dirtyRef.current = true;
          setPrefs(recovered);
          hydratedRef.current = true;
          setSyncStatus('pending');
          scheduleSync();
        } else if (cloud) {
          const remote = mergePrefs(config, cloud.prefs);
          baselineRef.current = remote;
          prefsRef.current = remote;
          setPrefs(remote);
          config.savePrefs(ownerUid, patientId, remote);
          hydratedRef.current = true;
          setSyncStatus('synced');
        } else {
          // First cloud save migrates the existing per-species localStorage data.
          baselineRef.current = localPrefs;
          prefsRef.current = localPrefs;
          setPrefs(localPrefs);
          revisionRef.current += 1;
          dirtyRef.current = true;
          hydratedRef.current = true;
          setSyncStatus('pending');
          scheduleSync();
        }
        calmCallbackRef.current?.(prefsRef.current.calmMode);
      } catch {
        if (!active) return;
        // A failed read is not treated as an empty cloud document: never overwrite
        // unknown remote data. Only a previously queued local snapshot may retry.
        if (pending) {
          const recovered = mergePrefs(config, pending.prefs);
          baselineRef.current = mergePrefs(config, pending.basePrefs ?? config.defaultPrefs);
          prefsRef.current = recovered;
          setPrefs(recovered);
          dirtyRef.current = true;
          hydratedRef.current = true;
          setSyncStatus('offline');
          if (navigator.onLine) scheduleSync();
        } else {
          baselineRef.current = localPrefs;
          prefsRef.current = localPrefs;
          setPrefs(localPrefs);
          hydratedRef.current = true;
          setSyncStatus('offline');
        }
      }
    })();

    return () => {
      active = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [ownerUid, patientId, config, key, scheduleSync]);

  useEffect(() => {
    if (!hydratedRef.current || !dirtyRef.current) return;
    try {
      config.savePrefs(ownerUid, patientId, prefs);
      window.localStorage.setItem(key, JSON.stringify({ prefs, basePrefs: baselineRef.current, updatedAt: Date.now() }));
    } catch {
      // Keep in-memory state; a later successful network save will clear the queue.
    }
    scheduleSync();
  }, [prefs, config, ownerUid, patientId, key, scheduleSync]);

  useEffect(() => {
    let active = true;
    const retry = async () => {
      if (dirtyRef.current) {
        scheduleSync();
        return;
      }
      try {
        const cloud = await getPetWorldState(ownerUid, patientId, worldSpecies);
        if (!active || dirtyRef.current) {
          if (active && dirtyRef.current) scheduleSync();
          return;
        }
        if (cloud) {
          const remote = mergePrefs(config, cloud.prefs);
          baselineRef.current = remote;
          prefsRef.current = remote;
          setPrefs(remote);
          config.savePrefs(ownerUid, patientId, remote);
          setSyncStatus('synced');
        } else {
          // A previous offline read may have hidden an empty cloud document.
          // Re-read first, then safely migrate the existing local preferences.
          const local = config.loadPrefs(ownerUid, patientId);
          baselineRef.current = local;
          prefsRef.current = local;
          revisionRef.current += 1;
          dirtyRef.current = true;
          setPrefs(local);
          setSyncStatus('pending');
          scheduleSync();
        }
      } catch {
        if (active) setSyncStatus('offline');
      }
    };
    window.addEventListener('online', retry);
    return () => {
      active = false;
      window.removeEventListener('online', retry);
    };
  }, [ownerUid, patientId, config, scheduleSync]);

  return { prefs, updatePrefs, syncStatus };
}
