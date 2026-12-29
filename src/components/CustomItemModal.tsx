import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, RefObject } from 'react';
import { Plus, X } from 'lucide-react';
import type { AgeMode, DrinkCategory, Punishment, Rarity, RawDrink } from '../types/game';
import { getRarityMeta } from '../engine/mixology';
import { soundEngine } from '../engine/audio';

export interface CustomDrinkModalProps {
  open: boolean;
  ageMode: AgeMode;
  onClose: () => void;
  onAdd: (drink: RawDrink) => void;
}

export interface CustomPunishmentModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (punishment: Punishment) => void;
}

interface EmojiOption {
  emoji: string;
  label: string;
}

const DRINK_EMOJI_OPTIONS: ReadonlyArray<EmojiOption> = [
  { emoji: '🥃', label: 'Spirit tumbler' },
  { emoji: '🍾', label: 'Bottle' },
  { emoji: '🍺', label: 'Beer mug' },
  { emoji: '🍷', label: 'Wine glass' },
  { emoji: '🍸', label: 'Cocktail glass' },
  { emoji: '🍹', label: 'Tropical drink' },
  { emoji: '🍶', label: 'Sake carafe' },
  { emoji: '🥤', label: 'Soda cup' },
  { emoji: '🧃', label: 'Juice box' },
  { emoji: '🧉', label: 'Mate cup' },
  { emoji: '🌿', label: 'Herbal liqueur' },
  { emoji: '🍋', label: 'Citrus' },
  { emoji: '🫧', label: 'Sparkling fizzy' },
  { emoji: '⚡', label: 'Energy drink' },
  { emoji: '🔥', label: 'Spiced shot' },
  { emoji: '🧊', label: 'On the rocks' },
];

const CATEGORY_OPTIONS: ReadonlyArray<{
  value: DrinkCategory;
  label: string;
  hint: string;
  strength: 0 | 1 | 2 | 3;
  tags: string[];
}> = [
  {
    value: 'spirit',
    label: 'Spirit',
    hint: 'Strong liquor / schnapps',
    strength: 3,
    tags: ['spirit', 'strong', 'custom'],
  },
  {
    value: 'light',
    label: 'Light',
    hint: 'Beer, wine, cider, seltzer',
    strength: 1,
    tags: ['light', 'fizzy', 'custom'],
  },
  {
    value: 'mixer',
    label: 'Mixer',
    hint: 'Soda, juice, mate, tonic',
    strength: 0,
    tags: ['mixer', 'sweet', 'custom'],
  },
];

const RARITY_TIERS: ReadonlyArray<Rarity> = [3, 4, 5];

function useNativeModalDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  open: boolean,
  onClose: () => void,
): void {
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);

  openRef.current = open;
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [dialogRef, open]);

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
  }, [dialogRef]);
}

