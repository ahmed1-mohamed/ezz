import {
  Children,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, Search } from 'lucide-react';

function extractLabelText(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractLabelText).join('');
  if (isValidElement(node)) return extractLabelText(node.props?.children);
  return '';
}

function parseChildrenToOptions(children) {
  const result = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment) {
      result.push(...parseChildrenToOptions(child.props?.children));
      return;
    }
    if (child.type === 'optgroup') {
      const groupLabel = child.props?.label || '';
      if (groupLabel) {
        result.push({ isGroupHeader: true, label: groupLabel, key: `grp-${groupLabel}-${result.length}` });
      }
      result.push(...parseChildrenToOptions(child.props?.children));
      return;
    }
    const label = extractLabelText(child.props?.children).trim();
    const rawVal = child.props?.value !== undefined ? child.props.value : label;
    const strValue = rawVal === null || rawVal === undefined ? '' : String(rawVal);
    result.push({
      isGroupHeader: false,
      value: strValue,
      label: label || strValue,
      disabled: Boolean(child.props?.disabled),
      key: `opt-${strValue}-${result.length}`,
    });
  });
  return result;
}

function normalizeSearchText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .trim();
}

export default function AppSelect({
  value,
  defaultValue,
  onChange,
  options: optionsProp,
  children,
  placeholder,
  disabled = false,
  required = false,
  name,
  id,
  title,
  'aria-label': ariaLabel,
  searchable = 'auto',
  searchPlaceholder,
  noResultsText,
  size = 'md',
  error = false,
  className = '',
  buttonClassName = '',
  dropdownAlign = 'start',
  dropdownMinWidth = 200,
}) {
  const { i18n } = useTranslation();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [dropdownStyle, setDropdownStyle] = useState({
    top: 0,
    left: 0,
    width: 220,
    openUpward: false,
  });

  const parsedOptions = useMemo(() => {
    if (Array.isArray(optionsProp)) {
      return optionsProp.map((opt, idx) => {
        if (opt && typeof opt === 'object') {
          const strValue = opt.value === null || opt.value === undefined ? '' : String(opt.value);
          return {
            isGroupHeader: Boolean(opt.isGroupHeader),
            value: strValue,
            label: String(opt.label ?? opt.name ?? strValue),
            disabled: Boolean(opt.disabled),
            key: `prop-${strValue}-${idx}`,
          };
        }
        const strValue = String(opt ?? '');
        return {
          isGroupHeader: false,
          value: strValue,
          label: strValue,
          disabled: false,
          key: `prop-${strValue}-${idx}`,
        };
      });
    }
    return parseChildrenToOptions(children);
  }, [optionsProp, children]);

  const selectableOptions = useMemo(
    () => parsedOptions.filter((o) => !o.isGroupHeader),
    [parsedOptions],
  );

  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    defaultValue !== undefined
      ? String(defaultValue)
      : selectableOptions[0]?.value ?? '',
  );

  const currentStrValue = isControlled
    ? value === null || value === undefined
      ? ''
      : String(value)
    : uncontrolledValue;

  const selectedOption = useMemo(
    () => selectableOptions.find((o) => o.value === currentStrValue) || null,
    [selectableOptions, currentStrValue],
  );

  const showSearch = useMemo(() => {
    if (searchable === true) return true;
    if (searchable === false) return false;
    return selectableOptions.length >= 8;
  }, [searchable, selectableOptions.length]);

  const filteredOptions = useMemo(() => {
    const query = normalizeSearchText(searchTerm);
    if (!query) return parsedOptions;
    return parsedOptions.filter(
      (opt) => !opt.isGroupHeader && normalizeSearchText(opt.label).includes(query),
    );
  }, [parsedOptions, searchTerm]);

  const computePosition = useCallback(() => {
    if (!triggerRef.current) return null;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const width = Math.min(Math.max(rect.width, dropdownMinWidth), viewportW - 16);

    const spaceBelow = viewportH - rect.bottom;
    const spaceAbove = rect.top;
    const estimatedHeight = showSearch ? 290 : 240;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    let left =
      dropdownAlign === 'end' || (isRtl && dropdownAlign === 'start')
        ? rect.right - width
        : rect.left;
    left = Math.max(8, Math.min(left, viewportW - width - 8));

    return {
      top: openUpward ? undefined : rect.bottom + 6,
      bottom: openUpward ? viewportH - rect.top + 6 : undefined,
      left,
      width,
      openUpward,
    };
  }, [dropdownAlign, dropdownMinWidth, isRtl, showSearch]);

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
    setSearchTerm('');
  }, []);

  const handleToggle = () => {
    if (disabled) return;
    if (isOpen) {
      closeDropdown();
      return;
    }
    const pos = computePosition();
    if (pos) setDropdownStyle(pos);
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        dropdownRef.current?.contains(event.target)
      ) {
        return;
      }
      closeDropdown();
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeDropdown();
    };

    const handleReposition = () => {
      const pos = computePosition();
      if (pos) setDropdownStyle(pos);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    const focusTimer = showSearch
      ? setTimeout(() => searchInputRef.current?.focus(), 40)
      : null;

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      if (focusTimer) clearTimeout(focusTimer);
    };
  }, [isOpen, showSearch, computePosition, closeDropdown]);

  const handleSelectOption = (opt) => {
    if (opt.disabled) return;
    closeDropdown();
    if (!isControlled) {
      setUncontrolledValue(opt.value);
    }
    if (onChange) {
      const syntheticEvent = {
        target: { value: opt.value, name: name || '' },
        currentTarget: { value: opt.value, name: name || '' },
      };
      onChange(syntheticEvent);
    }
  };

  const displayLabel =
    selectedOption?.label ??
    placeholder ??
    selectableOptions[0]?.label ??
    '';

  const sizeClasses =
    size === 'sm'
      ? 'px-3.5 py-2 text-xs rounded-xl'
      : 'px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl';

  const portalDropdown =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={dropdownRef}
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{
              position: 'fixed',
              top: dropdownStyle.top,
              bottom: dropdownStyle.bottom,
              left: dropdownStyle.left,
              width: dropdownStyle.width,
              zIndex: 100000,
            }}
            className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden flex flex-col text-start"
          >
            {showSearch && (
              <div className="p-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-slate-50/70 dark:bg-slate-900/70">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder={searchPlaceholder || (isRtl ? 'بحث...' : 'Search...')}
                  className="w-full bg-transparent border-none text-slate-800 dark:text-white text-xs outline-none placeholder-slate-400"
                />
              </div>
            )}

            <div className="max-h-60 overflow-y-auto py-1 divide-y divide-slate-50 dark:divide-slate-800/40">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((opt) => {
                  if (opt.isGroupHeader) {
                    return (
                      <div
                        key={opt.key}
                        className="px-3.5 py-1.5 text-[11px] font-extrabold text-slate-400 dark:text-slate-500 bg-slate-50/60 dark:bg-slate-800/40"
                      >
                        {opt.label}
                      </div>
                    );
                  }
                  const isSelected = opt.value === currentStrValue;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={opt.disabled}
                      onClick={() => handleSelectOption(opt)}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm transition-colors text-start ${
                        opt.disabled
                          ? 'opacity-45 cursor-not-allowed text-slate-400'
                          : isSelected
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 font-bold text-[#0f7a6c] dark:text-emerald-400 cursor-pointer'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 font-medium cursor-pointer'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[#0f7a6c] dark:text-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })
              ) : (
                <div className="p-4 text-center text-xs text-slate-400">
                  {noResultsText || (isRtl ? 'لا توجد نتائج مطابقة' : 'No matching options')}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  const hasExplicitWidth = /(?:^|\s)(?:[a-z]+:)*w-/.test(className);

  return (
    <div
      className={`relative ${hasExplicitWidth ? '' : 'w-full'} text-start ${className}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={currentStrValue}
          onChange={() => {}}
          className="sr-only pointer-events-none"
        />
      )}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={handleToggle}
        className={`w-full flex items-center justify-between gap-2 border font-bold bg-slate-50 dark:bg-slate-800 transition-all outline-none focus:ring-2 focus:ring-[#0f7a6c]/35 focus:border-[#0f7a6c] dark:focus:ring-emerald-500/35 ${sizeClasses} ${
          error
            ? 'border-rose-400 dark:border-rose-600'
            : isOpen
              ? 'border-[#0f7a6c] ring-2 ring-[#0f7a6c]/20 dark:border-emerald-500'
              : 'border-slate-200 dark:border-slate-700 hover:border-[#0f7a6c]/45 dark:hover:border-emerald-500/45'
        } ${
          disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
        } ${buttonClassName}`}
      >
        <span
          className={`truncate ${
            selectedOption && selectedOption.value !== ''
              ? 'text-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {displayLabel}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#0f7a6c] dark:text-emerald-400' : ''
          }`}
        />
      </button>
      {portalDropdown}
    </div>
  );
}
