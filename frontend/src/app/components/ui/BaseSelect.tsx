import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';
import { ICON_STROKE_WIDTH } from './AppIcon';
import { cn } from './utils';

export interface BaseSelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
  description?: string;
}

export interface BaseSelectProps {
  id?: string;
  name?: string;
  label?: string;
  value?: string | number | null;
  modelValue?: string | number | null;
  options: BaseSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  error?: string;
  helperText?: string;
  size?: 'sm' | 'md';
  'aria-label'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  onValueChange?: (value: string) => void;
  onChange?: (event: { target: { value: string; name?: string } }) => void;
}

interface MenuCoords {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

export const BaseSelect = forwardRef<HTMLButtonElement, BaseSelectProps>(
  (
    {
      id,
      name,
      label,
      value,
      modelValue,
      options,
      placeholder,
      disabled = false,
      required = false,
      searchable = false,
      searchPlaceholder = 'Search options...',
      error,
      helperText,
      size = 'md',
      'aria-label': ariaLabel,
      'aria-invalid': ariaInvalidProp,
      className = '',
      triggerClassName = '',
      menuClassName = '',
      onValueChange,
      onChange,
    },
    forwardedRef
  ) => {
    const generatedId = useId();
    const triggerId = id ?? `base-select-${generatedId}`;
    const listboxId = `base-select-listbox-${generatedId}`;

    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [menuCoords, setMenuCoords] = useState<MenuCoords | null>(null);

    const setRefs = useCallback(
      (node: HTMLButtonElement | null) => {
        triggerRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef]
    );

    const normalizedOptions = useMemo(
      () => options.map((opt) => ({ ...opt, stringValue: String(opt.value) })),
      [options]
    );

    const resolvedValue = String(value ?? modelValue ?? '');
    const selectedOption = normalizedOptions.find((opt) => opt.stringValue === resolvedValue);

    const emptyValueOption = normalizedOptions.find((opt) => opt.stringValue === '');
    const displayLabel = selectedOption?.label ?? placeholder ?? emptyValueOption?.label ?? 'Select an option';
    const isPlaceholderShown = !selectedOption || (selectedOption.stringValue === '' && Boolean(placeholder || emptyValueOption));

    const filteredOptions = useMemo(() => {
      if (!searchable || !searchQuery.trim()) return normalizedOptions;
      const q = searchQuery.trim().toLowerCase();
      return normalizedOptions.filter(
        (opt) =>
          opt.label.toLowerCase().includes(q) ||
          (opt.description && opt.description.toLowerCase().includes(q))
      );
    }, [normalizedOptions, searchable, searchQuery]);

    const updateMenuPosition = useCallback(() => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const gap = 6; // mt-1.5 equivalent
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const spaceBelow = viewportHeight - rect.bottom - gap - 8;
      const spaceAbove = rect.top - gap - 8;
      const estimatedMenuHeight = Math.min(320, normalizedOptions.length * 40 + (searchable ? 56 : 16));

      const shouldFlipUp = spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow;
      const placement: 'bottom' | 'top' = shouldFlipUp ? 'top' : 'bottom';
      const availableSpace = placement === 'bottom' ? spaceBelow : spaceAbove;
      const maxHeight = Math.max(140, Math.min(280, availableSpace));

      const minMenuWidth = Math.max(rect.width, 168);
      const maxAllowedWidth = Math.min(minMenuWidth, viewportWidth - 16);
      let left = rect.left;
      if (left + maxAllowedWidth > viewportWidth - 8) {
        left = Math.max(8, viewportWidth - 8 - maxAllowedWidth);
      }

      setMenuCoords({
        left,
        width: maxAllowedWidth,
        maxHeight,
        placement,
        ...(placement === 'bottom'
          ? { top: rect.bottom + gap }
          : { bottom: viewportHeight - rect.top + gap }),
      });
    }, [normalizedOptions.length, searchable]);

    const openMenu = useCallback(() => {
      if (disabled) return;
      updateMenuPosition();
      setIsOpen(true);
      const selectedIdx = normalizedOptions.findIndex(
        (opt) => opt.stringValue === resolvedValue && !opt.disabled
      );
      const firstEnabledIdx = normalizedOptions.findIndex((opt) => !opt.disabled);
      setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : firstEnabledIdx);
    }, [disabled, normalizedOptions, resolvedValue, updateMenuPosition]);