export function CustomDrinkModal({ open, ageMode, onClose, onAdd }: CustomDrinkModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const titleId = useId();
  const nameId = useId();
  const errorId = useId();
  const categoryGroupName = useId();

  const availableCategories =
    ageMode === '16+'
      ? CATEGORY_OPTIONS.filter((opt) => opt.value !== 'spirit')
      : CATEGORY_OPTIONS;

  const defaultCategory: DrinkCategory = ageMode === '16+' ? 'light' : 'spirit';

  const [name, setName] = useState('');
  const [category, setCategory] = useState<DrinkCategory>(defaultCategory);
  const [emoji, setEmoji] = useState(ageMode === '16+' ? '🍺' : '🥃');
  const [error, setError] = useState<string | null>(null);

  useNativeModalDialog(dialogRef, open, onClose);

  useEffect(() => {
    if (open) {
      setError(null);
      if (ageMode === '16+' && category === 'spirit') {
        setCategory('light');
        setEmoji('🍺');
      }
      nameInputRef.current?.focus();
    }
  }, [open, ageMode, category]);

  const handleCancel = () => {
    soundEngine.playTap();
    dialogRef.current?.close();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a bottle or mixer name (e.g. Korn, Pfeffi, Spezi).');
      nameInputRef.current?.focus();
      return;
    }

    const safeCategory: DrinkCategory =
      ageMode === '16+' && category === 'spirit' ? 'light' : category;
    const catMeta =
      CATEGORY_OPTIONS.find((item) => item.value === safeCategory) ?? CATEGORY_OPTIONS[1];

    const newDrink: RawDrink = {
      id: `custom-drink-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      category: safeCategory,
      emoji,
      minAge: safeCategory === 'spirit' ? 18 : 16,
      tags: [...catMeta.tags],
      strength: catMeta.strength,
      isCustom: true,
    };

    soundEngine.playIceClink();
    onAdd(newDrink);
    setName('');
    setCategory(defaultCategory);
    setEmoji(ageMode === '16+' ? '🍺' : '🥃');
    setError(null);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="kampai-dialog custom-item-dialog"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-surface">
        <header className="dialog-header">
          <div className="dialog-title-group">
            <span className="dialog-jp-kicker" lang="ja">
              持ち込みボトル
            </span>
            <h1 id={titleId} className="dialog-title">
              Add Custom Drink
            </h1>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            onClick={handleCancel}
            aria-label="Close add custom drink modal"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <form className="dialog-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor={nameId} className="form-label">
              Bottle or Mixer Name <span aria-hidden="true">*</span>
            </label>
            <input
              ref={nameInputRef}
              id={nameId}
              name="drinkName"
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder={
                ageMode === '16+'
                  ? 'e.g. Spezi, Club-Mate, Federweißer, Glühwein'
                  : 'e.g. Korn, Pfeffi, Spezi, Club-Mate'
              }
              maxLength={32}
              required
              autoFocus
              enterKeyHint="done"
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? errorId : undefined}
            />
            {error && (
              <p id={errorId} className="form-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <fieldset className="form-fieldset">
            <legend className="form-label">Category</legend>
            <div
              className={`category-radio-grid${availableCategories.length === 2 ? ' is-two-col' : ''}`}
            >
              {availableCategories.map((option) => {
                const isSelected = category === option.value;
                return (
                  <label
                    key={option.value}
                    className={`category-radio-card${isSelected ? ' is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name={categoryGroupName}
                      value={option.value}
                      checked={isSelected}
                      onChange={() => {
                        soundEngine.playTap();
                        setCategory(option.value);
                      }}
                      className="visually-hidden"
                    />
                    <span className="category-radio-title">{option.label}</span>
                    <span className="category-radio-hint">{option.hint}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="form-fieldset">
            <legend className="form-label">Pick an Icon</legend>
            <div className="emoji-picker-grid">
              {DRINK_EMOJI_OPTIONS.map((option) => {
                const selected = emoji === option.emoji;
                return (
                  <button
                    key={option.emoji}
                    type="button"
                    className={`emoji-chip${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    aria-label={`${option.label} (${option.emoji})`}
                    onClick={() => {
                      soundEngine.playTap();
                      setEmoji(option.emoji);
                    }}
                  >
                    <span aria-hidden="true">{option.emoji}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="dialog-actions">
            <button type="button" className="btn-secondary" onClick={handleCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Plus size={18} aria-hidden="true" />
              <span>Add to Table</span>
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

export function CustomPunishmentModal({
  open,
  onClose,
  onAdd,
}: CustomPunishmentModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const descInputRef = useRef<HTMLTextAreaElement | null>(null);

  const headingId = useId();
  const titleInputId = useId();
  const descInputId = useId();
  const mixedCheckId = useId();
  const mixedHintId = useId();
  const errorId = useId();
  const rarityGroupName = useId();

  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [rarity, setRarity] = useState<Rarity>(4);
  const [requiresMixedGroup, setRequiresMixedGroup] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useNativeModalDialog(dialogRef, open, onClose);

  useEffect(() => {
    if (open) {
      setError(null);
      titleInputRef.current?.focus();
    }
  }, [open]);

  const handleCancel = () => {
    soundEngine.playTap();
    dialogRef.current?.close();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedText = text.trim();

    if (!trimmedTitle) {
      setError('Give your custom punishment a short title.');
      titleInputRef.current?.focus();
      return;
    }

    if (!trimmedText) {
      setError('Describe what the player has to do.');
      descInputRef.current?.focus();
      return;
    }

    const meta = getRarityMeta(rarity);
    const newPunishment: Punishment = {
      id: `custom-pun-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      rarity,
      category: requiresMixedGroup ? 'mixed_group' : 'social',
      title: trimmedTitle,
      text: trimmedText,
      kanjiTag: meta.punishmentKanji,
      requiresMixedGroup,
      isCustom: true,
    };

    soundEngine.playTap();
    onAdd(newPunishment);
    setTitle('');
    setText('');
    setRarity(4);
    setRequiresMixedGroup(false);
    setError(null);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="kampai-dialog custom-item-dialog"
      aria-labelledby={headingId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-surface">
        <header className="dialog-header">
          <div className="dialog-title-group">
            <span className="dialog-jp-kicker" lang="ja">
              カスタム罰ゲーム
            </span>
            <h1 id={headingId} className="dialog-title">
              Add Custom Dare
            </h1>
          </div>
          <button
            type="button"
            className="dialog-close-btn"
            onClick={handleCancel}
            aria-label="Close add custom dare modal"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <form className="dialog-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor={titleInputId} className="form-label">
              Short Title <span aria-hidden="true">*</span>
            </label>
            <input
              ref={titleInputRef}
              id={titleInputId}
              name="punishmentTitle"
              type="text"
              className="form-input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Dramatic Anime Monologue"
              maxLength={40}
              required
              autoFocus
              enterKeyHint="next"
              aria-invalid={error && !title.trim() ? 'true' : undefined}
              aria-describedby={error ? errorId : undefined}
            />
          </div>

          <div className="form-field">
            <label htmlFor={descInputId} className="form-label">
              Dare Instructions <span aria-hidden="true">*</span>
            </label>
            <textarea
              ref={descInputRef}
              id={descInputId}
              name="punishmentText"
              className="form-textarea"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(null);
              }}
              placeholder="What must the refuser do to pay their tab?"
              maxLength={180}
              rows={3}
              required
              aria-invalid={error && !text.trim() ? 'true' : undefined}
              aria-describedby={error ? errorId : undefined}
            />
          </div>

          {error && (
            <p id={errorId} className="form-error" role="alert">
              {error}
            </p>
          )}

          <fieldset className="form-fieldset">
            <legend className="form-label">Chaos Tier</legend>
            <div className="rarity-radio-grid">
              {RARITY_TIERS.map((tier) => {
                const meta = getRarityMeta(tier);
                const isSelected = rarity === tier;
                return (
                  <label
                    key={tier}
                    className={`rarity-radio-card rarity-${tier}${isSelected ? ' is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name={rarityGroupName}
                      value={String(tier)}
                      checked={isSelected}
                      onChange={() => {
                        soundEngine.playTap();
                        setRarity(tier);
                      }}
                      className="visually-hidden"
                    />
                    <span className="rarity-radio-stars" aria-hidden="true">
                      {meta.stars}
                    </span>
                    <span className="rarity-radio-label">
                      {tier}★ {meta.punishmentLabel}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="form-checkbox-row">
            <input
              id={mixedCheckId}
              name="requiresMixedGroup"
              type="checkbox"
              className="form-checkbox"
              checked={requiresMixedGroup}
              onChange={(e) => {
                soundEngine.playTap();
                setRequiresMixedGroup(e.target.checked);
              }}
              aria-describedby={mixedHintId}
            />
            <div className="form-checkbox-copy">
              <label htmlFor={mixedCheckId} className="form-checkbox-label">
                Mixed-group / clothing dare
              </label>
              <span id={mixedHintId} className="form-hint">
                Only appears when Mixed-Group mode is toggled ON.
              </span>
            </div>
          </div>

          <div className="dialog-actions">
            <button type="button" className="btn-secondary" onClick={handleCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Plus size={18} aria-hidden="true" />
              <span>Save Dare</span>
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
