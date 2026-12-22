import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ActiveMeetingContext } from './ActiveMeetingContextValue.js';
import { useAuth } from './useAuth.jsx';
import { teacherSessionsApi } from '@/shared/services/api/teacherSessionsApi.js';
import { studentPortalApi } from '@/shared/services/api/studentPortalApi.js';
import { adminSessionsApi } from '@/shared/services/api/adminSessionsApi.js';

function clearLiveSessionStorage(portal) {
  try {
    if (!portal || portal === 'teacher') {
      sessionStorage.removeItem('teacher_live_stage');
      sessionStorage.removeItem('teacher_live_session');
      sessionStorage.removeItem('teacher_live_joindata');
    }
    if (!portal || portal === 'student') {
      sessionStorage.removeItem('student_live_stage');
      sessionStorage.removeItem('student_live_session');
      sessionStorage.removeItem('student_live_joindata');
    }
  } catch {
    // Ignore storage errors
  }
}

function signalIframeToClose(actionType, timeoutMs = 1200) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return Promise.resolve();
  }
  const iframe = document.querySelector('iframe[title="Zoom Live Meeting Stream"]');
  const targetWindow = iframe?.contentWindow;
  if (!targetWindow) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    let timerId = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (timerId !== null) clearTimeout(timerId);
      window.removeEventListener('message', handleMessage);
      resolve();
    };
    const handleMessage = (event) => {
      if (event.origin !== window.location.origin || event.source !== targetWindow) return;
      if (event.data?.type === 'ZOOM_MEETING_ENDED' || event.data?.type === 'ZOOM_MEETING_LEFT') {
        finish();
      }
    };
    window.addEventListener('message', handleMessage);
    timerId = window.setTimeout(finish, timeoutMs);
    try {
      targetWindow.postMessage({ type: actionType }, window.location.origin);
    } catch {
      finish();
    }
  });
}

