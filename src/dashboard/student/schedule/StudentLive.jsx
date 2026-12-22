import { useState, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { studentPortalApi } from '@/shared/services/api/studentPortalApi.js';
import { useActiveMeeting } from '@/shared/context/useActiveMeeting.js';
import { useAuth } from '@/shared/context/useAuth.jsx';
import { showErrorToast } from '@/shared/utils/sweetAlert.js';
import Swal from 'sweetalert2';
import Spinner from '@/shared/components/Spinner.jsx';
import StudentBeforeSessionView from './components/StudentBeforeSessionView.jsx';
import StudentDuringSessionView from './components/StudentDuringSessionView.jsx';

export default function StudentLive() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { activeMeeting, startMeeting, closeMeeting, expandMeeting } = useActiveMeeting();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const initialSession = location.state?.session || null;
  const hasActiveStudentMeeting = Boolean(activeMeeting?.portal === 'student' && activeMeeting?.sessionId);

  const [stage, setStage] = useState(() => {
    if (hasActiveStudentMeeting) return 'during';
    const urlStage = searchParams.get('stage');
    const sid = searchParams.get('sessionId') || searchParams.get('session');
    if (urlStage === 'during' && sid && initialSession) return 'during';
    return 'before';
  });

  const [session, setSession] = useState(() => {
    if (hasActiveStudentMeeting && activeMeeting.session) return activeMeeting.session;
    if (initialSession) return initialSession;
    const sid = searchParams.get('sessionId') || searchParams.get('session');
    if (sid) return { id: sid, _id: sid };
    return null;
  });

  const [joinData, setJoinData] = useState(() => {
    if (hasActiveStudentMeeting) {
      return {
        meetingId: activeMeeting.meetingId,
        passcode: activeMeeting.passcode,
        role: activeMeeting.role,
        sdkSignature: activeMeeting.sdkSignature,
        joinUrl: activeMeeting.joinUrl,
        zakToken: activeMeeting.zakToken,
        userEmail: activeMeeting.userEmail,
      };
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState(() => {
    if (stage === 'during' || hasActiveStudentMeeting) return false;
    return !initialSession;
  });

  const [isJoining, setIsJoining] = useState(false);

  // If student navigates back to /dashboard/student/live while meeting is running, re-dock smoothly
  useEffect(() => {
    if (hasActiveStudentMeeting && stage === 'during') {
      expandMeeting();
    }
  }, [hasActiveStudentMeeting, stage, expandMeeting]);

  useEffect(() => {
    return () => {
      if (hasActiveStudentMeeting) return;
      try {
        sessionStorage.removeItem('student_live_stage');
        sessionStorage.removeItem('student_live_session');
        sessionStorage.removeItem('student_live_joindata');
      } catch (err) { void err; }
    };
  }, [hasActiveStudentMeeting]);

  useEffect(() => {
    let isMounted = true;
    if (stage === 'during') {
      return;
    }
    async function loadNextSession() {
      try {
        if (!initialSession) {
          setIsLoading(true);
        }
        const data = await studentPortalApi.fetchNextSession();
        if (isMounted) {
          if (initialSession) {
            const sameId = data && (data.id || data._id) === (initialSession.id || initialSession._id);
            if (sameId) setSession((prev) => ({ ...initialSession, ...(prev || {}), ...data }));
          } else if (data && (data.id || data._id || data.title)) {
            setSession(data);
          } else {
            setSession(null);
          }
        }
      } catch (err) {
        console.error('Error fetching student next session:', err);
        if (isMounted && !initialSession) {
          setSession(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }
    loadNextSession();
    return () => {
      isMounted = false;
    };
  }, [initialSession, stage]);

  async function handleJoinSession(sess) {
    const targetSession = sess || session;
    const sid = targetSession?.id || targetSession?._id;
    if (!sid) {
      setStage('during');
      return;
    }
    try {
      setIsJoining(true);
      const data = await studentPortalApi.joinSession(sid);
      if (data && data.canJoinNow === false) {
        showErrorToast(data.message || t('teacherLive.cannotJoinNow', 'الحصة غير متاحة للانضمام الآن'));
        return;
      }
      setJoinData(data);
      setSession(targetSession);
      setStage('during');
      const resolveLocalName = (field) => {
        if (typeof field === 'object' && field !== null) {
          return (isRtl ? field.ar || field.en : field.en || field.ar) || '';
        }
        return String(field || '');
      };
      const studentDisplayName = (() => {
        if (!user) return 'الطالب';
        const isSpecialRole = user.role === 'Admin' || user.role === 'super_admin' || user.role === 'Manager';
        const rawName = resolveLocalName(user.name) || user.fullName;
        if (isSpecialRole) {
          return `${rawName || 'Admin'} ${isRtl ? '(إدارة)' : '(Admin)'}`;
        }
        return rawName || 'الطالب';
      })();
      const resolvedTitle = resolveLocalName(targetSession?.title) || targetSession?.className || t('studentDashboard.live.nextSessionTitle', 'الحصة المباشرة');
      const resolvedGroup = resolveLocalName(targetSession?.group) || targetSession?.groupName || '-';
      const resolvedTeacher = resolveLocalName(targetSession?.teacher) || targetSession?.teacherName || '-';
      startMeeting({
        portal: 'student',
        sessionId: sid,
        session: targetSession,
        meetingId: data?.meetingId || data?.meetingNumber || targetSession?.meetingId || targetSession?.meetingNumber,
        passcode: data?.passcode || data?.password || targetSession?.passcode || targetSession?.password,
        role: data?.role !== undefined ? data.role : 0,
        sdkSignature: data?.sdkSignature || targetSession?.sdkSignature || data?.signature || targetSession?.signature,
        startUrl: '',
        joinUrl: data?.joinUrl || targetSession?.joinUrl || targetSession?.zoomJoinUrl || targetSession?.zoom_join_url,
        zakToken: data?.zak || data?.zakToken || data?.zak_token,
        leaveUrl: '/dashboard/student/schedule',
        returnPath: `/dashboard/student/live?stage=during&sessionId=${sid}`,
        userName: studentDisplayName,
        userEmail: data?.userEmail || user?.email || import.meta.env?.VITE_ZOOM_EMAIL || import.meta.env?.NEXT_PUBLIC_ZOOM_EMAIL || 'manartalezzacademy1@gmail.com',
        sessionTitle: resolvedTitle,
        groupName: resolvedGroup,
        teacherName: resolvedTeacher,
        showExternalJoinButton: true,
      });
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('stage', 'during');
      nextParams.set('sessionId', sid);
      setSearchParams(nextParams, { replace: true });
    } catch (err) {
      console.error('Error joining session:', err);
      const serverMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        t('teacherLive.cannotJoinNow', 'لا يمكنك الانضمام الآن، يمكنك الدخول قبل موعد الحصة بدقيقة واحدة وحتى 30 دقيقة بعد انتهائها');
      const finalMsg = Array.isArray(serverMessage) ? serverMessage.join(', ') : serverMessage;
      Swal.fire({
        icon: 'warning',
        title: isRtl ? 'موعد الحصة المباشرة' : 'Live Session Notice',
        text: finalMsg,
        confirmButtonText: isRtl ? 'حسناً' : 'OK',
        confirmButtonColor: '#00594C',
      });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleLeaveSession() {
    await closeMeeting();
    setStage('before');
    setJoinData(null);
    setSearchParams({}, { replace: true });
  }
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#edf4f2] dark:bg-slate-950 p-6 flex justify-center items-center">
        <Spinner />
      </div>
    );
  }
  return (
    <div
      className={stage === 'during' ? "h-[calc(100vh-4.5rem)] lg:h-[calc(100vh-2rem)] bg-[#edf4f2] dark:bg-slate-950 p-2 sm:p-4 flex flex-col overflow-hidden" : "min-h-screen bg-[#edf4f2] dark:bg-slate-950 p-4 sm:p-6"}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className={stage === 'during' ? "max-w-6xl w-full mx-auto flex-1 min-h-0 flex flex-col h-full overflow-hidden" : "max-w-6xl mx-auto space-y-6"}
      >
        {stage === 'before' ? (
          <StudentBeforeSessionView
            session={session}
            onJoinSession={handleJoinSession}
            isJoining={isJoining}
          />
        ) : (
          <StudentDuringSessionView
            session={session}
            joinData={joinData}
            onLeaveSession={handleLeaveSession}
            onRefreshJoinData={() => handleJoinSession(session)}
            isRefreshing={isJoining}
          />
        )}
      </motion.div>
    </div>
  );
}
