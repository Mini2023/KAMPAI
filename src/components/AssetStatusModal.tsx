import { useEffect, useId, useMemo, useRef } from 'react';
import { CheckCircle2, FolderOpen, RefreshCw, Sparkles, X } from 'lucide-react';
import type { AssetEntry } from '../hooks/useAssetLoader';
import { soundEngine } from '../engine/audio';

export interface AssetStatusModalProps {
  open: boolean;
  onClose: () => void;
  entries: AssetEntry[];
  loadedCount: number;
  totalCount: number;
  isScanning: boolean;
  onRescan: () => void;
}

const ASSET_GROUPS: ReadonlyArray<{
  id: AssetEntry['group'];
  title: string;
  kanji: string;
  expectedCount: number;
}> = [
  { id: 'aoi', title: 'Aoi', kanji: '葵', expectedCount: 6 },
  { id: 'vexy', title: 'Vexy', kanji: '実験', expectedCount: 6 },
  { id: 'nyx', title: 'Nyx', kanji: '夜姫', expectedCount: 6 },
  { id: 'shared', title: 'Environment & Icon', kanji: '背景', expectedCount: 2 },
];

export function AssetStatusModal({
  open,
  onClose,
  entries,
  loadedCount,
  totalCount,
  isScanning,
  onRescan,
}: AssetStatusModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const doneBtnRef = useRef<HTMLButtonElement | null>(null);
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  openRef.current = open;
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      doneBtnRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (openRef.current) {
        onCloseRef.current();
      }
    };

    dialog.addEventListener('close', handleClose);

    // Safari fallback for closedby="any": require both press and release outside dialog bounds
    let removePointerListeners: (() => void) | undefined;
    if (
      typeof HTMLDialogElement !== 'undefined' &&
      !('closedBy' in HTMLDialogElement.prototype)
    ) {
      const isOutside = (event: PointerEvent): boolean => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };

      let pressedOutside = false;

      const handlePointerDown = (event: PointerEvent) => {
        pressedOutside = isOutside(event);
      };

      const handlePointerUp = (event: PointerEvent) => {
        if (pressedOutside && isOutside(event)) {
          dialog.close();
        }
        pressedOutside = false;
      };

      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
      removePointerListeners = () => {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      removePointerListeners?.();
    };
  }, []);

  const groupedEntries = useMemo(() => {
    return ASSET_GROUPS.map((group) => {
      const items = entries.filter((entry) => entry.group === group.id);
      const groupLoaded = items.filter((item) => item.loaded).length;
      return {
        ...group,
        items,
        groupLoaded,
      };
    });
  }, [entries]);

  const handleCloseClick = () => {
    soundEngine.playTap();
    dialogRef.current?.close();
  };

  const handleRescanClick = () => {
    soundEngine.playTap();
    onRescan();
  };

  const modeSummary =
    loadedCount === totalCount && totalCount > 0
      ? 'Full Custom Pack Active'
      : loadedCount > 0
        ? 'Hybrid Mode (Custom PNG + Built-in SVG)'
        : 'Built-in Anime SVG Art Active';

  return (
    <dialog
      ref={dialogRef}
      className="kampai-dialog asset-status-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-surface">
        <header className="dialog-header">
          <div className="dialog-title-group">
            <span className="dialog-jp-kicker" lang="ja">
              カスタムアート管理
            </span>
            <h1 id={titleId} className="dialog-title">
              Custom Art Pack
            </h1>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            onClick={handleCloseClick}
            aria-label="Close custom art status modal"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="asset-summary-card">
          <div className="asset-summary-top">
            <strong className="asset-count-text">
              {loadedCount} / {totalCount} Custom Art Loaded
            </strong>
            <span className="asset-mode-pill">{modeSummary}</span>
          </div>
          <progress
            className="asset-progress"
            value={loadedCount}
            max={Math.max(totalCount, 1)}
            aria-label={`${loadedCount} of ${totalCount} custom art files loaded`}
          />
          <p className="asset-drop-hint">
            <FolderOpen size={16} aria-hidden="true" />
            <span>
              Drop transparent PNGs into <code className="inline-code">public/assets/</code>{' '}
              matching the paths below, then hit <strong>Re-scan Art Folder</strong>. Missing
              sprites seamlessly fall back to built-in anime SVG art.
            </span>
          </p>
        </div>

        <div className="asset-groups-scroll">
          {groupedEntries.map((group) => (
            <section key={group.id} className="asset-group">
              <div className="asset-group-header">
                <h2 className="asset-group-title">
                  <span>{group.title}</span>
                  <span className="asset-group-kanji" lang="ja">
                    {group.kanji}
                  </span>
                </h2>
                <span className="asset-group-count">
                  {group.groupLoaded}/{group.items.length || group.expectedCount}
                </span>
              </div>
              <ul className="asset-checklist">
                {group.items.map((entry) => (
                  <li
                    key={entry.key}
                    className={`asset-row${entry.loaded ? ' is-loaded' : ' is-fallback'}`}
                  >
                    <div className="asset-row-meta">
                      <span className="asset-row-label">{entry.label}</span>
                      <code className="asset-row-path">public{entry.path}</code>
                    </div>
                    {entry.loaded ? (
                      <span className="asset-badge is-loaded">
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>Loaded</span>
                      </span>
                    ) : (
                      <span className="asset-badge is-fallback">
                        <Sparkles size={15} aria-hidden="true" />
                        <span>Using SVG Fallback</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="dialog-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleRescanClick}
            disabled={isScanning}
            aria-busy={isScanning}
          >
            <RefreshCw
              size={16}
              className={isScanning ? 'icon-spin' : undefined}
              aria-hidden="true"
            />
            <span>{isScanning ? 'Scanning…' : 'Re-scan Art Folder'}</span>
          </button>
          <button
            ref={doneBtnRef}
            type="button"
            className="btn-primary"
            onClick={handleCloseClick}
            autoFocus
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
