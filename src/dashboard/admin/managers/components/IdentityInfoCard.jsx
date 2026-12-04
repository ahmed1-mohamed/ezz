import { useState, useRef, useMemo } from 'react'
import { Camera, Image as ImageIcon } from 'lucide-react'
import { sortCountries } from '@/shared/utils/countryUtils'
import CountrySelect from '@/shared/components/CountrySelect.jsx'
import DialCodeSelect from '@/shared/components/DialCodeSelect.jsx'

export default function IdentityInfoCard({
  formData,
  onChange,
  onPhotoChange,
  t,
  countries = [],
  isRtl
}) {
  const fileInputRef = useRef(null)
  const [photoPreview, setPhotoPreview] = useState(formData.photoUrl || null)
  const sortedCountries = useMemo(() => {
    return sortCountries(countries, isRtl)
  }, [countries, isRtl])
  const handlePhotoClick = () => {
    fileInputRef.current?.click()
  }
  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      const previewUrl = URL.createObjectURL(file)
      setPhotoPreview(previewUrl)
      onPhotoChange(file, previewUrl)
    }
  }
  const selectCountryCode = (country) => {
    const pfx = String(country.dialCode || country.phoneCode || country.code || '');
    const prefixWithPlus = pfx.startsWith('+') ? pfx : `+${pfx}`;
    onChange('phonePrefix', prefixWithPlus)
    const countryId = country.id || country._id
    if (!formData.countryId && countryId) {
      onChange('countryId', countryId)
    }
  }
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/80 p-6 shadow-soft space-y-6">
      <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
        <span>{t('adminDashboard.managers.addSupervisorScreen.identityTitle', '1- معلومات الهوية')}</span>
      </h3>
      <div className="flex flex-col items-center justify-center space-y-3">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          className="hidden"
          aria-label={t('adminDashboard.managers.addSupervisorScreen.photoLabel', 'صورة شخصية')}
        />
        <button
          type="button"
          aria-label={t('adminDashboard.managers.addSupervisorScreen.photoLabel', 'صورة شخصية')}
          onClick={handlePhotoClick}
          className="relative group cursor-pointer flex flex-col items-center justify-center w-36 h-36 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-[#f9fbfb] dark:bg-slate-950/40 hover:border-brand-500 hover:bg-brand-50/10 transition-all overflow-hidden"
        >
          {photoPreview ? (
            <>
              <img
                src={photoPreview}
                alt="Profile Preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <Camera size={24} />
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 group-hover:text-brand-500 transition-colors p-4 text-center">
              <ImageIcon size={32} className="mb-2 text-slate-300 group-hover:text-brand-400" />
              <span className="text-xs font-semibold leading-relaxed">
                {isRtl ? 'اضغط لرفع صورة المشرف' : 'Click to upload supervisor image'}
              </span>
            </div>
          )}
        </button>
        <span className="text-xs font-bold text-slate-400 dark:text-slate-500" aria-hidden="true">
          {t('adminDashboard.managers.addSupervisorScreen.photoLabel', 'صورة شخصية')}
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label htmlFor="nameEnInput" className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
            {isRtl ? 'الاسم باللغة الإنجليزية' : 'Full Name (English)'}
          </label>
          <input
            id="nameEnInput"
            type="text"
            required
            value={formData.nameEn || ''}
            onChange={(e) => onChange('nameEn', e.target.value)}
            className="w-full bg-[#f3f7f6] dark:bg-slate-950 border border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm"
            dir="ltr"
          />
        </div>
        <div>
          <label htmlFor="nameArInput" className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
            {isRtl ? 'الاسم باللغة العربية' : 'Full Name (Arabic)'}
          </label>
          <input
            id="nameArInput"
            type="text"
            required
            value={formData.name || ''}
            onChange={(e) => onChange('name', e.target.value)}
            className="w-full bg-[#f3f7f6] dark:bg-slate-950 border border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm"
          />
        </div>
      </div>
      <div>
        <label htmlFor="emailInput" className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
          {t('adminDashboard.managers.addSupervisorScreen.email', 'عنوان البريد الإلكتروني')}
        </label>
        <input
          id="emailInput"
          type="email"
          required
          value={formData.email || ''}
          onChange={(e) => onChange('email', e.target.value)}
          className="w-full bg-[#f3f7f6] dark:bg-slate-950 border border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm"
          dir="ltr"
        />
      </div>
      <div>
        <label htmlFor="phoneInput" className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
          {t('adminDashboard.managers.addSupervisorScreen.phone', 'رقم الهاتف')}
        </label>
        <div className="flex gap-3" dir="ltr">
          <DialCodeSelect
            countries={sortedCountries}
            value={formData.phonePrefix || ''}
            onChange={(dial, countryObj) => {
              selectCountryCode(countryObj || { dialCode: dial, code: dial })
            }}
            dropdownAlign="start"
            buttonClassName="bg-[#f3f7f6] dark:bg-slate-950 border-transparent"
          />
          <input
            id="phoneInput"
            type="tel"
            required
            value={formData.phone || ''}
            onChange={(e) => onChange('phone', e.target.value)}
            className="flex-1 bg-[#f3f7f6] dark:bg-slate-950 border border-transparent focus:border-brand-500 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
          {isRtl ? 'الدولة' : 'Country'}
        </label>
        <CountrySelect
          countries={sortedCountries}
          value={formData.countryId || ''}
          onChange={(val) => onChange('countryId', val)}
          getOptionValue={(c) => String(c.id || c._id || '')}
          placeholder={isRtl ? 'اختر الدولة' : 'Select Country'}
          buttonClassName="bg-[#f3f7f6] dark:bg-slate-950 border-transparent"
        />
      </div>
    </div>
  )
}