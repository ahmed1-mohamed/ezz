import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Search, Check, Loader2 } from 'lucide-react'
import {
  fetchCountries,
  sortCountries,
  getCountryName,
  normalizeCountries,
  searchCountriesBackend,
  DEFAULT_DIAL_CODE,
} from '@/shared/utils/countryUtils'

const resolveDialCode = (country) => {
  if (!country) return ''
  return (
    country.dialCode ||
    country.phoneCode ||
    (typeof country.code === 'string' && country.code.startsWith('+') ? country.code : '') ||
    ''
  )
}

export default function DialCodeSelect({
  value = '',
  onChange,
  countries,
  disabled = false,
  className = '',
  buttonClassName = '',
  dropdownAlign = 'start',
  fallbackDialCode = DEFAULT_DIAL_CODE,
}) {
  const { i18n } = useTranslation()
  const currentLang = i18n.language?.startsWith('en') ? 'en' : 'ar'
  const isRtl = currentLang === 'ar'
  const containerRef = useRef(null)
  const searchInputRef = useRef(null)
  const [internalCountries, setInternalCountries] = useState([])
  const [loadingCountries, setLoadingCountries] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [isSearchingBackend, setIsSearchingBackend] = useState(false)
  const [prevSearchTerm, setPrevSearchTerm] = useState(searchTerm)

  if (prevSearchTerm !== searchTerm) {
    setPrevSearchTerm(searchTerm)
    if (!searchTerm.trim()) {
      setSearchResults(null)
      setIsSearchingBackend(false)
    }
  }

  const hasExternalCountries = Array.isArray(countries) && countries.length > 0

  useEffect(() => {
    const trimmed = searchTerm.trim()
    if (!trimmed) return
    let active = true
    const timer = setTimeout(async () => {
      setIsSearchingBackend(true)
      try {
        const list = await searchCountriesBackend(trimmed, currentLang)
        if (active) setSearchResults(list)
      } catch (err) {
        console.warn('DialCodeSelect backend search failed:', err)
        if (active) setSearchResults([])
      } finally {
        if (active) setIsSearchingBackend(false)
      }
    }, 300)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [searchTerm, currentLang])

  useEffect(() => {
    if (hasExternalCountries) return
    let isMounted = true
    const timer = setTimeout(() => {
      if (isMounted) setLoadingCountries(true)
    }, 0)
    fetchCountries({ sort: 'name', lang: currentLang })
      .then((list) => {
        if (isMounted) setInternalCountries(list)
      })
      .catch((err) => {
        console.error('DialCodeSelect fetchCountries error:', err)
      })
      .finally(() => {
        clearTimeout(timer)
        if (isMounted) setLoadingCountries(false)
      })
    return () => {
      isMounted = false
      clearTimeout(timer)
    }
  }, [hasExternalCountries, currentLang])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      const focusTimer = setTimeout(() => searchInputRef.current?.focus(), 50)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
        clearTimeout(focusTimer)
      }
    }
    return undefined
  }, [dropdownOpen])

  const normalizedList = useMemo(() => {
    const source = hasExternalCountries ? normalizeCountries(countries) : internalCountries
    const withDial = source.filter((c) => Boolean(resolveDialCode(c)))
    return sortCountries(withDial, isRtl)
  }, [hasExternalCountries, countries, internalCountries, isRtl])

  const filteredCountries = useMemo(() => {
    const list =
      searchResults !== null
        ? searchResults.filter((c) => Boolean(resolveDialCode(c)))
        : normalizedList
    return sortCountries(list, isRtl)
  }, [searchResults, normalizedList, isRtl])

  const effectiveDialCode = String(value || fallbackDialCode || DEFAULT_DIAL_CODE).trim()

  const selectedCountry = useMemo(() => {
    const cleanVal = effectiveDialCode.replace(/^\+/, '')
    return (
      normalizedList.find((c) => {
        const d = resolveDialCode(c)
        return d === effectiveDialCode || d.replace(/^\+/, '') === cleanVal
      }) || null
    )
  }, [normalizedList, effectiveDialCode])

  const handleSelect = (countryObj) => {
    const dial = resolveDialCode(countryObj)
    setDropdownOpen(false)
    setSearchTerm('')
    setSearchResults(null)
    if (onChange) {
      onChange(dial, countryObj)
    }
  }

  return (
    <div ref={containerRef} className={`relative shrink-0 text-start ${className}`} dir={isRtl ? 'rtl' : 'ltr'}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setDropdownOpen((prev) => !prev)
        }}
        className={`min-w-[6.75rem] sm:min-w-[7.5rem] h-full bg-slate-50/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#00695C]/40 dark:hover:border-emerald-500/40 text-slate-700 dark:text-slate-200 rounded-2xl focus:ring-2 focus:ring-[#00695C] dark:focus:ring-emerald-500 px-3 py-3 flex items-center justify-between gap-2 transition-all active:scale-[0.98] outline-none ${
          disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
        } ${buttonClassName}`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-lg shrink-0 leading-none" role="img" aria-label={selectedCountry?.name || 'country'}>
            {selectedCountry?.flag || '🌐'}
          </span>
          <span dir="ltr" className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100 shrink-0 font-mono">
            {effectiveDialCode}
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
            dropdownOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {dropdownOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className={`absolute top-full mt-2 ${
              dropdownAlign === 'end' ? 'end-0' : 'start-0'
            } w-64 sm:w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col z-50 text-start`}
          >
            <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-slate-50/60 dark:bg-slate-900/60">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isRtl ? 'ابحث عن بلد أو رمز...' : 'Search country or code...'}
                className="w-full bg-transparent border-none text-slate-800 dark:text-white text-xs sm:text-sm outline-none placeholder-slate-400"
                onClick={(e) => e.stopPropagation()}
              />
              {(loadingCountries || isSearchingBackend) && (
                <Loader2 className="w-3.5 h-3.5 text-[#00695C] animate-spin shrink-0" />
              )}
            </div>

            <div className="max-h-60 overflow-y-auto py-1 divide-y divide-slate-50 dark:divide-slate-800/40">
              {filteredCountries.length > 0 ? (
                filteredCountries.map((country, idx) => {
                  const dial = resolveDialCode(country)
                  const cleanVal = effectiveDialCode.replace(/^\+/, '')
                  const isSelected = dial === effectiveDialCode || dial.replace(/^\+/, '') === cleanVal
                  const name = getCountryName(country, isRtl)
                  return (
                    <button
                      key={`${country.id || country._id || country.code || name}-${dial}-${idx}`}
                      type="button"
                      onClick={() => handleSelect(country)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs sm:text-sm transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 text-start group cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 font-bold text-[#00695C] dark:text-emerald-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg shrink-0 group-hover:scale-110 transition-transform" role="img" aria-label={name}>
                          {country.flag || '🌍'}
                        </span>
                        <span className="truncate pr-1.5 font-medium">{name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          dir="ltr"
                          className={`text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-semibold font-mono border ${
                            isSelected
                              ? 'bg-[#00695C] text-white border-transparent'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/50 dark:border-slate-700/50'
                          }`}
                        >
                          {dial}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#00695C] dark:text-emerald-400 shrink-0" />}
                      </div>
                    </button>
                  )
                })
              ) : (
                <div className="p-4 text-center text-xs text-slate-400">
                  {loadingCountries
                    ? (isRtl ? 'جاري التحميل...' : 'Loading countries...')
                    : (isRtl ? 'لم يتم العثور على نتائج' : 'No countries found')}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
