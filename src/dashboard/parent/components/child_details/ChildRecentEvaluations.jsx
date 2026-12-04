import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { parentApi } from '@/shared/services/api/parentApi';

export default function ChildRecentEvaluations({ childId, initialEvaluations }) {
  const { t } = useTranslation();
  const [evaluations, setEvaluations] = useState(initialEvaluations || []);
  const [isLoading, setIsLoading] = useState(!initialEvaluations);
  const [prevInitialEvaluations, setPrevInitialEvaluations] = useState(initialEvaluations);
  if (prevInitialEvaluations !== initialEvaluations) {
    setPrevInitialEvaluations(initialEvaluations);
    if (initialEvaluations && initialEvaluations.length > 0) {
      setEvaluations(initialEvaluations);
      setIsLoading(false);
    }
  }
  useEffect(() => {
    if (initialEvaluations && initialEvaluations.length > 0) return;
    let isMounted = true;
    Promise.resolve().then(async () => {
      if (!isMounted) return;
      setIsLoading(true);
      const res = await parentApi.fetchStudentEvaluations({ student: childId });
      if (isMounted) {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setEvaluations(res.data);
        } else {
          setEvaluations([]);
        }
        setIsLoading(false);
      }
    });
    return () => { isMounted = false; };
  }, [childId, initialEvaluations]);
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700">
      <h3 className="font-bold text-slate-800 dark:text-slate-100 mb-6">
        {t('parentDashboard.childrenDetails.recentEvaluationsTitle', 'التقييمات الأخيرة')}
      </h3>
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-700/50 animate-pulse" />
          ))}
        </div>
      ) : evaluations.length === 0 ? (
        <div className="text-center py-6 text-slate-500 dark:text-slate-400 text-sm">
          {t('parentDashboard.childrenDetails.noEvaluations', 'لا توجد تقييمات مسجلة حتى الآن')}
        </div>
      ) : (
        <div className="space-y-4">
          {evaluations.map((evalItem, idx) => {
            const rawTitle = evalItem.sessionData?.title || evalItem.title || evalItem.subject || evalItem.notes || evalItem.comment || t('parentDashboard.childrenDetails.evaluation', 'تقييم الحصة');
            const safeTitle = typeof rawTitle === 'object' && rawTitle !== null ? (rawTitle.ar || rawTitle.en || rawTitle.name || '') : String(rawTitle || '');
            const teacherRaw = evalItem.teacherData?.name || evalItem.teacherName || evalItem.teacher;
            const safeTeacher = typeof teacherRaw === 'object' && teacherRaw !== null
              ? (teacherRaw.name || teacherRaw.fullName || teacherRaw.ar || teacherRaw.en || '')
              : String(teacherRaw || '');
            const rawDate = evalItem.sessionData?.date || evalItem.date || evalItem.createdAt?.slice(0, 10);
            const safeDate = typeof rawDate === 'object' && rawDate !== null ? '' : String(rawDate || '');
            const ratingValue = typeof evalItem.rating === 'object' ? '-' : String(evalItem.rating ?? evalItem.score ?? '-');
            const isByAdmin = evalItem?.evaluatedByRole === 'admin';
            return (
              <div
                key={evalItem.id || evalItem._id || idx}
                className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-700"
              >
                <div className="text-start">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                      {safeTitle}
                    </h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        isByAdmin
                          ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200/70 dark:border-indigo-800/60'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60'
                      }`}
                    >
                      {isByAdmin
                        ? t('parent.childrenList.evaluatedByAdmin', 'بواسطة الإدارة')
                        : t('parent.childrenList.evaluatedByTeacher', 'بواسطة المعلم')}
                    </span>
                  </div>
                  {safeTeacher && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {safeTeacher}
                    </p>
                  )}
                  {safeDate && (
                    <p className="text-[10px] text-slate-400 mt-0.5">{safeDate}</p>
                  )}
                </div>
                <div className="text-emerald-500 font-bold text-xl">
                  {ratingValue}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
