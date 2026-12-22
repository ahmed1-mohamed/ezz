export function normalizePeriodLabel(text, isRtl = true) {
  if (!text) return '';
  const str = String(text);
  if (isRtl) {
    return str
      .replace(/\bA\.?M\.?\b/gi, 'ص')
      .replace(/\bP\.?M\.?\b/gi, 'م');
  }
  return str
    .replace(/ص/g, 'AM')
    .replace(/م/g, 'PM');
}

export function formatClock12h(value, isRtl = true, options = {}) {
  if (value === null || value === undefined || value === '') return '';
  const locale = isRtl ? 'ar-EG' : 'en-US';
  const timeZoneOpt = options.timeZone ? { timeZone: options.timeZone } : {};

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    return new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      ...timeZoneOpt,
    }).format(value);
  }

  const str = String(value).trim();
  if (!str) return '';

  // Pure date without time
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return '';

  // ISO datetime string
  if (str.includes('T')) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return new Intl.DateTimeFormat(locale, {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        ...timeZoneOpt,
      }).format(parsed);
    }
  }

  // Already in 12-hour format (e.g. "05:00 PM", "5:30 م", "9:15 AM")
  const match12 = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM|A\.M\.|P\.M\.|ص|م)$/i);
  if (match12) {
    const rawHour = parseInt(match12[1], 10);
    const minute = match12[2];
    const hour12 = rawHour % 12 || 12;
    const isPm = /^(pm|p\.m\.|م)$/i.test(match12[3]);
    const period = isPm ? (isRtl ? 'م' : 'PM') : (isRtl ? 'ص' : 'AM');
    return `${hour12}:${minute} ${period}`;
  }

  // 24-hour clock format (e.g. "16:00", "09:30:00")
  const match24 = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (match24) {
    const rawHour = parseInt(match24[1], 10);
    const minute = match24[2];
    if (rawHour >= 0 && rawHour <= 23) {
      const hour12 = rawHour % 12 || 12;
      const period = rawHour >= 12 ? (isRtl ? 'م' : 'PM') : (isRtl ? 'ص' : 'AM');
      return `${hour12}:${minute} ${period}`;
    }
  }

  return normalizePeriodLabel(str, isRtl);
}

export function formatTimeRange12hText(startOrRange, endVal = null, isRtl = true, options = {}) {
  if (startOrRange === null || startOrRange === undefined || startOrRange === '') {
    return endVal ? formatClock12h(endVal, isRtl, options) : '';
  }

  const str = String(startOrRange).trim();
  if (!str) {
    return endVal ? formatClock12h(endVal, isRtl, options) : '';
  }

  // Handle pre-joined range like "16:00 - 17:30" or "4:00 PM – 5:30 PM"
  if (!endVal && /\s[-–—]\s/.test(str)) {
    const parts = str.split(/\s[-–—]\s/).map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return parts.map((part) => formatClock12h(part, isRtl, options)).filter(Boolean).join(' - ');
    }
  }

  const startFormatted = formatClock12h(str, isRtl, options);
  const endFormatted = endVal ? formatClock12h(endVal, isRtl, options) : '';
  if (startFormatted && endFormatted) {
    return `${startFormatted} - ${endFormatted}`;
  }
  return startFormatted || endFormatted || '';
}

export function formatDateTime12h(value, isRtl = true, options = {}) {
  if (!value) return '-';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat(isRtl ? 'ar-EG' : 'en-US', {
      year: 'numeric',
      month: options.month || 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      ...(options.timeZone ? { timeZone: options.timeZone } : {}),
    }).format(d);
  } catch {
    return String(value);
  }
}
