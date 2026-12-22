import { useState, useEffect } from 'react';
import { useSearchParams, useParams, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Video, Clock, CheckCircle2, Radio } from 'lucide-react';
import BeforeSessionTab from './components/BeforeSessionTab';
import DuringSessionTab from './components/DuringSessionTab';
import AfterSessionTab from './components/AfterSessionTab';
import { teacherSessionsApi } from '@/shared/services/api/teacherSessionsApi.js';
import { useActiveMeeting } from '@/shared/context/useActiveMeeting.js';

const STAGES = [
  { id: 'before', labelKey: 'teacherLive.stageBefore', defaultLabel: 'قبل الجلسة', icon: Clock },
  { id: 'during', labelKey: 'teacherLive.stageDuring', defaultLabel: 'أثناء الجلسة', icon: Radio },
  { id: 'after', labelKey: 'teacherLive.stageAfter', defaultLabel: 'بعد الجلسة', icon: CheckCircle2 },
];

export default function TeacherLive() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const { sessionId: paramSessionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const { activeMeeting, closeMeeting, minimizeMeeting, expandMeeting } = useActiveMeeting();
  const hasActiveTeacherMeeting = Boolean(activeMeeting?.portal === 'teacher' && activeMeeting?.sessionId);

  const [activeStage, setActiveStage] = useState(() => {
    if (paramSessionId || location.pathname.includes('/live/room')) {
      return 'during';
    }
    const urlStage = searchParams.get('stage');
    if (urlStage === 'during' || urlStage === 'after') {
      return urlStage;
    }
    if (activeMeeting?.portal === 'teacher' && activeMeeting?.sessionId) {
      return 'during';
    }
    return 'before';
  });

  useEffect(() => {
    return () => {
      if (activeMeeting?.portal === 'teacher' && activeMeeting?.sessionId) {
        return;
      }
      try {
        sessionStorage.removeItem('teacher_live_stage');
        sessionStorage.removeItem('teacher_live_session');
        sessionStorage.removeItem('teacher_live_joindata');
      } catch (err) { void err; }
    };
  }, [activeMeeting?.portal, activeMeeting?.sessionId]);

  // If teacher navigates back to /dashboard/teacher/live/room/:id while meeting is active, re-dock smoothly
  useEffect(() => {
    if (
      activeMeeting?.portal === 'teacher' &&
      activeMeeting?.sessionId &&
      location.pathname.includes('/live/room')
    ) {
      expandMeeting();
    }
  }, [location.pathname, activeMeeting?.portal, activeMeeting?.sessionId, expandMeeting]);

  const [currentLiveSession, setCurrentLiveSession] = useState(() => {
    const sid = paramSessionId || searchParams.get('sessionId') || searchParams.get('session');
    if (
      activeMeeting?.portal === 'teacher' &&
      activeMeeting?.session &&
      (!sid || String(activeMeeting.sessionId) === String(sid))
    ) {
      return activeMeeting.session;
    }
    try {
      const stored = sessionStorage.getItem('teacher_live_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && (parsed.id || parsed._id)) {
          if (!sid || String(parsed.id) === String(sid) || String(parsed._id) === String(sid)) {
            return parsed;
          }
        }
      }
    } catch (err) { void err; }
    if (sid) {
      return { id: sid, _id: sid };
    }
    return null;
  });

  // If we restored session by ID on reload, fetch its full details once if title is missing
  useEffect(() => {
    const sid = currentLiveSession?.id || currentLiveSession?._id;
    if (sid && !currentLiveSession?.title && activeStage === 'during') {
      teacherSessionsApi.fetchSessionDetails(sid).then((details) => {
        if (details) {
          const merged = { ...currentLiveSession, ...details };
          setCurrentLiveSession(merged);
          try {
            sessionStorage.setItem('teacher_live_session', JSON.stringify(merged));
          } catch (err) { void err; }
        }
      }).catch((err) => {
        console.warn('[TeacherLive] Could not refresh session details:', err);
      });
    }
  }, [currentLiveSession, activeStage]);

  // Synchronize route when in during stage so refresh preserves live room
  useEffect(() => {
    if (activeStage === 'during') {
      const sid = currentLiveSession?.id || currentLiveSession?._id || paramSessionId;
      if (sid && !location.pathname.includes('/live/room')) {
        navigate(`/dashboard/teacher/live/room/${sid}`, { replace: true });
      }
    }
  }, [activeStage, currentLiveSession, paramSessionId, location.pathname, navigate]);

  const handleStartSession = (session, joinData = null) => {
    const sid = session?.id || session?._id;
    const merged = joinData ? { ...session, ...joinData } : session;
    setCurrentLiveSession(merged);
    setActiveStage('during');
    try {
      sessionStorage.setItem('teacher_live_session', JSON.stringify(merged));
      if (joinData) {
        sessionStorage.setItem('teacher_live_joindata', JSON.stringify(joinData));
      }
      sessionStorage.setItem('teacher_live_stage', 'during');
    } catch (err) { void err; }
    if (sid) {
      navigate(`/dashboard/teacher/live/room/${sid}`, { replace: true });
    } else {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('stage', 'during');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleEndSession = async () => {
    await closeMeeting({ endTeacherSession: true });
    setActiveStage('after');
    try {
      sessionStorage.setItem('teacher_live_stage', 'after');
    } catch (err) { void err; }
    navigate('/dashboard/teacher/live?stage=after', { replace: true });
  };

  const handleBackToBefore = () => {
    if (hasActiveTeacherMeeting) {
      minimizeMeeting();
    } else {
      try {
        sessionStorage.removeItem('teacher_live_session');
        sessionStorage.removeItem('teacher_live_joindata');
        sessionStorage.setItem('teacher_live_stage', 'before');
      } catch (err) { void err; }
      setCurrentLiveSession(null);
    }
    setActiveStage('before');
    navigate('/dashboard/teacher/live', { replace: true });
  };

  const handleSelectStage = (stageId) => {
    if (stageId === 'during') {
      if (hasActiveTeacherMeeting) {
        setCurrentLiveSession(activeMeeting.session || { id: activeMeeting.sessionId, _id: activeMeeting.sessionId });
        setActiveStage('during');
        expandMeeting();
      }
      return;
    }
    if (stageId === 'before') {
      handleBackToBefore();
      return;
    }
    if (hasActiveTeacherMeeting) {
      minimizeMeeting();
    }
    setActiveStage(stageId);
    try {
      sessionStorage.setItem('teacher_live_stage', stageId);
    } catch (err) { void err; }
    navigate(`/dashboard/teacher/live?stage=${stageId}`, { replace: true });
  };
  if (activeStage === 'during') {
    return (
      <div className="h-[calc(100vh-5rem)] lg:h-[calc(100vh-2rem)] flex flex-col overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>
        <DuringSessionTab
          session={currentLiveSession}
          onEndSession={handleEndSession}
          onBackToBefore={handleBackToBefore}
        />
      </div>
    );
  }
  return (
    <div className="space-y-6 pb-12" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#0f7a6c]/10 text-[#0f7a6c] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Video className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                {t('teacherLive.pageTitle', 'الحصص المباشرة')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {t('teacherLive.pageSubtitle', 'إدارة ومتابعة الحصص المباشرة قبل وأثناء وبعد انتهاء الجلسة وتقييم الطلاب')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            {STAGES.map((stage) => {
              const StageIcon = stage.icon;
              const isActive = activeStage === stage.id;
              const isDuring = stage.id === 'during';
              const isDuringDisabled = isDuring && !hasActiveTeacherMeeting;
              return (
                <button
                  type="button"
                  key={stage.id}
                  onClick={isDuringDisabled ? undefined : () => handleSelectStage(stage.id)}
                  disabled={isDuringDisabled}
                  title={
                    isDuringDisabled
                      ? t('teacherLive.duringLockedHint', 'لا يمكن الدخول من هنا، يتم الدخول فقط عبر زر بدء الجلسة')
                      : undefined
                  }
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    isActive
                      ? 'bg-white dark:bg-slate-900 text-[#0f7a6c] dark:text-emerald-400 shadow-sm'
                      : isDuringDisabled
                      ? 'text-slate-400 dark:text-slate-600 opacity-60 cursor-not-allowed select-none'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer'
                  }`}
                >
                  <StageIcon className={`w-4 h-4 ${isActive && isDuring ? 'animate-pulse text-red-500' : ''}`} />
                  <span>{t(stage.labelKey, stage.defaultLabel)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {activeStage === 'before' && (
        <BeforeSessionTab onStartSession={handleStartSession} />
      )}
      {activeStage === 'after' && (
        <AfterSessionTab />
      )}
    </div>
  );
}
