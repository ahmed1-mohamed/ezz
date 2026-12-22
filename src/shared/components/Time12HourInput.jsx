import AppSelect from '@/shared/components/AppSelect.jsx';

const HOURS_12 = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MINUTES_60 = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'));

function parseTimeParts(value) {
  const str = String(value || '').trim();
  const match = str.match(/^(\d{1,2}):(\d{2})/);
  if (!match) {
    return { hour: '', minute: '', period: 'pm', hasValue: false };
  }
  const hour24 = Number(match[1]);
  const minute = match[2];
  if (Number.isNaN(hour24) || hour24 < 0 || hour24 > 23) {
    return { hour: '', minute: '', period: 'pm', hasValue: false };
  }
  return {
    hour: String(hour24 % 12 || 12),
    minute,
    period: hour24 >= 12 ? 'pm' : 'am',
    hasValue: true,
  };
}

function to24HourTime({ hour, minute, period }) {
  const safeHour = Number(hour) || 12;
  const safeMinute = minute && /^\d{2}$/.test(minute) ? minute : '00';
  const normalizedHour = (safeHour % 12) + (period === 'pm' ? 12 : 0);
  return `${String(normalizedHour).padStart(2, '0')}:${safeMinute}`;
}

export default function Time12HourInput({
  value = '',
  onChange,
  isRtl = true,
  disabled = false,
  error = false,
  size = 'sm',
  className = '',
}) {
  const parts = parseTimeParts(value);
  const errBtnClass = error
    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
    : '';

  const emitChange = (partial) => {
    if (!onChange) return;
    const next = {
      hour: partial.hour ?? (parts.hour || '12'),
      minute: partial.minute ?? (parts.minute || '00'),
      period: partial.period ?? (parts.period || 'pm'),
    };
    onChange(to24HourTime(next));
  };

  return (
    <div
      className={`flex items-center gap-1.5 min-w-0 ${className}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div
        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 flex-1 min-w-0"
        dir="ltr"
      >
        <AppSelect
          aria-label={isRtl ? 'الساعة' : 'Hour'}
          value={parts.hour}
          onChange={(e) => emitChange({ hour: e.target.value })}
          searchable={false}
          disabled={disabled}
          size={size}
          dropdownMinWidth={80}
          buttonClassName={`px-2 py-2 gap-1 ${errBtnClass}`}
        >
          {!parts.hasValue && (
            <option value="" disabled>
              --
            </option>
          )}
          {HOURS_12.map((hour) => (
            <option key={hour} value={hour}>
              {hour}
            </option>
          ))}
        </AppSelect>
        <span className="font-bold text-slate-500 dark:text-slate-400 text-center select-none">:</span>
        <AppSelect
          aria-label={isRtl ? 'الدقائق' : 'Minute'}
          value={parts.minute}
          onChange={(e) => emitChange({ minute: e.target.value })}
          searchable={false}
          disabled={disabled}
          size={size}
          dropdownMinWidth={80}
          buttonClassName={`px-2 py-2 gap-1 ${errBtnClass}`}
        >
          {!parts.hasValue && (
            <option value="" disabled>
              --
            </option>
          )}
          {MINUTES_60.map((minute) => (
            <option key={minute} value={minute}>
              {minute}
            </option>
          ))}
        </AppSelect>
      </div>
      <div className="w-[4.5rem] shrink-0">
        <AppSelect
          aria-label={isRtl ? 'صباحًا أو مساءً' : 'AM or PM'}
          value={parts.period}
          onChange={(e) => emitChange({ period: e.target.value })}
          searchable={false}
          disabled={disabled}
          size={size}
          dropdownMinWidth={80}
          buttonClassName={`px-2 py-2 gap-1 ${errBtnClass}`}
        >
          <option value="am">{isRtl ? 'ص' : 'AM'}</option>
          <option value="pm">{isRtl ? 'م' : 'PM'}</option>
        </AppSelect>
      </div>
    </div>
  );
}
