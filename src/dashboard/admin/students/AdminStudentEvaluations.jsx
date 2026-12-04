import { useState, useMemo } from 'react';
import {
  Star,
  Clock,
  CheckCircle2,
  ShieldCheck,
  GraduationCap,
  Search,
  RotateCcw,
  Calendar,
  BookOpen,
  Award,
  Sparkles,
  Users,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Quote,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import useDebounce from '@/shared/hooks/useDebounce';
import { useAdminPermissions } from '@/shared/hooks/useAdminPermissions';
import { adminStudentEvaluationsApi } from '@/shared/services/api/adminStudentEvaluationsApi';
import { teachersApi } from '@/shared/services/api/teachersApi';
import { adminGroupsApi } from '@/shared/services/api/adminGroupsApi';
import { studentsApi } from '@/shared/services/api/studentsApi';
import AdminEvaluateStudentModal from './components/AdminEvaluateStudentModal';

function getEntityName(entity, isRtl = true) {
  if (!entity) return '';
  if (typeof entity === 'string') return entity.trim();
  const rawName = entity.name ?? entity.title ?? entity;
  if (typeof rawName === 'string') return rawName.trim();
  if (typeof rawName === 'object' && rawName !== null) {
    return (
      (isRtl ? rawName.ar || rawName.en : rawName.en || rawName.ar) ||
      rawName.name ||
      ''
    ).trim();
  }
  return '';
}

function getEntityId(entity) {
  if (!entity) return '';
  if (typeof entity === 'string') return entity;
  return String(
    entity.id ||
      entity._id ||
      entity.teacher_id ||
      entity.student_id ||
      entity.group_id ||
      '',
  );
}

function AvatarBadge({ src, name, className = 'w-10 h-10 rounded-xl' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const validSrc =
    typeof src === 'string' && src.trim() && src !== failedSrc ? src : null;
  const char = String(name || '?').trim().charAt(0) || '?';

  if (validSrc) {
    return (
      <img
        src={validSrc}
        alt={name || 'Avatar'}
        onError={() => setFailedSrc(src)}
        className={`${className} object-cover shrink-0 border border-slate-200/70 dark:border-slate-700`}
      />
    );
  }
  return (
    <div
      className={`${className} bg-[#0f7a6c]/10 text-[#0f7a6c] dark:bg-emerald-500/20 dark:text-emerald-300 flex items-center justify-center font-black shrink-0`}
    >
      {char}
    </div>
  );
}

function StarRatingRow({ rating }) {
  const count = Math.min(5, Math.max(0, Math.round(Number(rating || 0))));
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${
            i <= count
              ? 'text-amber-400 fill-amber-400'
              : 'text-slate-200 dark:text-slate-700'
          }`}
        />
      ))}
    </div>
  );
}

export default function AdminStudentEvaluations() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const queryClient = useQueryClient();
  const { hasPermission, isSuperAdmin } = useAdminPermissions();
  const canCreate = isSuperAdmin || hasPermission('student_evaluations.create');

  const [activeTab, setActiveTab] = useState('pending');

  // Pending tab filters
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingTeacherId, setPendingTeacherId] = useState('');
  const [pendingGroupId, setPendingGroupId] = useState('');
  const [pendingSessionId, setPendingSessionId] = useState('');

  // History tab filters
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTeacherId, setHistoryTeacherId] = useState('');
  const [historyGroupId, setHistoryGroupId] = useState('');
  const [historyStudentId, setHistoryStudentId] = useState('');
  const [historySource, setHistorySource] = useState('all');
  const [historyRating, setHistoryRating] = useState('all');
  const [historySearch, setHistorySearch] = useState('');
  const debouncedSearch = useDebounce(historySearch, 350);

  // Evaluate Modal
  const [evalTarget, setEvalTarget] = useState(null);

  // Lookups
  const { data: teachersRes } = useQuery({
    queryKey: ['admin-student-eval-teachers-lookup', i18n.language],
    queryFn: () => teachersApi.fetchTeachers({ limit: 200 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: groupsRes } = useQuery({
    queryKey: ['admin-student-eval-groups-lookup', i18n.language],
    queryFn: () => adminGroupsApi.fetchLocalizedGroups({ limit: 200 }),
    staleTime: 5 * 60 * 1000,
  });

  const { data: studentsRes } = useQuery({
    queryKey: ['admin-student-eval-students-lookup', i18n.language],
    queryFn: () => studentsApi.fetchStudents({ limit: 200 }),
    staleTime: 5 * 60 * 1000,
  });

  const teachersList = useMemo(() => {
    const raw = teachersRes?.data || teachersRes || [];
    return Array.isArray(raw) ? raw : [];
  }, [teachersRes]);

  const groupsList = useMemo(() => {
    const raw = groupsRes?.data || groupsRes || [];
    return Array.isArray(raw) ? raw : [];
  }, [groupsRes]);

  const studentsList = useMemo(() => {
    const raw = studentsRes?.data || studentsRes || [];
    return Array.isArray(raw) ? raw : [];
  }, [studentsRes]);

  const filteredPendingGroups = useMemo(() => {
    if (!pendingTeacherId) return groupsList;
    return groupsList.filter(
      (g) => getEntityId(g.teacher) === pendingTeacherId,
    );
  }, [groupsList, pendingTeacherId]);

  const filteredHistoryGroups = useMemo(() => {
    if (!historyTeacherId) return groupsList;
    return groupsList.filter(
      (g) => getEntityId(g.teacher) === historyTeacherId,
    );
  }, [groupsList, historyTeacherId]);

  // Pending sessions dropdown lookup (responds to Teacher & Group)
  const { data: pendingSessionsLookupRes } = useQuery({
    queryKey: [
      'admin-student-evaluations-pending-sessions-lookup',
      i18n.language,
      pendingTeacherId,
      pendingGroupId,
    ],
    queryFn: () =>
      adminStudentEvaluationsApi.fetchPendingEvaluations({
        teacher: pendingTeacherId || undefined,
        group: pendingGroupId || undefined,
        limit: 100,
      }),
    staleTime: 30 * 1000,
  });

  const pendingSessionOptions = useMemo(() => {
    const list = pendingSessionsLookupRes?.data;
    return Array.isArray(list) ? list : [];
  }, [pendingSessionsLookupRes]);

  // Pending main query
  const pendingQueryParams = useMemo(
    () => ({
      page: pendingPage,
      limit: 12,
      teacher: pendingTeacherId || undefined,
      group: pendingGroupId || undefined,
      session: pendingSessionId || undefined,
    }),
    [pendingPage, pendingTeacherId, pendingGroupId, pendingSessionId],
  );

  const {
    data: pendingRes,
    isLoading: isPendingLoading,
  } = useQuery({
    queryKey: [
      'admin-student-evaluations-pending',
      i18n.language,
      pendingQueryParams,
    ],
    queryFn: () =>
      adminStudentEvaluationsApi.fetchPendingEvaluations(pendingQueryParams),
    staleTime: 30 * 1000,
  });

  // History main query (kept active so KPI cards stay populated cleanly)
  const historyQueryParams = useMemo(
    () => ({
      page: historyPage,
      limit: 12,
      teacher: historyTeacherId || undefined,
      group: historyGroupId || undefined,
      student: historyStudentId || undefined,
      evaluatedByRole: historySource !== 'all' ? historySource : undefined,
      rating: historyRating !== 'all' ? historyRating : undefined,
      search: debouncedSearch.trim() || undefined,
    }),
    [
      historyPage,
      historyTeacherId,
      historyGroupId,
      historyStudentId,
      historySource,
      historyRating,
      debouncedSearch,
    ],
  );

  const {
    data: historyRes,
    isLoading: isHistoryLoading,
  } = useQuery({
    queryKey: [
      'admin-student-evaluations-history',
      i18n.language,
      historyQueryParams,
    ],
    queryFn: () =>
      adminStudentEvaluationsApi.fetchEvaluationsHistory(historyQueryParams),
    staleTime: 30 * 1000,
  });

  const pendingSessions = useMemo(
    () => (Array.isArray(pendingRes?.data) ? pendingRes.data : []),
    [pendingRes],
  );
  const pendingPagination = pendingRes?.pagination || {
    currentPage: 1,
    numberOfPages: 1,
  };
  const pendingSummary = pendingRes?.summary || {
    totalPendingSessions: 0,
    totalPendingStudents: 0,
  };

  const historyList = useMemo(
    () => (Array.isArray(historyRes?.data) ? historyRes.data : []),
    [historyRes],
  );
  const historyPagination = historyRes?.pagination || {
    currentPage: 1,
    numberOfPages: 1,
  };
  const stats = historyRes?.statistics || {
    totalEvaluations: 0,
    averageRating: 0,
    adminEvaluationsCount: 0,
    teacherEvaluationsCount: 0,
  };

  const hasPendingFilters = Boolean(
    pendingTeacherId || pendingGroupId || pendingSessionId,
  );
  const hasHistoryFilters = Boolean(
    historyTeacherId ||
      historyGroupId ||
      historyStudentId ||
      historySource !== 'all' ||
      historyRating !== 'all' ||
      historySearch.trim(),
  );

  const handleResetPendingFilters = () => {
    setPendingTeacherId('');
    setPendingGroupId('');
    setPendingSessionId('');
    setPendingPage(1);
  };

  const handleResetHistoryFilters = () => {
    setHistoryTeacherId('');
    setHistoryGroupId('');
    setHistoryStudentId('');
    setHistorySource('all');
    setHistoryRating('all');
    setHistorySearch('');
    setHistoryPage(1);
  };

  const handleEvaluationSuccess = () => {
    queryClient.invalidateQueries({
      queryKey: ['admin-student-evaluations-pending'],
    });
    queryClient.invalidateQueries({
      queryKey: ['admin-student-evaluations-pending-sessions-lookup'],
    });
    queryClient.invalidateQueries({
      queryKey: ['admin-student-evaluations-history'],
    });
  };

  const renderPagination = (pagination, onPageChange) => {
    const totalPages = Number(pagination?.numberOfPages || 1);
    const current = Number(pagination?.currentPage || 1);
    if (totalPages <= 1) return null;
    return (
      <div className="flex items-center justify-center gap-3 pt-4">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, current - 1))}
          disabled={current <= 1}
          className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
        >
          {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span>{t('adminStudentEvaluations.pagination.prev', 'السابق')}</span>
        </button>
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
          {t('adminStudentEvaluations.pagination.pageOf', {
            current,
            total: totalPages,
          })}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, current + 1))}
          disabled={current >= totalPages}
          className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
        >
          <span>{t('adminStudentEvaluations.pagination.next', 'التالي')}</span>
          {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>
    );
  };

  return (
    <div
      className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-[#0f7a6c] via-[#0b5c51] to-[#08423a] rounded-3xl p-6 sm:p-8 text-white shadow-lg shadow-[#0f7a6c]/15 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-bold text-emerald-100">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{t('adminStudentEvaluations.title', 'تقييمات الطلاب')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {t('adminStudentEvaluations.title', 'تقييمات الطلاب')}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              {t(
                'adminStudentEvaluations.subtitle',
                'متابعة الحصص التي لم يقم المعلم بتقييم طلابها بعد، واستعراض سجل تقييمات الطلاب',
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm p-1.5 rounded-2xl border border-white/15 self-start md:self-center">
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'pending'
                  ? 'bg-white text-[#0f7a6c] shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>
                {t('adminStudentEvaluations.tabs.pending', 'طلاب بانتظار التقييم')}
              </span>
              {pendingSummary.totalPendingStudents > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    activeTab === 'pending'
                      ? 'bg-amber-500 text-white'
                      : 'bg-amber-400 text-slate-900'
                  }`}
                >
                  {pendingSummary.totalPendingStudents}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-white text-[#0f7a6c] shadow-sm'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>
                {t('adminStudentEvaluations.tabs.history', 'سجل التقييمات')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-1">
              {t('adminStudentEvaluations.stats.totalEvaluations', 'إجمالي التقييمات')}
            </p>
            <p className="text-2xl font-black text-slate-800 dark:text-white">
              {Number(stats.totalEvaluations || 0)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#0f7a6c]/10 text-[#0f7a6c] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-1">
              {t('adminStudentEvaluations.stats.averageRating', 'متوسط التقييم العام')}
            </p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-amber-500">
                {Number(stats.averageRating || 0).toFixed(1)}
              </span>
              <span className="text-xs text-slate-400 font-bold">/ 5</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5 fill-amber-500" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-1">
              {t('adminStudentEvaluations.stats.pendingStudents', 'طلاب بانتظار التقييم')}
            </p>
            <p className="text-2xl font-black text-rose-500">
              {Number(pendingSummary.totalPendingStudents || 0)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-1">
              {t('adminStudentEvaluations.stats.adminEvaluations', 'تقييمات الإدارة')}
            </p>
            <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {Number(stats.adminEvaluationsCount || 0)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* TAB 1: PENDING EVALUATIONS */}
      {activeTab === 'pending' && (
        <div className="space-y-5">
          {/* Pending Filters Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  {t('adminStudentEvaluations.filters.teacher', 'المعلم')}
                </label>
                <select
                  value={pendingTeacherId}
                  onChange={(e) => {
                    setPendingTeacherId(e.target.value);
                    setPendingGroupId('');
                    setPendingSessionId('');
                    setPendingPage(1);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40 cursor-pointer"
                >
                  <option value="">
                    {t('adminStudentEvaluations.filters.allTeachers', 'جميع المعلمين')}
                  </option>
                  {teachersList.map((tc) => {
                    const id = getEntityId(tc);
                    return (
                      <option key={id} value={id}>
                        {getEntityName(tc, isRtl) || '-'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  {t('adminStudentEvaluations.filters.group', 'المجموعة')}
                </label>
                <select
                  value={pendingGroupId}
                  onChange={(e) => {
                    setPendingGroupId(e.target.value);
                    setPendingSessionId('');
                    setPendingPage(1);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40 cursor-pointer"
                >
                  <option value="">
                    {t('adminStudentEvaluations.filters.allGroups', 'جميع المجموعات')}
                  </option>
                  {filteredPendingGroups.map((gr) => {
                    const id = getEntityId(gr);
                    return (
                      <option key={id} value={id}>
                        {getEntityName(gr, isRtl) || '-'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                  {t('adminStudentEvaluations.filters.session', 'الحصة')}
                </label>
                <select
                  value={pendingSessionId}
                  onChange={(e) => {
                    setPendingSessionId(e.target.value);
                    setPendingPage(1);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40 cursor-pointer"
                >
                  <option value="">
                    {t('adminStudentEvaluations.filters.allSessions', 'جميع الحصص')}
                  </option>
                  {pendingSessionOptions.map((sess) => {
                    const labelParts = [
                      sess.title ||
                        `${t('adminStudentEvaluations.pending.sessionDefault', 'حصة دراسية')} #${sess.sessionNumber || ''}`,
                      sess.group?.name,
                      sess.date,
                    ].filter(Boolean);
                    return (
                      <option key={sess.id} value={sess.id}>
                        {labelParts.join(' • ')}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={handleResetPendingFilters}
                  disabled={!hasPendingFilters}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('adminStudentEvaluations.filters.reset', 'إعادة ضبط الفلاتر')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Pending Sessions Cards */}
          {isPendingLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((sk) => (
                <div
                  key={sk}
                  className="h-44 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 animate-pulse p-6"
                />
              ))}
            </div>
          ) : pendingSessions.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 border border-slate-100 dark:border-slate-800 text-center space-y-3 shadow-xs">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/30 text-[#0f7a6c] dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-slate-800 dark:text-white">
                {t('adminStudentEvaluations.pending.emptyTitle', 'لا توجد تقييمات معلقة حالياً')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {t(
                  'adminStudentEvaluations.pending.emptySubtitle',
                  'تم تقييم جميع الطلاب الحاضرين في الحصص المنتهية المطابقة للفلاتر',
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingSessions.map((sessionItem) => {
                const sessionTitle =
                  sessionItem.title ||
                  `${t('adminStudentEvaluations.pending.sessionDefault', 'حصة دراسية')} ${sessionItem.sessionNumber ? `#${sessionItem.sessionNumber}` : ''}`;
                const pendingStudents = Array.isArray(sessionItem.pendingStudents)
                  ? sessionItem.pendingStudents
                  : [];

                return (
                  <div
                    key={sessionItem.id}
                    className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800 shadow-xs space-y-4 hover:border-[#0f7a6c]/30 transition-colors"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                            {sessionTitle}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                            {t('adminStudentEvaluations.pending.studentsCountBadge', {
                              count: pendingStudents.length,
                            })}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                          {sessionItem.group?.name && (
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              <BookOpen className="w-3.5 h-3.5 text-[#0f7a6c]" />
                              <span>{sessionItem.group.name}</span>
                            </span>
                          )}
                          {sessionItem.teacher?.name && (
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              <GraduationCap className="w-3.5 h-3.5 text-blue-500" />
                              <span>
                                {t('adminStudentEvaluations.pending.teacherLabel', 'المعلم')}: {sessionItem.teacher.name}
                              </span>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Calendar className="w-3.5 h-3.5 text-amber-500" />
                            <span>
                              {[sessionItem.day, sessionItem.date, sessionItem.timeRange]
                                .filter(Boolean)
                                .join(' • ')}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {pendingStudents.map((studentItem) => (
                        <div
                          key={studentItem.id}
                          className="p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-[#0f7a6c]/40 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarBadge
                              src={studentItem.image}
                              name={studentItem.name}
                              className="w-10 h-10 rounded-xl text-sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                {studentItem.name || '-'}
                              </p>
                              <div className="flex items-center gap-1 text-[11px] text-slate-400 font-semibold mt-0.5">
                                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                <span>{Number(studentItem.averageRating || 0).toFixed(1)}</span>
                              </div>
                            </div>
                          </div>

                          {canCreate && (
                            <button
                              type="button"
                              onClick={() =>
                                setEvalTarget({
                                  session: sessionItem,
                                  student: studentItem,
                                })
                              }
                              className="px-3.5 py-2 rounded-xl bg-[#0f7a6c] hover:bg-[#0c6156] text-white text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5" />
                              <span>
                                {t('adminStudentEvaluations.pending.evaluateBtn', 'تقييم الطالب')}
                              </span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {renderPagination(pendingPagination, setPendingPage)}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EVALUATIONS HISTORY */}
      {activeTab === 'history' && (
        <div className="space-y-5">
          {/* History Filters Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-slate-800 shadow-xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
              <div className="relative xl:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => {
                    setHistorySearch(e.target.value);
                    setHistoryPage(1);
                  }}
                  placeholder={t(
                    'adminStudentEvaluations.filters.searchPlaceholder',
                    'ابحث باسم الطالب أو المعلم أو الملاحظات...',
                  )}
                  className="w-full ps-10 pe-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40"
                />
              </div>

              <select
                value={historyTeacherId}
                onChange={(e) => {
                  setHistoryTeacherId(e.target.value);
                  setHistoryGroupId('');
                  setHistoryPage(1);
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40 cursor-pointer"
              >
                <option value="">
                  {t('adminStudentEvaluations.filters.allTeachers', 'جميع المعلمين')}
                </option>
                {teachersList.map((tc) => {
                  const id = getEntityId(tc);
                  return (
                    <option key={id} value={id}>
                      {getEntityName(tc, isRtl) || '-'}
                    </option>
                  );
                })}
              </select>

              <select
                value={historyGroupId}
                onChange={(e) => {
                  setHistoryGroupId(e.target.value);
                  setHistoryPage(1);
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40 cursor-pointer"
              >
                <option value="">
                  {t('adminStudentEvaluations.filters.allGroups', 'جميع المجموعات')}
                </option>
                {filteredHistoryGroups.map((gr) => {
                  const id = getEntityId(gr);
                  return (
                    <option key={id} value={id}>
                      {getEntityName(gr, isRtl) || '-'}
                    </option>
                  );
                })}
              </select>

              <select
                value={historyStudentId}
                onChange={(e) => {
                  setHistoryStudentId(e.target.value);
                  setHistoryPage(1);
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40 cursor-pointer"
              >
                <option value="">
                  {t('adminStudentEvaluations.filters.allStudents', 'جميع الطلاب')}
                </option>
                {studentsList.map((st) => {
                  const id = getEntityId(st);
                  return (
                    <option key={id} value={id}>
                      {getEntityName(st, isRtl) || '-'}
                    </option>
                  );
                })}
              </select>

              <select
                value={historySource}
                onChange={(e) => {
                  setHistorySource(e.target.value);
                  setHistoryPage(1);
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0f7a6c]/40 cursor-pointer"
              >
                <option value="all">
                  {t('adminStudentEvaluations.filters.allSources', 'الكل (المعلم والإدارة)')}
                </option>
                <option value="teacher">
                  {t('adminStudentEvaluations.filters.byTeacher', 'بواسطة المعلم')}
                </option>
                <option value="admin">
                  {t('adminStudentEvaluations.filters.byAdmin', 'بواسطة الإدارة')}
                </option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-400">
                  {t('adminStudentEvaluations.filters.rating', 'التقييم (النجوم)')}:
                </span>
                {['all', '5', '4', '3', '2', '1'].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setHistoryRating(val);
                      setHistoryPage(1);
                    }}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      historyRating === val
                        ? 'bg-[#0f7a6c] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {val === 'all'
                      ? t('adminStudentEvaluations.filters.allRatings', 'كل التقييمات')
                      : val === '1'
                        ? t('adminStudentEvaluations.filters.starOne', 'نجمة واحدة')
                        : t('adminStudentEvaluations.filters.starsCount', { count: val })}
                  </button>
                ))}
              </div>

              {hasHistoryFilters && (
                <button
                  type="button"
                  onClick={handleResetHistoryFilters}
                  className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('adminStudentEvaluations.filters.reset', 'إعادة ضبط الفلاتر')}</span>
                </button>
              )}
            </div>
          </div>

          {/* History List */}
          {isHistoryLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((sk) => (
                <div
                  key={sk}
                  className="h-44 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 animate-pulse p-6"
                />
              ))}
            </div>
          ) : historyList.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 border border-slate-100 dark:border-slate-800 text-center space-y-3 shadow-xs">
              <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                <Users className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-slate-800 dark:text-white">
                {t('adminStudentEvaluations.history.emptyTitle', 'لا توجد تقييمات مسجلة')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {t(
                  'adminStudentEvaluations.history.emptySubtitle',
                  'لم يتم العثور على تقييمات تطابق معايير البحث الحالية',
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {historyList.map((ev) => {
                  const isByAdmin = ev.evaluatedByRole === 'admin';
                  const studentName = ev.studentData?.name || '-';
                  const teacherName = ev.teacherData?.name || '-';
                  const groupName = ev.sessionData?.group || '';
                  const sessionTitle =
                    ev.sessionData?.title ||
                    t('adminStudentEvaluations.pending.sessionDefault', 'حصة دراسية');
                  const dateLabel = [
                    ev.sessionData?.day,
                    ev.sessionData?.date,
                    ev.sessionData?.timeRange,
                  ]
                    .filter(Boolean)
                    .join(' • ');

                  return (
                    <div
                      key={ev.id}
                      className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xs space-y-4 hover:border-[#0f7a6c]/30 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarBadge
                            src={ev.studentData?.image}
                            name={studentName}
                            className="w-11 h-11 rounded-2xl text-base"
                          />
                          <div className="min-w-0">
                            <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                              {studentName}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {t('adminStudentEvaluations.history.teacherLabel', 'المعلم')}:{' '}
                              <span className="font-bold text-slate-700 dark:text-slate-200">
                                {teacherName}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 text-xs font-black">
                            <StarRatingRow rating={ev.rating} />
                            <span>{ev.rating}/5</span>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              isByAdmin
                                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60'
                                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                            }`}
                          >
                            {isByAdmin ? (
                              <ShieldCheck className="w-3 h-3" />
                            ) : (
                              <UserCheck className="w-3 h-3" />
                            )}
                            <span>
                              {isByAdmin
                                ? t('adminStudentEvaluations.history.byAdminBadge', 'بواسطة الإدارة')
                                : t('adminStudentEvaluations.history.byTeacherBadge', 'بواسطة المعلم')}
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        {groupName && (
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <BookOpen className="w-3.5 h-3.5 text-[#0f7a6c]" />
                            <span>{groupName}</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-amber-500" />
                          <span>
                            {sessionTitle}
                            {dateLabel ? ` • ${dateLabel}` : ''}
                          </span>
                        </span>
                      </div>

                      {ev.notes ? (
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed flex items-start gap-2">
                          <Quote className="w-3.5 h-3.5 text-[#0f7a6c] shrink-0 mt-0.5" />
                          <span>{ev.notes}</span>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">
                          {t('adminStudentEvaluations.history.noNotes', 'لم تتم إضافة ملاحظات نصية')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {renderPagination(historyPagination, setHistoryPage)}
            </div>
          )}
        </div>
      )}

      <AdminEvaluateStudentModal
        isOpen={Boolean(evalTarget)}
        target={evalTarget}
        onClose={() => setEvalTarget(null)}
        onSuccess={handleEvaluationSuccess}
      />
    </div>
  );
}
