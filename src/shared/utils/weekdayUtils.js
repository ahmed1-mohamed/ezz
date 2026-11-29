const WEEKDAYS = new Set([
  'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
])

const ARABIC_WEEKDAYS = {
  الأحد: 'sunday',
  الاثنين: 'monday',
  الثلاثاء: 'tuesday',
  الاربعاء: 'wednesday',
  الخميس: 'thursday',
  الجمعة: 'friday',
  السبت: 'saturday',
}

const normalizeArabic = (value) => value
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')

export const normalizeWeekdayKey = (value) => {
  const candidates = value && typeof value === 'object'
    ? [value.key, value.en, value.ar, value.value]
    : [value]

  for (const candidate of candidates) {
    if (candidate === undefined || candidate === null) continue
    const normalized = String(candidate).trim().toLowerCase()
    if (WEEKDAYS.has(normalized)) return normalized

    const arabicNormalized = normalizeArabic(normalized)
    if (ARABIC_WEEKDAYS[arabicNormalized]) return ARABIC_WEEKDAYS[arabicNormalized]
  }

  return ''
}
