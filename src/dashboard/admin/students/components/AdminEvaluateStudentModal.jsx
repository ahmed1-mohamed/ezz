import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Star, BookOpen, GraduationCap, Calendar, User, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Spinner from '@/shared/components/Spinner';
import { showSuccessToast, showErrorToast } from '@/shared/utils/sweetAlert';
import { getApiErrorText } from '@/shared/utils/errorHandler';
import { adminStudentEvaluationsApi } from '@/shared/services/api/adminStudentEvaluationsApi';

function AdminEvaluateStudentModalContent({
  target,
  isRtl,
  t,
  onClose,
  onSuccess,
}) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const session = target.session;
  const student = target.student;
  const activeStars = hoverRating || rating;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!session?.id || !student?.id || isSubmitting) return;
    if (!rating || rating < 1 || rating > 5) {
      showErrorToast(
        t('adminStudentEvaluations.modal.ratingRequired', 'يرجى اختيار التقييم من 1 إلى 5 نجوم'),
      );
      return;
    }

    try {
      setIsSubmitting(true);
      await adminStudentEvaluationsApi.createEvaluation(session.id, {
        student: student.id,
        rating: Number(rating),
        notes: notes.trim() || undefined,
      });
      showSuccessToast(
        t('adminStudentEvaluations.modal.successToast', 'تم حفظ تقييم الطالب بنجاح'),
      );
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      showErrorToast(
        getApiErrorText(
          err,
          t('adminStudentEvaluations.modal.errorToast', 'تعذر حفظ التقييم، حاول مرة أخرى'),
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const sessionTitle =
    session?.title ||
    (session?.sessionNumber
      ? `${t('adminStudentEvaluations.pending.sessionDefault', 'حصة دراسية')} #${session.sessionNumber}`
      : t('adminStudentEvaluations.pending.sessionDefault', 'حصة دراسية'));

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      dir={isRtl ? 'rtl' : 'ltr'}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 bg-gradient-to-br from-[#0f7a6c]/10 via-transparent to-amber-500/5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0f7a6c] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#0f7a6c]/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {t('adminStudentEvaluations.modal.title', 'تقييم الطالب في الحصة')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {t(
                  'adminStudentEvaluations.modal.subtitle',
                  'يتم احتساب التقييم ضمن سجل الطالب ومعدل تقييمه، وإخفاؤه من قائمة الانتظار',
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-[#0f7a6c] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-slate-400 block">
                  {t('adminStudentEvaluations.modal.studentLabel', 'الطالب')}
                </span>
                <span className="font-bold text-slate-800 dark:text-white truncate block">
                  {student?.name || '-'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-slate-400 block">
                  {t('adminStudentEvaluations.modal.teacherLabel', 'معلم الحصة')}
                </span>
                <span className="font-bold text-slate-800 dark:text-white truncate block">
                  {session?.teacher?.name || '-'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-slate-400 block">
                  {t('adminStudentEvaluations.modal.groupLabel', 'المجموعة')}
                </span>
                <span className="font-bold text-slate-800 dark:text-white truncate block">
                  {session?.group?.name || '-'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-slate-400 block">
                  {t('adminStudentEvaluations.modal.sessionLabel', 'الحصة')}
                </span>
                <span className="font-bold text-slate-800 dark:text-white truncate block" title={sessionTitle}>
                  {sessionTitle} ({session?.date || '-'})
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
              {t('adminStudentEvaluations.modal.ratingLabel', 'التقييم العام (من 1 إلى 5 نجوم)')}
            </label>
            <div className="flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl bg-amber-50/40 dark:bg-amber-950/10 border border-amber-200/60 dark:border-amber-800/30">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((starVal) => {
                  const filled = starVal <= activeStars;
                  return (
                    <button
                      key={starVal}
                      type="button"
                      onMouseEnter={() => setHoverRating(starVal)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(starVal)}
                      className="p-1.5 rounded-xl transition-transform hover:scale-110 active:scale-95 cursor-pointer focus:outline-none"
                      aria-label={`${starVal} stars`}
                    >
                      <Star
                        className={`w-8 h-8 transition-colors ${
                          filled
                            ? 'text-amber-400 fill-amber-400 drop-shadow-xs'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                {t(`adminStudentEvaluations.modal.ratingDescriptions.${activeStars}`, '')}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
              {t('adminStudentEvaluations.modal.notesLabel', 'ملاحظات الإدارة (اختياري)')}
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t(
                'adminStudentEvaluations.modal.notesPlaceholder',
                'اكتب ملاحظاتك حول مستوى الطالب ومشاركته في الحصة...',
              )}
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40 focus:border-[#0f7a6c] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {t('adminStudentEvaluations.modal.cancel', 'إلغاء')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-2xl bg-[#0f7a6c] hover:bg-[#0c6156] text-white text-xs font-black shadow-md shadow-[#0f7a6c]/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting && <Spinner className="w-4 h-4 border-white" />}
              <span>
                {isSubmitting
                  ? t('adminStudentEvaluations.modal.submitting', 'جاري الحفظ...')
                  : t('adminStudentEvaluations.modal.submit', 'حفظ التقييم')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
}

export default function AdminEvaluateStudentModal({
  isOpen,
  target,
  onClose,
  onSuccess,
}) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;

  if (!isOpen || !target?.session || !target?.student) return null;

  return (
    <AdminEvaluateStudentModalContent
      key={`${target.session.id}-${target.student.id}`}
      target={target}
      isRtl={isRtl}
      t={t}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
