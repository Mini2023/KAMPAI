import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import type { AgeMode, ShoppingVibe } from '../types/game';
import { formatShoppingListAsText, generateShoppingList } from '../engine/shoppingList';
import { soundEngine } from '../engine/audio';

export interface ShoppingListModalProps {
  open: boolean;
  initialAgeMode: AgeMode;
  initialGroupSize: number;
  onClose: () => void;
  onApplyToTable: (ageMode: AgeMode, drinkIds: string[]) => void;
}

const VIBE_OPTIONS: ReadonlyArray<{
  id: ShoppingVibe;
  label: string;
  emoji: string;
}> = [
  { id: 'balanced', label: 'Smooth', emoji: '🍸' },
  { id: 'budget', label: 'Budget', emoji: '💸' },
  { id: 'alchemy', label: 'Chaos Lab', emoji: '🧪' },
  { id: 'ruthless', label: 'Ruthless', emoji: '🔥' },
];

export function ShoppingListModal({
  open,
  initialAgeMode,
  initialGroupSize,
  onClose,
  onApplyToTable,
}: ShoppingListModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  const [ageMode, setAgeMode] = useState<AgeMode>(initialAgeMode);
  const [groupSize, setGroupSize] = useState<number>(Math.max(2, initialGroupSize));
  const [vibe, setVibe] = useState<ShoppingVibe>('balanced');
  const [variantIndex, setVariantIndex] = useState<number>(0);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<boolean>(false);

  // Sync defaults when modal opens
  useEffect(() => {
    if (open) {
      setAgeMode(initialAgeMode);
      setGroupSize(Math.max(2, Math.min(16, initialGroupSize)));
      setCopied(false);
    }
  }, [open, initialAgeMode, initialGroupSize]);

  // Native <dialog> open/close + Safari closedby fallback (Modern Web Guidance)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (open) onClose();
    };

    dialog.addEventListener('close', handleClose);

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => {
        dialog.removeEventListener('close', handleClose);
      };
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [open, onClose]);

  const plan = useMemo(
    () =>
      generateShoppingList({
        ageMode,
        vibe,
        groupSize,
        variantIndex,
      }),
    [ageMode, vibe, groupSize, variantIndex],
  );

  // Reset cart checkmarks whenever the generated plan template changes
  useEffect(() => {
    setCheckedIds({});
    setCopied(false);
  }, [plan.id]);

  const checkedCount = plan.items.reduce(
    (sum, item) => sum + (checkedIds[item.drink.id] ? 1 : 0),
    0,
  );

  const toggleItem = (drinkId: string) => {
    soundEngine.playTap();
    setCheckedIds((prev) => ({ ...prev, [drinkId]: !prev[drinkId] }));
  };

  const handleAgeSwitch = (next: AgeMode) => {
    soundEngine.playTap();
    setAgeMode(next);
    setVariantIndex(0);
  };

  const handleVibeSelect = (nextVibe: ShoppingVibe) => {
    soundEngine.playTap();
    setVibe(nextVibe);
    setVariantIndex(0);
  };

  const handleShuffle = () => {
    soundEngine.playIceClink();
    setVariantIndex((prev) => prev + 1);
  };

  const handleCopy = async () => {
    soundEngine.playTap();
    const text = formatShoppingListAsText(plan);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Ignore clipboard permission errors cleanly
    }
  };

  const handleApply = () => {
    soundEngine.playCheers();
    const drinkIds = plan.items.map((item) => item.drink.id);
    onApplyToTable(ageMode, drinkIds);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="kampai-dialog shopping-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-surface">
        <header className="dialog-header">
          <div className="dialog-title-group">
            <span className="dialog-jp-kicker" lang="ja">
              買出しリスト · STORE RUN
            </span>
            <h1 id={titleId} className="dialog-title">
              Store Shopping List
            </h1>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            aria-label="Close shopping list"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* Controls: Row 1 = Age Mode (full width), Row 2 = Group Size + Shuffle */}
        <div className="shop-controls-stack">
          <div className="age-pill-switch is-compact" role="group" aria-label="Shopping age mode">
            <button
              type="button"
              className={`age-pill-btn${ageMode === '16+' ? ' is-active' : ''}`}
              aria-pressed={ageMode === '16+'}
              onClick={() => handleAgeSwitch('16+')}
            >
              16+ Beer &amp; Wine
            </button>
            <button
              type="button"
              className={`age-pill-btn${ageMode === '18+' ? ' is-active' : ''}`}
              aria-pressed={ageMode === '18+'}
              onClick={() => handleAgeSwitch('18+')}
            >
              18+ Full Bar
            </button>
          </div>

          <div className="shop-subcontrols-row">
            <div className="shop-group-stepper" aria-label="Group size">
              <button
                type="button"
                className="stepper-mini-btn"
                aria-label="Decrease group size"
                disabled={groupSize <= 2}
                onClick={() => {
                  soundEngine.playTap();
                  setGroupSize((n) => Math.max(2, n - 1));
                }}
              >
                <Minus size={14} aria-hidden="true" />
              </button>
              <span className="shop-group-value">{groupSize} friends</span>
              <button
                type="button"
                className="stepper-mini-btn"
                aria-label="Increase group size"
                disabled={groupSize >= 16}
                onClick={() => {
                  soundEngine.playTap();
                  setGroupSize((n) => Math.min(16, n + 1));
                }}
              >
                <Plus size={14} aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              className="shop-shuffle-btn"
              onClick={handleShuffle}
              aria-label="Shuffle shopping recommendation"
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>Shuffle Ideas</span>
            </button>
          </div>

          <div className="shop-vibe-chips" role="group" aria-label="Shopping vibe">
            {VIBE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`shop-vibe-chip${vibe === opt.id ? ' is-active' : ''}`}
                aria-pressed={vibe === opt.id}
                onClick={() => handleVibeSelect(opt.id)}
              >
                <span aria-hidden="true">{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Plan Summary Banner */}
        <div className="shop-plan-banner">
          <div className="shop-plan-top">
            <h2 className="shop-plan-title">{plan.title}</h2>
            <span className="shop-plan-kanji" lang="ja">
              {plan.kanji}
            </span>
          </div>
          <p className="shop-plan-sub">{plan.subtitle}</p>
          <div className="shop-plan-meta">
            <span className="shop-meta-pill">{plan.budgetHint}</span>
            <span className="shop-meta-pill is-cart">
              <ShoppingBag size={12} aria-hidden="true" />
              {checkedCount}/{plan.items.length} in cart
            </span>
          </div>
        </div>

        {/* Tap-to-Check Supermarket List */}
        <ul className="shop-checklist" aria-label="Recommended store items">
          {plan.items.map((item) => {
            const isChecked = Boolean(checkedIds[item.drink.id]);
            return (
              <li key={item.drink.id}>
                <button
                  type="button"
                  className={`shop-item-btn${isChecked ? ' is-checked' : ''}`}
                  aria-pressed={isChecked}
                  onClick={() => toggleItem(item.drink.id)}
                >
                  <span className="shop-check-box" aria-hidden="true">
                    {isChecked && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span className="shop-item-emoji" aria-hidden="true">
                    {item.drink.emoji}
                  </span>
                  <span className="shop-item-body">
                    <span className="shop-item-head">
                      <span className="shop-item-name">{item.drink.name}</span>
                      <span className="shop-item-aisle">{item.aisleHint}</span>
                    </span>
                    <span className="shop-item-qty">{item.quantityLabel}</span>
                    <span className="shop-item-reason">{item.reason}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Hydration Note */}
        <p className="shop-hydration-note">
          <span aria-hidden="true">💧</span>
          <span>{plan.hydrationTip}</span>
        </p>

        {/* Mixes Unlocked Preview */}
        <div className="shop-unlocks-box">
          <p className="shop-unlocks-heading">
            <Sparkles size={13} aria-hidden="true" />
            <span>Mixes Your Bartender Unlocks</span>
          </p>
          <div className="shop-unlocks-grid">
            {plan.unlockedMixes.map((mix) => (
              <div key={mix.name} className="shop-unlock-chip">
                <div className="shop-unlock-top">
                  <span className="shop-unlock-name">{mix.name}</span>
                  <span className="shop-unlock-tag">{mix.vibeTag}</span>
                </div>
                <span className="shop-unlock-ing">{mix.ingredientsText}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions: Copy for Group Chat + One-Tap Apply to Table */}
        <div className="shop-dialog-actions">
          <button
            type="button"
            className="btn-secondary shop-copy-btn"
            onClick={() => void handleCopy()}
          >
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            <span>{copied ? 'Copied!' : 'Copy List'}</span>
          </button>

          <button
            type="button"
            className="btn-primary shop-apply-btn"
            onClick={handleApply}
          >
            <Check size={17} aria-hidden="true" />
            <span>Use at My Table</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
