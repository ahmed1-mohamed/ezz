import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Star,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Radio,
} from 'lucide-react';
import { teacherSessionsApi } from '@/shared/services/api/teacherSessionsApi';
import { useAuth } from '@/shared/context/useAuth.jsx';
import { useActiveMeeting } from '@/shared/context/useActiveMeeting.js';
import MeetingDockSlot from '@/shared/components/MeetingDockSlot.jsx';
import InSessionRewardModal from './InSessionRewardModal';
import InSessionEvaluationModal from './InSessionEvaluationModal';

function ElapsedTimer({ startedAt }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    startedAt ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0
  );
  useEffect(() => {
    const tick = () => {
      if (startedAt) {
        setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
      } else {
        setElapsedSeconds((prev) => prev + 1);
      }
    };
    tick();
    const timerInterval = setInterval(tick, 1000);
    return () => clearInterval(timerInterval);
  }, [startedAt]);
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;
  const formatted = hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return (
    <span className="font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
      {formatted}
    </span>
  );
}

export default function DuringSessionTab({ session, onEndSession, onBackToBefore }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { activeMeeting, startMeeting, updateMeetingData } = useActiveMeeting();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const sessionId = session?.id || session?._id;
  const isAlreadyActive = Boolean(
    activeMeeting?.portal === 'teacher' &&
    sessionId &&
    String(activeMeeting.sessionId) === String(sessionId)
  );
  const { data: joinDataRes, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['teacher-session-join', sessionId],
    queryFn: () => teacherSessionsApi.fetchSessionJoinData(sessionId),
    enabled: Boolean(sessionId) && !isAlreadyActive,
    staleTime: 30 * 1000,
    gcTime: 60 * 1000,
    refetchOnMount: isAlreadyActive ? false : 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const joinData = useMemo(() => {
    return joinDataRes?.data || joinDataRes || null;
  }, [joinDataRes]);

  const canStream = Boolean(sessionId && joinData && joinData.canJoinNow !== false);
  const effectiveCanStream = canStream || isAlreadyActive;

  const sessionTitle = typeof session?.title === 'object' && session?.title !== null
    ? (isRtl ? session.title.ar : session.title.en)
    : (session?.title || session?.subject || t('teacherLive.liveSessionTitle', 'حصة مباشرة'));
  const groupName = typeof session?.group === 'object' && session?.group !== null
    ? (isRtl ? session.group.name?.ar || session.group.name : session.group.name?.en || session.group.name)
    : (session?.groupName || session?.group || '-');
  const teacherName = useMemo(() => {
    if (!user) return 'المعلم';
    if (typeof user.name === 'object' && user.name !== null) {
      return (isRtl ? user.name.ar || user.name.en : user.name.en || user.name.ar) || 'المعلم';
    }
    return user.name || user.fullName || 'المعلم';
  }, [user, isRtl]);

  const resolvedMeetingId = joinData?.meetingId || joinData?.meetingNumber || joinData?.zoom?.id || session?.meetingId || session?.meetingNumber || session?.zoom?.id;
  const resolvedPasscode = joinData?.passcode || joinData?.password || joinData?.zoom?.password || session?.passcode || session?.password || session?.zoom?.password;
  const resolvedRole = joinData?.role !== undefined ? joinData.role : 1;
  const resolvedSdkSignature = joinData?.sdkSignature || session?.sdkSignature || joinData?.signature || session?.signature;
  const resolvedStartUrl = joinData?.startUrl || joinData?.start_url || joinData?.zoomStartUrl || joinData?.zoom_start_url || joinData?.zoom?.start_url || joinData?.zoom?.startUrl || session?.startUrl || session?.start_url || session?.zoomStartUrl || session?.zoom_start_url || session?.zoom?.start_url || session?.zoom?.startUrl || session?.meetingUrl;
  const resolvedJoinUrl = joinData?.joinUrl || joinData?.join_url || joinData?.zoomJoinUrl || joinData?.zoom_join_url || joinData?.zoom?.join_url || joinData?.zoom?.joinUrl || session?.joinUrl || session?.join_url || session?.zoomJoinUrl || session?.zoom_join_url || session?.zoom?.join_url || session?.zoom?.joinUrl || session?.meetingUrl;
  const resolvedZak = joinData?.zak || joinData?.zakToken || joinData?.zak_token || joinData?.zoom?.zak || session?.zak || session?.zakToken || (() => {
    try {
      const url = joinData?.startUrl || session?.startUrl;
      return url ? new URL(url).searchParams.get('zak') : null;
    } catch {
      return null;
    }
  })();
  const resolvedEmail = import.meta.env?.VITE_ZOOM_EMAIL || import.meta.env?.NEXT_PUBLIC_ZOOM_EMAIL || 'manartalezzacademy1@gmail.com';

  // Register/update persistent global meeting host (heartbeat runs persistently inside ActiveMeetingProvider)
  useEffect(() => {
    if (!canStream || !sessionId) return;
    if (!resolvedMeetingId && !resolvedStartUrl && !resolvedJoinUrl) return;

    const payload = {
      portal: 'teacher',
      sessionId,
      session,
      meetingId: resolvedMeetingId,
      passcode: resolvedPasscode,
      role: resolvedRole,
      sdkSignature: resolvedSdkSignature,
      startUrl: resolvedStartUrl,
      joinUrl: resolvedJoinUrl,
      zakToken: resolvedZak,
      leaveUrl: '/dashboard/teacher/live',
      returnPath: `/dashboard/teacher/live/room/${sessionId}`,
      userName: teacherName,
      userEmail: resolvedEmail,
      sessionTitle,
      groupName,
      showExternalJoinButton: true,
    };

    if (!isAlreadyActive) {
      startMeeting(payload);
    } else if (
      resolvedMeetingId &&
      String(activeMeeting.meetingId || '') !== String(resolvedMeetingId)
    ) {
      updateMeetingData(payload);
    }
  }, [
    canStream,
    sessionId,
    session,
    resolvedMeetingId,
    resolvedPasscode,
    resolvedRole,
    resolvedSdkSignature,
    resolvedStartUrl,
    resolvedJoinUrl,
    resolvedZak,
    resolvedEmail,
    teacherName,
    sessionTitle,
    groupName,
    isAlreadyActive,
    activeMeeting?.meetingId,
    startMeeting,
    updateMeetingData,
  ]);

  const handleEndSessionClick = async () => {
    if (isEnding) return;
    setIsEnding(true);
    try {
      await Promise.resolve(onEndSession(session));
    } finally {
      setIsEnding(false);
    }
  };
  return (
    <div className="h-full flex-1 min-h-0 flex flex-col space-y-3 sm:space-y-4 overflow-hidden">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 shadow-sm shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToBefore}
              className="px-3 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer flex items-center gap-1.5 font-bold text-xs shadow-xs"
              title={t('teacherLive.backToBeforeSession', 'الرجوع إلى تفاصيل الحصة')}
            >
              {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{t('teacherLive.stageBefore', 'قبل الجلسة')}</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#0f7a6c]/10 text-[#0f7a6c] dark:text-emerald-400">
                  {groupName}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <span>{t('teacherLive.liveNow', 'مباشر الآن')}</span>
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                {sessionTitle}
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t('teacherLive.elapsedTime', 'المدة المنقضية')}:
              </span>
              <ElapsedTimer startedAt={isAlreadyActive ? activeMeeting?.startedAt : null} />
            </div>
            <button
              type="button"
              onClick={() => setIsRewardModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-md shadow-amber-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>{t('teacherLive.rewardStudentButton', 'منح مكافأة')}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEvalModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-[#0f7a6c] hover:bg-[#0c6156] text-white text-xs font-bold shadow-md shadow-[#0f7a6c]/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Star className="w-4 h-4 fill-current" />
              <span>{t('teacherLive.evaluateStudentButton', 'تقييم طالب')}</span>
            </button>
            <button
              type="button"
              onClick={handleEndSessionClick}
              disabled={isEnding}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>
                {isEnding
                  ? (isRtl ? 'جاري إنهاء الحصة...' : 'Ending session...')
                  : t('teacherLive.endSessionAndEvaluate', 'إنهاء الحصة والانتقال للتقييم')}
              </span>
            </button>
          </div>
        </div>
      </div>
      {isLoading && !isAlreadyActive ? (
        <div className="bg-[#080d14] rounded-3xl flex-1 min-h-0 border border-slate-800 flex flex-col items-center justify-center p-8 text-center text-white">
          <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
          <p className="font-bold text-base">{t('teacherLive.loadingSessionData', 'جاري تجهيز بيانات البث المباشر...')}</p>
          <p className="text-xs text-slate-400 mt-1">{t('teacherLive.connectingToZoom', 'يتم الاتصال بخوادم Zoom وتوليد مفاتيح الحصة')}</p>
        </div>
      ) : !effectiveCanStream && joinData && joinData.canJoinNow === false ? (
        <div className="bg-[#080d14] rounded-3xl flex-1 min-h-0 border border-slate-800 flex flex-col items-center justify-center p-8 text-center text-white space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <Radio className="w-8 h-8 animate-pulse" />
          </div>
          <h3 className="text-lg font-extrabold text-white">
            {t('teacherLive.cannotJoinNow', 'الحصة غير متاحة للانضمام الآن')}
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md">
            {joinData?.message || t('teacherLive.cannotJoinNowHint', 'لم يبدأ وقت الحصة المسموح به بعد، أو أن الحصة قد انتهت.')}
          </p>
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToBefore}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {t('teacherLive.backToBeforeSession', 'الرجوع إلى تفاصيل الحصة')}
            </button>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="px-5 py-2.5 rounded-xl bg-[#0f7a6c] hover:bg-[#0c6156] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {t('teacherLive.retryJoin', 'إعادة المحاولة')}
            </button>
          </div>
        </div>
      ) : (
        <MeetingDockSlot
          sessionId={sessionId}
          className="w-full flex-1 min-h-[320px] sm:min-h-[360px]"
        />
      )}
      <InSessionRewardModal
        isOpen={isRewardModalOpen}
        onClose={() => setIsRewardModalOpen(false)}
        session={session}
      />
      <InSessionEvaluationModal
        isOpen={isEvalModalOpen}
        onClose={() => setIsEvalModalOpen(false)}
        session={session}
      />
    </div>
  );
}
