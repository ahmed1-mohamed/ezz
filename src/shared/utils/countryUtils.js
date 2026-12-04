import api from '@/shared/services/api/axiosConfig'


export const normalizeCountry = (country) => {
  if (!country || typeof country !== 'object') return country
  const id = country.id || country._id || ''
  const dialCode = country.dialCode || country.phoneCode || (typeof country.code === 'string' && country.code.startsWith('+') ? country.code : '') || ''
  const name = typeof country.name === 'string' ? country.name : (country.name?.ar || country.nameAr || '')
  const nameEn = country.nameEn || (typeof country.name === 'object' ? country.name?.en : '') || (typeof country.name === 'string' ? country.name : '')
  return {
    ...country,
    id,
    _id: id,
    name,
    nameEn,
    dialCode,
    phoneCode: dialCode,
    flag: country.flag || '🌍',
    code: country.code || ''
  }
}


export const normalizeCountries = (list = []) => {
  if (!Array.isArray(list)) return []
  return list.map(normalizeCountry)
}


export const getCountryDialCode = (country) => {
  if (!country) return ''
  return country.dialCode || country.phoneCode || (typeof country.code === 'string' && country.code.startsWith('+') ? country.code : '') || ''
}

const cachedCountriesByLang = new Map()
const inFlightCountriesByLang = new Map()

export const fetchCountries = async (params = {}) => {
  const { lang, ...restParams } = params || {}
  const effectiveLang =
    lang ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('appLanguage') : null) ||
    'ar'
  const hasNoCustomParams =
    Object.keys(restParams).length === 0 ||
    (Object.keys(restParams).length === 1 && Boolean(restParams.sort))
  if (hasNoCustomParams && cachedCountriesByLang.has(effectiveLang)) {
    return cachedCountriesByLang.get(effectiveLang)
  }
  if (hasNoCustomParams && inFlightCountriesByLang.has(effectiveLang)) {
    return inFlightCountriesByLang.get(effectiveLang)
  }
  const requestPromise = (async () => {
    try {
      const res = await api.get('/api/v1/countries', {
        params: restParams,
        headers: { 'Accept-Language': effectiveLang },
      })
      const raw = res?.data?.data || (Array.isArray(res?.data) ? res.data : [])
      const normalized = normalizeCountries(raw)
      if (normalized.length > 0 && hasNoCustomParams) {
        cachedCountriesByLang.set(effectiveLang, normalized)
      }
      return normalized
    } catch (error) {
      console.error('countryUtils.fetchCountries error:', error)
      return cachedCountriesByLang.get(effectiveLang) || []
    } finally {
      if (hasNoCustomParams) {
        inFlightCountriesByLang.delete(effectiveLang)
      }
    }
  })()
  if (hasNoCustomParams) {
    inFlightCountriesByLang.set(effectiveLang, requestPromise)
  }
  return requestPromise
}

export const searchCountriesBackend = async (query = '', lang) => {
  const effectiveLang =
    lang ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('appLanguage') : null) ||
    'ar'
  const trimmed = String(query || '').trim()
  if (!trimmed) {
    return fetchCountries({ lang: effectiveLang })
  }
  const isDigitsOrPlus = /^[\d\s+]+$/.test(trimmed)
  const cleanNum = trimmed.replace(/\s+/g, '')
  const phoneCodeParam = cleanNum.startsWith('+') ? cleanNum : `+${cleanNum}`
  const requestHeaders = { 'Accept-Language': effectiveLang }
  const promises = []
  if (isDigitsOrPlus) {
    promises.push(
      api.get('/api/v1/countries', { params: { phoneCode: phoneCodeParam }, headers: requestHeaders })
        .then((res) => res?.data?.data || (Array.isArray(res?.data) ? res.data : []))
        .catch(() => [])
    )
  }
  if (!isDigitsOrPlus || trimmed.length >= 2) {
    promises.push(
      api.get('/api/v1/countries', { params: { search: trimmed }, headers: requestHeaders })
        .then((res) => res?.data?.data || (Array.isArray(res?.data) ? res.data : []))
        .catch(() => [])
    )
  }
  const responses = await Promise.all(promises)
  const seen = new Set()
  const combined = []
  responses.flat().forEach((c) => {
    const id = c.id || c._id
    if (id && !seen.has(id)) {
      seen.add(id)
      combined.push(c)
    }
  })
  return normalizeCountries(combined)
}


export const getCountryName = (country, isRtl = true) => {
  if (!country) return ''
  if (typeof country === 'string') return country
  if (typeof country.name === 'object' && country.name !== null) {
    return isRtl
      ? (country.name.ar || country.name.en || '')
      : (country.name.en || country.name.ar || '')
  }
  return isRtl
    ? (country.name || country.nameAr || country.nameEn || '')
    : (country.nameEn || country.name || country.nameAr || '')
}


export const sortCountries = (countries = [], isRtl = true) => {
  if (!Array.isArray(countries)) return []
  const lang = isRtl ? 'ar' : 'en'
  return [...countries].sort((a, b) => {
    const nameA = getCountryName(a, isRtl)
    const nameB = getCountryName(b, isRtl)
    return nameA.localeCompare(nameB, lang, { sensitivity: 'base' })
  })
}

export const sortCountryCodes = (countryCodes = [], isRtl = true) => {
  if (!Array.isArray(countryCodes)) return []
  const lang = isRtl ? 'ar' : 'en'
  return [...countryCodes].sort((a, b) => {
    const nameA = getCountryName(a, isRtl)
    const nameB = getCountryName(b, isRtl)
    return nameA.localeCompare(nameB, lang, { sensitivity: 'base' })
  })
}
export const DEFAULT_DIAL_CODE = '+971'

export const resolveCountryIdFromLabel = (countries = [], ...labels) => {
  const values = labels.filter(Boolean).map(String)
  if (values.length === 0) return ''
  const byId = countries.find((c) => values.includes(c.id))
  if (byId) return byId.id
  const byFlag = countries.find((c) => c.flag && c.flag !== '🌍' && values.some((v) => v.startsWith(c.flag)))
  if (byFlag) return byFlag.id
  const byName = countries.find((c) => values.some((v) => (c.name && v.includes(c.name)) || (c.nameEn && v.includes(c.nameEn))))
  return byName?.id || ''
}

export const splitPhoneNumber = (phone, codes = []) => {
  const clean = String(phone || '').replace(/\s+/g, '')
  if (!clean) return { code: null, number: '' }
  const match = [...codes].sort((a, b) => b.code.length - a.code.length).find((c) => c.code && clean.startsWith(c.code))
  return match ? { code: match, number: clean.slice(match.code.length) } : { code: null, number: clean }
}

export const joinPhoneNumber = (dialCode, number) => {
  const local = String(number || '').replace(/\D/g, '').replace(/^0+/, '')
  return dialCode && local ? `${dialCode}${local}` : ''
}

export const toDialCodeOptions = (countries = []) =>
  countries
    .map((c) => ({ code: c.dialCode || c.phoneCode || '', flag: c.flag || '🌍', name: c.name || '', nameEn: c.nameEn || '' }))
    .filter((c) => c.code)