export function ActiveMeetingProvider({ children }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeMeeting, setActiveMeeting] = useState(null);
  const [viewMode, setViewMode] = useState('docked'); // 'docked' | 'floating' | 'compact'
  const [dockSlot, setDockSlot] = useState(null); // { sessionId, element }
  const [dockRect, setDockRect] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const activeMeetingRef = useRef(activeMeeting);
  const locationPathRef = useRef(location.pathname + location.search);
  const isClosingRef = useRef(false);

  useEffect(() => {
    activeMeetingRef.current = activeMeeting;
  }, [activeMeeting]);

  useEffect(() => {
    locationPathRef.current = location.pathname + location.search;
  }, [location.pathname, location.search]);

  const startMeeting = useCallback((payload) => {
    if (!payload || !payload.sessionId) return;
    setActiveMeeting((prev) => {
      const sameSession = prev && String(prev.sessionId) === String(payload.sessionId) && prev.portal === payload.portal;
      const startedAt = sameSession ? prev.startedAt : Date.now();
      const preserveConnection = Boolean(
        sameSession &&
        prev.meetingId &&
        (!payload.meetingId || String(payload.meetingId) === String(prev.meetingId))
      );
      if (preserveConnection) {
        return {
          ...prev,
          ...payload,
          meetingId: prev.meetingId,
          passcode: prev.passcode,
          sdkSignature: prev.sdkSignature,
          startUrl: prev.startUrl,
          joinUrl: prev.joinUrl,
          zakToken: prev.zakToken,
          userName: prev.userName,
          userEmail: prev.userEmail,
          startedAt,
        };
      }
      return {
        ...(sameSession ? prev : {}),
        ...payload,
        startedAt,
      };
    });
    setViewMode('docked');
  }, []);

  const updateMeetingData = useCallback((partial) => {
    if (!partial || typeof partial !== 'object') return;
    setActiveMeeting((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        ...partial,
        startedAt: prev.startedAt,
      };
    });
  }, []);

  const minimizeMeeting = useCallback(() => {
    setViewMode('floating');
  }, []);

  const expandMeeting = useCallback(() => {
    const meeting = activeMeetingRef.current;
    setViewMode('docked');
    if (meeting && (meeting.portal === 'teacher' || meeting.portal === 'student') && meeting.returnPath) {
      const targetBase = meeting.returnPath.split('?')[0];
      const currentPath = locationPathRef.current.split('?')[0];
      if (currentPath !== targetBase || locationPathRef.current !== meeting.returnPath) {
        navigate(meeting.returnPath);
      }
    }
  }, [navigate]);

  const toggleCompactMode = useCallback(() => {
    setViewMode((prev) => (prev === 'compact' ? 'floating' : 'compact'));
  }, []);

  const closeMeeting = useCallback(async ({ endTeacherSession = false, navigateTo = null, skipIframeEnd = false } = {}) => {
    if (isClosingRef.current) return;
    const meeting = activeMeetingRef.current;
    if (!meeting) {
      if (navigateTo) navigate(navigateTo, { replace: true });
      return;
    }
    isClosingRef.current = true;
    try {
      const tasks = [];
      if (!skipIframeEnd) {
        const shouldEndForAll = Boolean(endTeacherSession && meeting.portal === 'teacher');
        tasks.push(signalIframeToClose(shouldEndForAll ? 'ZOOM_END_MEETING' : 'ZOOM_LEAVE_MEETING', 1200));
      }
      if (endTeacherSession && meeting.portal === 'teacher' && meeting.sessionId) {
        const backendEnd = Promise.race([
          teacherSessionsApi.endSessionMeeting(meeting.sessionId, { force: true }).catch(() => null),
          new Promise((resolve) => setTimeout(resolve, 3500)),
        ]);
        tasks.push(backendEnd);
      }
      if (tasks.length > 0) {
        await Promise.allSettled(tasks);
      }
    } finally {
      clearLiveSessionStorage(meeting.portal);
      setActiveMeeting(null);
      setViewMode('docked');
      setDockRect(null);
      setElapsedSeconds(0);
      isClosingRef.current = false;
      if (navigateTo) {
        navigate(navigateTo, { replace: true });
      }
    }
  }, [navigate]);

  const refreshJoinData = useCallback(async () => {
    const meeting = activeMeetingRef.current;
    if (!meeting?.sessionId) return null;
    setIsRefreshing(true);
    try {
      let data = null;
      if (meeting.portal === 'teacher') {
        const res = await teacherSessionsApi.fetchSessionJoinData(meeting.sessionId);
        data = res?.data || res || null;
      } else if (meeting.portal === 'student') {
        data = await studentPortalApi.joinSession(meeting.sessionId);
      } else if (meeting.portal === 'admin') {
        const res = await adminSessionsApi.fetchMonitorJoinData(meeting.sessionId);
        data = res?.success ? res.data : null;
      }
      if (data && data.canJoinNow !== false) {
        const nextMeetingId = data.meetingId || data.meetingNumber || data.zoom?.id || data.data?.meetingNumber || data.data?.meetingId;
        const nextPasscode = data.passcode || data.password || data.pwd || data.zoom?.password || data.data?.password || data.data?.passcode;
        const nextSdkSignature = data.sdkSignature || data.signature || data.sdk_signature || data.data?.signature;
        const nextStartUrl = data.startUrl || data.start_url || data.zoomStartUrl || data.zoom_start_url || data.zoom?.start_url || data.zoom?.startUrl;
        const nextJoinUrl = data.joinUrl || data.join_url || data.zoomJoinUrl || data.zoom_join_url || data.zoom?.join_url || data.zoom?.joinUrl || data.url || data.link;
        const nextZak = data.zak || data.zakToken || data.zak_token || data.zoom?.zak || data.data?.zak;

        setActiveMeeting((prev) => {
          if (!prev || String(prev.sessionId) !== String(meeting.sessionId)) return prev;
          return {
            ...prev,
            ...(nextMeetingId ? { meetingId: nextMeetingId } : {}),
            ...(nextPasscode !== undefined ? { passcode: nextPasscode } : {}),
            ...(nextSdkSignature ? { sdkSignature: nextSdkSignature } : {}),
            ...(nextStartUrl ? { startUrl: nextStartUrl } : {}),
            ...(nextJoinUrl ? { joinUrl: nextJoinUrl } : {}),
            ...(nextZak ? { zakToken: nextZak } : {}),
            ...(data.role !== undefined ? { role: data.role } : {}),
            ...(data.userEmail ? { userEmail: data.userEmail } : {}),
          };
        });
      }
      return data;
    } catch {
      return null;
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const registerDockSlot = useCallback((sessionId, element) => {
    if (!sessionId || !element) return;
    setDockSlot({ sessionId: String(sessionId), element });
  }, []);

  const unregisterDockSlot = useCallback((sessionId, element) => {
    setDockSlot((prev) => {
      if (!prev) return null;
      if (String(prev.sessionId) === String(sessionId) && prev.element === element) {
        return null;
      }
      return prev;
    });
    setDockRect(null);
  }, []);

  // Measure dockSlot bounding rect smoothly for Teacher/Student docked overlay
  useEffect(() => {
    if (!dockSlot?.element || !activeMeeting || String(dockSlot.sessionId) !== String(activeMeeting.sessionId)) {
      return undefined;
    }
    const el = dockSlot.element;
    let rafId = null;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDockRect((prev) => {
          if (
            prev &&
            Math.abs(prev.top - rect.top) < 0.5 &&
            Math.abs(prev.left - rect.left) < 0.5 &&
            Math.abs(prev.width - rect.width) < 0.5 &&
            Math.abs(prev.height - rect.height) < 0.5
          ) {
            return prev;
          }
          return {
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
          };
        });
      } else {
        setDockRect(null);
      }
    };

    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measure();
      });
    };

    measure();
    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(el);
      resizeObserver.observe(document.body);
    }
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    window.addEventListener('scroll', scheduleMeasure, { passive: true, capture: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, { capture: true });
    };
  }, [dockSlot, activeMeeting]);

  // Logout cleanup: automatically end/close active meeting if user logs out
  useEffect(() => {
    if (!user && activeMeetingRef.current) {
      const meeting = activeMeetingRef.current;
      if (meeting.portal === 'teacher' && meeting.sessionId) {
        teacherSessionsApi.endSessionMeetingKeepalive(meeting.sessionId, { force: false });
      }
      clearLiveSessionStorage(meeting.portal);
      setActiveMeeting(null);
      setViewMode('docked');
      setDockRect(null);
    }
  }, [user]);

  // Persistent elapsed seconds counter
  useEffect(() => {
    if (!activeMeeting?.startedAt) {
      return undefined;
    }
    const tick = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - activeMeeting.startedAt) / 1000)));
    };
    const rafId = window.requestAnimationFrame(tick);
    const intervalId = setInterval(tick, 1000);
    return () => {
      window.cancelAnimationFrame(rafId);
      clearInterval(intervalId);
    };
  }, [activeMeeting?.startedAt]);

  // Persistent Teacher Heartbeat & pagehide keepalive across ALL pages
  useEffect(() => {
    const isTeacher = activeMeeting?.portal === 'teacher';
    const sessionId = activeMeeting?.sessionId;
    if (!isTeacher || !sessionId) return undefined;

    teacherSessionsApi.sendSessionHeartbeat(sessionId);
    const intervalId = setInterval(() => {
      teacherSessionsApi.sendSessionHeartbeat(sessionId);
    }, 45 * 1000);

    const handlePageHide = () => {
      teacherSessionsApi.endSessionMeetingKeepalive(sessionId, { force: false });
    };

    window.addEventListener('pagehide', handlePageHide);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [activeMeeting?.portal, activeMeeting?.sessionId]);

  // Persistent Student Failover Polling across ALL pages
  useEffect(() => {
    const isStudent = activeMeeting?.portal === 'student';
    const sessionId = activeMeeting?.sessionId;
    const currentMeetingId = activeMeeting?.meetingId;
    if (!isStudent || !sessionId || !currentMeetingId) return undefined;

    let isCancelled = false;
    let checkCount = 0;
    const maxChecks = 15;
    let trackedMeetingId = String(currentMeetingId);

    const intervalId = setInterval(async () => {
      if (isCancelled || checkCount >= maxChecks) {
        clearInterval(intervalId);
        return;
      }
      checkCount += 1;
      try {
        const freshData = await studentPortalApi.joinSession(sessionId);
        if (isCancelled || !freshData || freshData.canJoinNow === false) return;
        const freshMeetingId = freshData.meetingId || freshData.meetingNumber || null;
        if (freshMeetingId && String(freshMeetingId) !== trackedMeetingId) {
          trackedMeetingId = String(freshMeetingId);
          updateMeetingData({
            meetingId: freshMeetingId,
            passcode: freshData.passcode || freshData.password,
            sdkSignature: freshData.sdkSignature || freshData.signature,
            joinUrl: freshData.joinUrl || freshData.zoomJoinUrl || freshData.zoom_join_url,
            zakToken: freshData.zak || freshData.zakToken || freshData.zak_token,
          });
        }
      } catch {
        // Silent background failover check
      }
    }, 20 * 1000);

    return () => {
      isCancelled = true;
      clearInterval(intervalId);
    };
  }, [activeMeeting?.portal, activeMeeting?.sessionId, activeMeeting?.meetingId, updateMeetingData]);

  const effectiveDockRect =
    activeMeeting && dockSlot && String(dockSlot.sessionId) === String(activeMeeting.sessionId)
      ? dockRect
      : null;

  const isDockSlotMatched = Boolean(
    effectiveDockRect &&
    effectiveDockRect.width > 120 &&
    effectiveDockRect.height > 120
  );

  const effectiveElapsedSeconds = activeMeeting?.startedAt ? elapsedSeconds : 0;

  const value = useMemo(() => ({
    activeMeeting,
    viewMode,
    dockSlot,
    dockRect: effectiveDockRect,
    isDockSlotMatched,
    isRefreshing,
    elapsedSeconds: effectiveElapsedSeconds,
    startMeeting,
    updateMeetingData,
    minimizeMeeting,
    expandMeeting,
    toggleCompactMode,
    closeMeeting,
    refreshJoinData,
    registerDockSlot,
    unregisterDockSlot,
  }), [
    activeMeeting,
    viewMode,
    dockSlot,
    effectiveDockRect,
    isDockSlotMatched,
    isRefreshing,
    effectiveElapsedSeconds,
    startMeeting,
    updateMeetingData,
    minimizeMeeting,
    expandMeeting,
    toggleCompactMode,
    closeMeeting,
    refreshJoinData,
    registerDockSlot,
    unregisterDockSlot,
  ]);

  return (
    <ActiveMeetingContext.Provider value={value}>
      {children}
    </ActiveMeetingContext.Provider>
  );
}
