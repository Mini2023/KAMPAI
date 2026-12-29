import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BartenderId, BartenderPose } from '../types/game';

export interface AssetEntry {
  key: string;
  label: string;
  group: 'aoi' | 'vexy' | 'nyx' | 'shared';
  path: string;
  loaded: boolean;
}

export interface UseAssetLoaderResult {
  getSpriteUrl(bartenderId: BartenderId, pose: BartenderPose): string | null;
  barBgUrl: string | null;
  appIconUrl: string | null;
  entries: AssetEntry[];
  loadedCount: number;
  totalCount: number;
  isScanning: boolean;
  rescan: () => void;
}

interface AssetDefinition {
  key: string;
  label: string;
  group: 'aoi' | 'vexy' | 'nyx' | 'shared';
  path: string;
}

const BARTENDER_META: ReadonlyArray<{ id: BartenderId; name: string }> = [
  { id: 'aoi', name: 'Aoi' },
  { id: 'vexy', name: 'Vexy' },
  { id: 'nyx', name: 'Nyx' },
];

const POSE_META: ReadonlyArray<{ pose: BartenderPose; label: string }> = [
  { pose: 'idle', label: 'Idle' },
  { pose: 'mixing', label: 'Mixing' },
  { pose: 'serve_3star', label: 'Serve 3★' },
  { pose: 'serve_4star', label: 'Serve 4★' },
  { pose: 'serve_5star', label: 'Serve 5★' },
  { pose: 'refused', label: 'Refused' },
];

const ASSET_DEFINITIONS: ReadonlyArray<AssetDefinition> = [
  ...BARTENDER_META.flatMap((bartender) =>
    POSE_META.map((item) => ({
      key: `${bartender.id}:${item.pose}`,
      label: `${bartender.name} — ${item.label}`,
      group: bartender.id,
      path: `/assets/bartenders/${bartender.id}/${item.pose}.png`,
    })),
  ),
  {
    key: 'shared:bg_bar',
    label: 'Midnight Bar Background',
    group: 'shared',
    path: '/assets/bg_bar.png',
  },
  {
    key: 'shared:app_icon',
    label: 'PWA Home Screen Icon',
    group: 'shared',
    path: '/assets/app_icon.png',
  },
];

// Keep preloaded Image objects alive so switching poses during gameplay is instant
const PRELOAD_CACHE = new Map<string, HTMLImageElement>();

function probeImage(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(false);
      return;
    }

    const img = new Image();
    img.decoding = 'async';

    const finalize = (ok: boolean) => {
      img.onload = null;
      img.onerror = null;
      if (ok) {
        PRELOAD_CACHE.set(url, img);
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
      }
      resolve(ok);
    };

    img.onload = () => finalize(img.naturalWidth > 0 && img.naturalHeight > 0);
    img.onerror = () => finalize(false);
    img.src = url;
  });
}

export function useAssetLoader(): UseAssetLoaderResult {
  const [scanNonce, setScanNonce] = useState<number>(0);
  const [isScanning, setIsScanning] = useState<boolean>(true);
  const [loadedMap, setLoadedMap] = useState<Record<string, string>>({});
  const activeScanRef = useRef<number>(0);

  useEffect(() => {
    const currentScanId = ++activeScanRef.current;
    let cancelled = false;
    const cacheQuery = scanNonce > 0 ? `?v=${Date.now()}-${scanNonce}` : '';

    setIsScanning(true);

    void Promise.all(
      ASSET_DEFINITIONS.map(async (def) => {
        const resolvedUrl = `${def.path}${cacheQuery}`;
        const ok = await probeImage(resolvedUrl);
        return { key: def.key, ok, url: resolvedUrl };
      }),
    ).then((results) => {
      if (cancelled || activeScanRef.current !== currentScanId) {
        return;
      }

      const nextLoaded: Record<string, string> = {};
      for (const result of results) {
        if (result.ok) {
          nextLoaded[result.key] = result.url;
        }
      }

      setLoadedMap(nextLoaded);
      setIsScanning(false);
    });

    return () => {
      cancelled = true;
    };
  }, [scanNonce]);

  const rescan = useCallback(() => {
    setScanNonce((prev) => prev + 1);
  }, []);

  const getSpriteUrl = useCallback(
    (bartenderId: BartenderId, pose: BartenderPose): string | null => {
      return loadedMap[`${bartenderId}:${pose}`] ?? null;
    },
    [loadedMap],
  );

  const entries: AssetEntry[] = useMemo(
    () =>
      ASSET_DEFINITIONS.map((def) => ({
        key: def.key,
        label: def.label,
        group: def.group,
        path: def.path,
        loaded: Boolean(loadedMap[def.key]),
      })),
    [loadedMap],
  );

  const loadedCount = useMemo(
    () => entries.reduce((sum, entry) => sum + (entry.loaded ? 1 : 0), 0),
    [entries],
  );

  return {
    getSpriteUrl,
    barBgUrl: loadedMap['shared:bg_bar'] ?? null,
    appIconUrl: loadedMap['shared:app_icon'] ?? null,
    entries,
    loadedCount,
    totalCount: ASSET_DEFINITIONS.length,
    isScanning,
    rescan,
  };
}
