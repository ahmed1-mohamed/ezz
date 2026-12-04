import { useRef, useState } from 'react'
import CountrySelect from '@/shared/components/CountrySelect.jsx'
import DialCodeSelect from '@/shared/components/DialCodeSelect.jsx'

export default function ParentPersonalInfoSection({
  formData,
  handleChange,
  isRtl = true,
  selectedCountryCode,
  setSelectedCountryCode,
  countryCodesList = [],
  countriesList = [],
  phoneVal,
  setPhoneVal,
  onImageChange,
}) {
  const fileInputRef = useRef(null)
  const [failedSrc, setFailedSrc] = useState(null)
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0]
    if (file && onImageChange) {
      onImageChange(file)
    }
  }
  const avatarName = isRtl ? formData.name : (formData.nameEn || formData.name)
  const avatarInitial = avatarName ? avatarName.trim().charAt(0) : '?'
  const imageSrc = formData.profileImage
  const canShowImage = typeof imageSrc === 'string' && imageSrc.trim() && failedSrc !== imageSrc
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-100 dark:border-slate-800/80 shadow-soft space-y-6">
      <h3 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white text-start">
        {isRtl ? 'البيانات الشخصية' : 'Personal Information'}
      </h3>
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#00594C] text-white flex items-center justify-center font-bold text-2xl sm:text-3xl shrink-0 overflow-hidden shadow-xs">
          {canShowImage ? (
            <img src={imageSrc} alt="" onError={() => setFailedSrc(imageSrc)} className="w-full h-full object-cover" />
          ) : (
            <span>{avatarInitial}</span>
          )}
        </div>
        <div className="text-start">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-2.5 bg-[#00594C] hover:bg-[#004742] text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-xs cursor-pointer active:scale-95"
          >
            {isRtl ? 'تغيير الصورة' : 'Change Photo'}
          </button>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5 font-medium">
            {isRtl ? 'الحد الأقصى 5 ميجابايت JPG أو PNG' : 'Max 5MB JPG or PNG'}
          </p>
        </div>
      </div>
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="order-2 md:order-1 text-start">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
              {isRtl ? 'الاسم بالإنجليزية' : 'English Name'}
            </label>
            <input
              type="text"
              value={formData.nameEn || ''}
              onChange={(e) => handleChange('nameEn', e.target.value)}
              placeholder="Nora ahmed"
              dir="ltr"
              className="w-full bg-[#f3f7f6] dark:bg-slate-950/80 border border-transparent focus:border-[#00594C]/30 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3.5 px-4 outline-none transition-all text-sm placeholder-slate-400"
            />
          </div>
          <div className="order-1 md:order-2 text-start">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
              {isRtl ? 'الإسم بالعربية' : 'Arabic Name'}
            </label>
            <input
              type="text"
              value={formData.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder={isRtl ? 'نورة أحمد' : 'Nora Ahmed'}
              className="w-full bg-[#f3f7f6] dark:bg-slate-950/80 border border-transparent focus:border-[#00594C]/30 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3.5 px-4 outline-none transition-all text-sm placeholder-slate-400 text-start"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="order-2 md:order-1 text-start">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
              {isRtl ? 'رقم الهاتف' : 'Phone Number'}
            </label>
            <div className="flex gap-2.5" dir="ltr">
              <DialCodeSelect
                countries={countryCodesList.length > 0 ? countryCodesList : countriesList}
                value={selectedCountryCode?.code || selectedCountryCode?.dialCode || ''}
                onChange={(dial, countryObj) => {
                  const matched = countryCodesList.find(
                    (c) => (c.code || c.dialCode) === dial
                  ) || countryObj || { code: dial, dialCode: dial, flag: '🌍' }
                  if (setSelectedCountryCode) setSelectedCountryCode(matched)
                }}
                dropdownAlign="start"
                buttonClassName="bg-[#f3f7f6] dark:bg-slate-950/80 border-transparent"
              />
              <input
                type="tel"
                value={phoneVal}
                onChange={(e) => setPhoneVal(e.target.value)}
                placeholder="501234567"
                className="flex-1 bg-[#f3f7f6] dark:bg-slate-950/80 border border-transparent focus:border-[#00594C]/30 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3.5 px-4 outline-none transition-all text-sm placeholder-slate-400 font-mono"
              />
            </div>
          </div>
          <div className="order-1 md:order-2 text-start">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
              {isRtl ? 'البريد الإلكتروني' : 'Email'}
            </label>
            <input
              type="email"
              value={formData.email || ''}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="name@example.com"
              dir="ltr"
              className="w-full bg-[#f3f7f6] dark:bg-slate-950/80 border border-transparent focus:border-[#00594C]/30 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3.5 px-4 outline-none transition-all text-sm placeholder-slate-400"
            />
          </div>
        </div>
        <div className="text-start">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">
            {isRtl ? 'الدولة' : 'Country'}
          </label>
          <CountrySelect
            countries={countriesList}
            value={formData.country || ''}
            onChange={(val) => handleChange('country', val)}
            getOptionValue={(c) => String(c.id || c._id || c.name || '')}
            placeholder={isRtl ? 'اختر الدولة' : 'Select Country'}
            buttonClassName="bg-[#f3f7f6] dark:bg-slate-950/80 border-transparent py-3.5"
          />
        </div>
      </div>
    </div>
  )
}