    const closeMenu = useCallback((restoreFocus = false) => {
      setIsOpen(false);
      setSearchQuery('');
      setHighlightedIndex(-1);
      if (restoreFocus) {
        requestAnimationFrame(() => triggerRef.current?.focus());
      }
    }, []);

    const selectOption = useCallback(
      (opt: (typeof normalizedOptions)[number]) => {
        if (opt.disabled) return;
        onValueChange?.(opt.stringValue);
        onChange?.({ target: { value: opt.stringValue, name } });
        closeMenu(true);
      },
      [closeMenu, name, onChange, onValueChange]
    );

    useLayoutEffect(() => {
      if (!isOpen) return;
      updateMenuPosition();
    }, [isOpen, updateMenuPosition]);

    useEffect(() => {
      if (!isOpen) return;

      const handleOutsidePointer = (event: MouseEvent) => {
        const target = event.target as Node;
        if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
          closeMenu(false);
        }
      };

      const handleReposition = () => updateMenuPosition();

      document.addEventListener('mousedown', handleOutsidePointer);
      window.addEventListener('resize', handleReposition);
      window.addEventListener('scroll', handleReposition, true);

      return () => {
        document.removeEventListener('mousedown', handleOutsidePointer);
        window.removeEventListener('resize', handleReposition);
        window.removeEventListener('scroll', handleReposition, true);
      };
    }, [closeMenu, isOpen, updateMenuPosition]);

    useEffect(() => {
      if (isOpen && searchable) {
        const raf = requestAnimationFrame(() => searchInputRef.current?.focus());
        return () => cancelAnimationFrame(raf);
      }
    }, [isOpen, searchable]);

    useEffect(() => {
      if (!isOpen || highlightedIndex < 0) return;
      optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
    }, [highlightedIndex, isOpen]);

    const moveHighlight = useCallback(
      (direction: 1 | -1) => {
        if (filteredOptions.length === 0) return;
        let next = highlightedIndex;
        for (let step = 0; step < filteredOptions.length; step++) {
          next = (next + direction + filteredOptions.length) % filteredOptions.length;
          if (!filteredOptions[next]?.disabled) {
            setHighlightedIndex(next);
            return;
          }
        }
      },
      [filteredOptions, highlightedIndex]
    );

    const handleMenuKeyDown = (event: KeyboardEvent<HTMLElement>) => {
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          moveHighlight(1);
          break;
        case 'ArrowUp':
          event.preventDefault();
          moveHighlight(-1);
          break;
        case 'Home': {
          event.preventDefault();
          const first = filteredOptions.findIndex((o) => !o.disabled);
          if (first >= 0) setHighlightedIndex(first);
          break;
        }
        case 'End': {
          event.preventDefault();
          for (let i = filteredOptions.length - 1; i >= 0; i--) {
            if (!filteredOptions[i]?.disabled) {
              setHighlightedIndex(i);
              break;
            }
          }
          break;
        }
        case 'Enter':
          event.preventDefault();
          if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
            selectOption(filteredOptions[highlightedIndex]);
          }
          break;
        case ' ':
          if (!searchable || document.activeElement !== searchInputRef.current) {
            event.preventDefault();
            if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
              selectOption(filteredOptions[highlightedIndex]);
            }
          }
          break;
        case 'Escape':
          event.preventDefault();
          event.stopPropagation();
          closeMenu(true);
          break;
        case 'Tab':
          closeMenu(false);
          break;
      }
    };

    const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (!isOpen) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openMenu();
        }
        return;
      }
      handleMenuKeyDown(event);
    };

    const isInvalid = Boolean(error) || ariaInvalidProp === true || ariaInvalidProp === 'true';

    const menuPortal =
      isOpen && menuCoords && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={menuRef}
              onKeyDown={handleMenuKeyDown}
              style={{
                position: 'fixed',
                top: menuCoords.top,
                bottom: menuCoords.bottom,
                left: menuCoords.left,
                width: menuCoords.width,
                zIndex: 2200,
              }}
              className={cn(
                'z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10',
                menuCoords.placement === 'bottom' ? 'mt-0' : '',
                menuClassName
              )}
            >
              {searchable && (
                <div className="mb-1.5 px-1 pt-0.5">
                  <div className="relative">
                    <Search
                      size={15}
                      strokeWidth={ICON_STROKE_WIDTH}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setHighlightedIndex(0);
                      }}
                      placeholder={searchPlaceholder}
                      className="h-9 w-full rounded-full border border-slate-200 bg-slate-50/75 pl-8.5 pr-3 text-sm text-foreground placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                    />
                  </div>
                </div>
              )}

              <ul
                id={listboxId}
                role="listbox"
                aria-labelledby={label ? triggerId : undefined}
                aria-label={ariaLabel || label}
                style={{ maxHeight: menuCoords.maxHeight }}
                className="space-y-0.5 overflow-y-auto [scrollbar-width:thin]"
              >
                {filteredOptions.length === 0 ? (
                  <li className="px-3.5 py-3 text-center text-sm text-muted-foreground">
                    No matching options
                  </li>
                ) : (
                  filteredOptions.map((option, index) => {
                    const isSelected = option.stringValue === resolvedValue;
                    const isHighlighted = index === highlightedIndex;

                    return (
                      <li key={`${option.stringValue}-${index}`} role="option" aria-selected={isSelected}>
                        <button
                          ref={(el) => {
                            optionRefs.current[index] = el;
                          }}
                          type="button"
                          disabled={option.disabled}
                          onMouseEnter={() => setHighlightedIndex(index)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectOption(option);
                          }}
                          className={cn(
                            'flex w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-sm transition-colors',
                            option.disabled
                              ? 'cursor-not-allowed text-slate-400 opacity-50'
                              : isSelected
                                ? 'bg-teal-50/90 font-semibold text-teal-900 hover:bg-teal-50'
                                : isHighlighted
                                  ? 'bg-teal-50 text-teal-900'
                                  : 'text-foreground hover:bg-teal-50 hover:text-teal-900'
                          )}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {option.label}
                            {option.description && (
                              <span className="block truncate text-xs font-normal text-muted-foreground">
                                {option.description}
                              </span>
                            )}
                          </span>
                          {isSelected && (
                            <Check
                              size={16}
                              strokeWidth={ICON_STROKE_WIDTH}
                              className="shrink-0 text-teal-600"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>,
            document.body
          )
        : null;

    return (
      <div className={cn('w-full', className)}>
        {label && (
          <label
            htmlFor={triggerId}
            className="mb-1.5 block text-sm font-semibold text-foreground"
          >
            {label}
          </label>
        )}
        <button
          ref={setRefs}
          id={triggerId}
          name={name}
          type="button"
          disabled={disabled}
          required={required}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-label={ariaLabel}
          aria-invalid={isInvalid ? true : undefined}
          onClick={() => (isOpen ? closeMenu(false) : openMenu())}
          onKeyDown={handleTriggerKeyDown}
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-full border bg-white px-4 text-left text-sm shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600',
            size === 'sm' ? 'h-9' : 'h-10',
            isInvalid
              ? 'border-destructive focus:border-destructive focus:ring-destructive/20'
              : isOpen
                ? 'border-teal-600 ring-2 ring-teal-600/20'
                : 'border-slate-200 hover:border-slate-300',
            disabled && 'cursor-not-allowed bg-slate-50/90 text-slate-400 opacity-65 hover:border-slate-200',
            triggerClassName
          )}
        >
          <span className={cn('min-w-0 flex-1 truncate', isPlaceholderShown ? 'text-slate-400' : 'text-foreground')}>
            {displayLabel}
          </span>
          <ChevronDown
            size={16}
            strokeWidth={ICON_STROKE_WIDTH}
            className={cn(
              'shrink-0 text-slate-400 transition-transform duration-150',
              isOpen && 'rotate-180 text-teal-600'
            )}
          />
        </button>
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
        {helperText && !error && <p className="mt-1 text-xs text-muted-foreground">{helperText}</p>}
        {menuPortal}
      </div>
    );
  }
);

BaseSelect.displayName = 'BaseSelect';
