import React, { useMemo } from 'react';
import { User, Calendar, Mail, GraduationCap, Save, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { sortCountries } from '@/shared/utils/countryUtils';
import CountrySelect from '@/shared/components/CountrySelect.jsx';
import DialCodeSelect from '@/shared/components/DialCodeSelect.jsx';

export default React.memo(function StudentEditProfileForm({
  formData,
  onFormChange,
  countryCodes = [],
  countries = [],
  academicLevel = '-',
  email = '-',
  onSubmit,
  isSaving = false,
}) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const sortedCountries = useMemo(
    () => sortCountries(countries, isRtl),
    [countries, isRtl]
  );
  const selectedCountryId = useMemo(() => {
    if (!formData.country) return '';
    const raw = typeof formData.country === 'object' && formData.country !== null
      ? (formData.country.id || formData.country._id || formData.country.name)
      : String(formData.country).trim();
    const match = sortedCountries.find((c) => {
      const cid = c.id || c._id;
      return cid === raw ||
        c.name === raw ||
        c.nameEn === raw ||
        (c.code && c.code.toUpperCase() === raw.toUpperCase()) ||
        (c.name && raw.includes(c.name)) ||
        (c.nameEn && raw.toLowerCase().includes(c.nameEn.toLowerCase()));
    });
    return match ? (match.id || match._id) : raw;
  }, [formData.country, sortedCountries]);
  return (
    <form
      onSubmit={onSubmit}
      className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-100 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6 text-start"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-white">
        <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-[#005953] dark:text-emerald-300 flex items-center justify-center shrink-0">
          <User size={17} />
        </div>
        <div>
          <h3 className="text-base font-black">
            {t('studentDashboard.profile.editProfileTitle', 'تعديل البيانات الشخصية')}
          </h3>
          <p className="text-xs text-slate-400 font-semibold mt-0.5">
            {t('studentDashboard.settings.subtitle', 'إدارة معلومات حسابك وبيانات الاتصال')}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-700 dark:text-slate-300 block">
            {t('studentDashboard.profile.fullNameAr', 'الاسم الكامل')} *
          </label>
          <input
            type="text"
            required
            value={formData.name || ''}
            onChange={(e) => onFormChange('name', e.target.value)}
            className="w-full bg-[#f8faf9] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-[#005953] focus:bg-white dark:focus:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm font-semibold placeholder:text-slate-400"
            placeholder={isRtl ? 'عمر أحمد' : 'Omar Ahmed'}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-700 dark:text-slate-300 block">
            {t('studentDashboard.profile.fullNameEn', 'الاسم بالإنجليزية (اختياري)')}
          </label>
          <input
            type="text"
            value={formData.nameEn || ''}
            onChange={(e) => onFormChange('nameEn', e.target.value)}
            dir="ltr"
            className="w-full bg-[#f8faf9] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-[#005953] focus:bg-white dark:focus:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm font-semibold placeholder:text-slate-400"
            placeholder="Omar Ahmed"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-700 dark:text-slate-300 block">
            {t('studentDashboard.profile.phone', 'رقم الهاتف')} *
          </label>
          <div className="flex gap-2.5 items-center" dir="ltr">
            <DialCodeSelect
              countries={countryCodes.length > 0 ? countryCodes : countries}
              value={formData.countryDialCode || '+966'}
              onChange={(dial) => onFormChange('countryDialCode', dial || '+966')}
              dropdownAlign="start"
              buttonClassName="bg-[#f8faf9] dark:bg-slate-800 border-slate-200 dark:border-slate-700"
            />
            <input
              type="tel"
              required
              value={formData.phone || ''}
              onChange={(e) => onFormChange('phone', e.target.value)}
              className="flex-1 bg-[#f8faf9] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-[#005953] focus:bg-white dark:focus:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm font-semibold placeholder:text-slate-400 font-mono"
              placeholder="501234567"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-700 dark:text-slate-300 block">
            {t('studentDashboard.profile.country', 'الدولة')} *
          </label>
          <CountrySelect
            countries={sortedCountries}
            value={selectedCountryId}
            onChange={(val) => onFormChange('country', val)}
            getOptionValue={(c) => String(c.id || c._id || '')}
            placeholder={t('studentDashboard.profile.selectCountry', 'اختر الدولة')}
            buttonClassName="bg-[#f8faf9] dark:bg-slate-800 border-slate-200 dark:border-slate-700"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-700 dark:text-slate-300 block flex items-center gap-1.5">
            <Calendar size={13} className="text-[#005953]" />
            <span>{t('studentDashboard.profile.birthDate', 'تاريخ الميلاد')} *</span>
          </label>
          <input
            type="date"
            required
            value={formData.birthDate || ''}
            onChange={(e) => onFormChange('birthDate', e.target.value)}
            className="w-full bg-[#f8faf9] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-[#005953] focus:bg-white dark:focus:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl py-3 px-4 outline-none transition-all text-sm font-semibold cursor-pointer"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Mail size={13} className="text-slate-400" />
              <span>{t('studentDashboard.profile.email', 'البريد الإلكتروني')}</span>
            </label>
            <span className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
              <Lock size={11} />
              <span>{isRtl ? 'ثابت' : 'Fixed'}</span>
            </span>
          </div>
          <input
            type="email"
            disabled
            value={email}
            dir="ltr"
            className="w-full bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-slate-500 dark:text-slate-400 rounded-2xl py-3 px-4 outline-none text-sm font-semibold cursor-not-allowed select-none font-mono"
          />
          <p className="text-[11px] text-slate-400 font-semibold">
            {t('studentDashboard.profile.emailFixedNotice', 'البريد الإلكتروني مرتبط بحسابك ولا يمكن تعديله')}
          </p>
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <GraduationCap size={14} className="text-slate-400" />
            <span>{t('studentDashboard.profile.academicLevel', 'المستوى الدراسي')}</span>
          </label>
          <span className="flex items-center gap-1 text-[11px] font-bold text-slate-400">
            <Lock size={11} />
            <span>{isRtl ? 'ثابت' : 'Fixed'}</span>
          </span>
        </div>
        <input
          type="text"
          disabled
          value={academicLevel}
          className="w-full bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-slate-500 dark:text-slate-400 rounded-2xl py-3 px-4 outline-none text-sm font-semibold cursor-not-allowed select-none"
        />
        <p className="text-[11px] text-slate-400 font-semibold">
          {t('studentDashboard.profile.levelFixedNotice', 'المستوى الدراسي محدد وثابت من قِبل الإدارة والمعلم')}
        </p>
      </div>
      <div className="pt-2 flex justify-start">
        <button
          type="submit"
          disabled={isSaving}
          className="flex items-center gap-2 px-6 py-3 bg-[#005953] hover:bg-[#004843] active:scale-[0.98] text-white rounded-2xl text-xs sm:text-sm font-black transition-all shadow-xs cursor-pointer disabled:opacity-50"
        >
          <Save size={15} />
          <span>{isSaving ? t('studentDashboard.profile.saving', 'جاري الحفظ...') : t('studentDashboard.profile.saveChanges', 'حفظ التغييرات')}</span>
        </button>
      </div>
    </form>
  );
});
