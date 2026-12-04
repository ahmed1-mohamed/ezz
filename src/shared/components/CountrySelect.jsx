import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Search, Check, Globe, Loader2 } from 'lucide-react'
import {
  fetchCountries,
  sortCountries,
  getCountryName,
  normalizeCountries,
  searchCountriesBackend,
} from '@/shared/utils/countryUtils'

const defaultGetOptionValue = (c) => String(c?.id || c?._id || c?.code || '')

export default function CountrySelect({
  value = '',
  onChange,
  countries,
  getOptionValue = defaultGetOptionValue,
  placeholder,
  emptyOptionLabel,
  disabled = false,
  error = false,
  className = '',
  buttonClassName = '',
  showGlobeIcon = false,
  dropdownAlign = 'start',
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
        console.warn('CountrySelect backend search failed:', err)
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
        console.error('CountrySelect fetchCountries error:', err)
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
    return sortCountries(source, isRtl)
  }, [hasExternalCountries, countries, internalCountries, isRtl])

  const filteredCountries = useMemo(() => {
    const list = searchResults !== null ? searchResults : normalizedList
    return sortCountries(list, isRtl)
  }, [searchResults, normalizedList, isRtl])

  const selectedCountry = useMemo(() => {
    if (value === undefined || value === null || value === '') return null
    const valStr = String(value)
    return (
      normalizedList.find((c) => String(getOptionValue(c)) === valStr) ||
      normalizedList.find(
        (c) =>
          String(c.id || '') === valStr ||
          String(c._id || '') === valStr ||
          String(c.code || '').toLowerCase() === valStr.toLowerCase() ||
          String(c.name || '').toLowerCase() === valStr.toLowerCase() ||
          String(c.nameEn || '').toLowerCase() === valStr.toLowerCase()
      ) ||
      null
    )
  }, [normalizedList, value, getOptionValue])

  const displayLabel = useMemo(() => {
    if (selectedCountry) {
      return getCountryName(selectedCountry, isRtl)
    }
    if (value && typeof value === 'string' && !/^[a-f0-9]{24}$/i.test(value)) {
      return value
    }
    if (emptyOptionLabel && !value) {
      return emptyOptionLabel
    }
    return placeholder || (isRtl ? '-- اختر الدولة --' : '-- Select Country --')
  }, [selectedCountry, value, emptyOptionLabel, placeholder, isRtl])

  const handleSelect = (newVal, countryObj) => {
    setDropdownOpen(false)
    setSearchTerm('')
    setSearchResults(null)
    if (onChange) {
      onChange(newVal, countryObj)
    }
  }

  return (
    <div ref={containerRef} className={`relative w-full text-start ${className}`} dir={isRtl ? 'rtl' : 'ltr'}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) setDropdownOpen((prev) => !prev)
        }}
        className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl border text-xs sm:text-sm font-medium bg-slate-50/50 dark:bg-slate-800 text-slate-900 dark:text-white transition-all outline-none focus:ring-2 focus:ring-[#00695C] dark:focus:ring-emerald-500 ${
          error
            ? 'border-rose-400 bg-rose-50/30 dark:border-rose-600'
            : 'border-slate-200 dark:border-slate-700 hover:border-[#00695C]/40 dark:hover:border-emerald-500/40'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} ${buttonClassName}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {selectedCountry?.flag ? (
            <span className="text-lg shrink-0 leading-none" role="img" aria-label={displayLabel}>
              {selectedCountry.flag}
            </span>
          ) : showGlobeIcon ? (
            <Globe size={18} className="text-slate-400 shrink-0" />
          ) : null}
          <span
            className={`truncate ${
              selectedCountry || (value && !emptyOptionLabel)
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {displayLabel}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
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
            } w-full min-w-[15rem] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col z-50 text-start`}
          >
            <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-slate-50/60 dark:bg-slate-900/60">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isRtl ? 'ابحث عن الدولة...' : 'Search country...'}
                className="w-full bg-transparent border-none text-slate-800 dark:text-white text-xs sm:text-sm outline-none placeholder-slate-400"
                onClick={(e) => e.stopPropagation()}
              />
              {(loadingCountries || isSearchingBackend) && (
                <Loader2 className="w-3.5 h-3.5 text-[#00695C] animate-spin shrink-0" />
              )}
            </div>

            <div className="max-h-60 overflow-y-auto py-1 divide-y divide-slate-50 dark:divide-slate-800/40">
              {emptyOptionLabel && (
                <button
                  type="button"
                  onClick={() => handleSelect('', null)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs sm:text-sm transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 text-start cursor-pointer ${
                    !value
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 font-bold text-[#00695C] dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className="truncate">{emptyOptionLabel}</span>
                  {!value && <Check className="w-3.5 h-3.5 text-[#00695C] dark:text-emerald-400 shrink-0" />}
                </button>
              )}

              {filteredCountries.length > 0 ? (
                filteredCountries.map((country, idx) => {
                  const optVal = String(getOptionValue(country))
                  const isSelected = Boolean(value) && optVal === String(value)
                  const name = getCountryName(country, isRtl)
                  return (
                    <button
                      key={`${optVal || country.code || name}-${idx}`}
                      type="button"
                      onClick={() => handleSelect(optVal, country)}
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
                        <span className="truncate font-medium">{name}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#00695C] dark:text-emerald-400 shrink-0" />}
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
