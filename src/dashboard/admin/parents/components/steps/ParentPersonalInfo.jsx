import { Upload } from 'lucide-react'
import CountrySelect from '@/shared/components/CountrySelect.jsx'
import DialCodeSelect from '@/shared/components/DialCodeSelect.jsx'

export default function ParentPersonalInfo({
  formData,
  handleChange,
  isRtl,
  fileInputRef,
  handleImageSelect,
  selectedCountryCode,
  phoneVal,
  setPhoneVal,
  dynamicCountryCodes = [],
  countries = [],
  setSelectedCountryCode,
  initial
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800/80 p-6 shadow-soft space-y-6">
      <h3 className="text-base font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800/60 pb-3 text-start">
        {isRtl ? 'البيانات الشخصية' : 'Personal Details'}
      </h3>
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <div className="h-20 w-20 rounded-full bg-brand-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
            {formData.profileImage ? (
              <img src={formData.profileImage} alt="" className="w-full h-full object-cover rounded-full" />
            ) : (
              <span>{initial}</span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl transition-all cursor-pointer"
        >
          <Upload size={14} />
          <span>{isRtl ? 'تغيير الصورة' : 'Change Photo'}</span>
        </button>
        <p className="text-xs text-slate-400">
          {isRtl ? 'اختياري · الحد الأقصى 5 ميجابايت، PNG أو JPG' : 'Optional · Max 5MB, PNG or JPG'}
        </p>
        <input ref={fileInputRef} type="file" className="hidden" accept="image/*" onChange={handleImageSelect} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 text-start">
            {isRtl ? 'الاسم بالإنجليزية *' : 'Name in English *'}
          </label>
          <input
            type="text"
            value={formData.nameEn}
            onChange={(e) => handleChange('nameEn', e.target.value)}
            placeholder="Khaled Al-Mansour"
            dir="ltr"
            className="w-full bg-[#f3f7f6] dark:bg-slate-950 border border-transparent focus:border-brand-500/20 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm placeholder-slate-405"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 text-start">
            {isRtl ? 'الاسم بالعربية *' : 'Name in Arabic *'}
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            placeholder={isRtl ? 'خالد المنصور' : 'Khaled Al-Mansour'}
            className="w-full bg-[#f3f7f6] dark:bg-slate-950 border border-transparent focus:border-brand-500/20 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm placeholder-slate-405 text-start"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 text-start">
            {isRtl ? 'رقم الهاتف *' : 'Phone Number *'}
          </label>
          <div className="flex gap-2" dir="ltr">
            <DialCodeSelect
              countries={dynamicCountryCodes.length > 0 ? dynamicCountryCodes : countries}
              value={selectedCountryCode?.dialCode || selectedCountryCode?.code || ''}
              onChange={(dial, countryObj) => {
                const matched = dynamicCountryCodes.find(
                  (c) => (c.dialCode || c.code) === dial || (countryObj?.id && c.id === countryObj.id)
                ) || countryObj || { dialCode: dial, code: dial, flag: '🌍' }
                if (setSelectedCountryCode) setSelectedCountryCode(matched)
              }}
              dropdownAlign="start"
              buttonClassName="bg-[#f3f7f6] dark:bg-slate-950 border-transparent"
            />
            <input
              type="tel"
              value={phoneVal}
              onChange={(e) => setPhoneVal(e.target.value)}
              placeholder="501234567"
              className="flex-1 bg-[#f3f7f6] dark:bg-slate-950 border border-transparent focus:border-brand-500/20 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm placeholder-slate-405"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 text-start">
            {isRtl ? 'البريد الإلكتروني *' : 'Email Address *'}
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder="khalid@email.com"
            dir="ltr"
            className="w-full bg-[#f3f7f6] dark:bg-slate-950 border border-transparent focus:border-brand-500/20 focus:bg-white dark:focus:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm placeholder-slate-405"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 text-start">
          {isRtl ? 'البلد *' : 'Country *'}
        </label>
        <CountrySelect
          countries={countries}
          value={formData.country}
          onChange={(val) => handleChange('country', val)}
          getOptionValue={(c) => String(c._id || c.id || c.name || '')}
          placeholder={isRtl ? 'اختر الدولة' : 'Select Country'}
          buttonClassName="bg-[#f3f7f6] dark:bg-slate-950 border-transparent"
        />
      </div>
    </div>
  )
}
