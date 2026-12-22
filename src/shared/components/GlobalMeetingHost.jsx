import { useState, useRef, useCallback, useEffect } from 'react';
import {
  X,
  Minimize,
  Maximize2,
  Minimize2,
  Radio,
  Clock,
  Users,
  GraduationCap,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useActiveMeeting } from '@/shared/context/useActiveMeeting.js';
import ZoomMeetingPlayer from './ZoomMeetingPlayer.jsx';

function formatElapsed(totalSecs) {
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const FLOATING_PRESETS = {
  sm: { width: 380, height: 250 },
  md: { width: 540, height: 380 },
  lg: { width: 760, height: 520 },
};
const SIDE_DEFAULT_WIDTH = 480;
const SIDE_MIN_WIDTH = 360;
const SIDE_MAX_WIDTH = 760;
const SIDE_INSET = 12;
const MIN_FLOATING_WIDTH = 340;
const MIN_FLOATING_HEIGHT = 220;
const COMPACT_WIDTH = 380;
const COMPACT_HEIGHT = 48;
const VIEWPORT_MARGIN = 16;

export default function GlobalMeetingHost() {
  const { i18n } = useTranslation();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const {
    activeMeeting,
    viewMode,
    dockRect,
    isDockSlotMatched,
    isRefreshing,
    elapsedSeconds,
    minimizeMeeting,
    expandMeeting,
    toggleCompactMode,
    closeMeeting,
    refreshJoinData,
  } = useActiveMeeting();

  const [dragPos, setDragPos] = useState(null); // { left, top } or null for default corner
  const [floatingPreset, setFloatingPreset] = useState('md'); // 'sm' | 'md' | 'lg' | 'side'
  const [customSize, setCustomSize] = useState(null); // { width, height } | null
  const [sideWidth, setSideWidth] = useState(SIDE_DEFAULT_WIDTH);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const adminCardRef = useRef(null);
  const dragStateRef = useRef(null);
  const resizeStateRef = useRef(null);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleToggleAdminFullscreen = useCallback(() => {
    const el = adminCardRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  const handleChangeFloatingPreset = useCallback((nextPreset) => {
    setFloatingPreset(nextPreset);
    setCustomSize(null);
    if (nextPreset === 'side') return;
    const presetDims = FLOATING_PRESETS[nextPreset] || FLOATING_PRESETS.md;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const targetW = Math.min(presetDims.width, Math.max(MIN_FLOATING_WIDTH, vw - VIEWPORT_MARGIN * 2));
    const targetH = Math.min(presetDims.height, Math.max(MIN_FLOATING_HEIGHT, vh - VIEWPORT_MARGIN * 2));
    setDragPos((prev) => {
      if (!prev) return null;
      const maxLeft = Math.max(VIEWPORT_MARGIN, vw - targetW - VIEWPORT_MARGIN);
      const maxTop = Math.max(VIEWPORT_MARGIN, vh - targetH - VIEWPORT_MARGIN);
      return {
        left: Math.min(maxLeft, Math.max(VIEWPORT_MARGIN, prev.left)),
        top: Math.min(maxTop, Math.max(VIEWPORT_MARGIN, prev.top)),
      };
    });
  }, []);

  const handlePointerDown = useCallback((e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const container = e.currentTarget.closest('[data-global-meeting-shell="true"]');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      width: rect.width,
      height: rect.height,
    };
    setIsInteracting(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, []);

  const handlePointerMove = useCallback((e) => {
    const state = dragStateRef.current;
    if (!state || e.pointerId !== state.pointerId) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - state.width - VIEWPORT_MARGIN);
    const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - state.height - VIEWPORT_MARGIN);
    const left = Math.min(maxLeft, Math.max(VIEWPORT_MARGIN, state.originLeft + dx));
    const top = Math.min(maxTop, Math.max(VIEWPORT_MARGIN, state.originTop + dy));
    setDragPos({ left, top });
  }, []);

  const handlePointerUp = useCallback((e) => {
    const state = dragStateRef.current;
    if (!state || e.pointerId !== state.pointerId) return;
    dragStateRef.current = null;
    setIsInteracting(Boolean(resizeStateRef.current));
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }, []);

  const handleResizePointerDown = useCallback((e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.stopPropagation();
    const container = e.currentTarget.closest('[data-global-meeting-shell="true"]');
    if (!container) return;
    const rect = container.getBoundingClientRect();
    resizeStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      originRight: rect.right,
      originWidth: rect.width,
      originHeight: rect.height,
      isSide: floatingPreset === 'side',
      rtl: isRtl,
    };
    setIsInteracting(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }, [floatingPreset, isRtl]);

  const handleResizePointerMove = useCallback((e) => {
    const state = resizeStateRef.current;
    if (!state || e.pointerId !== state.pointerId) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    if (state.isSide) {
      const rawW = state.rtl ? state.originWidth + dx : state.originWidth - dx;
      const maxW = Math.max(SIDE_MIN_WIDTH, Math.min(SIDE_MAX_WIDTH, window.innerWidth - 120));
      setSideWidth(Math.round(Math.min(maxW, Math.max(SIDE_MIN_WIDTH, rawW))));
      return;
    }
    const maxW = Math.max(MIN_FLOATING_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2);
    const maxH = Math.max(MIN_FLOATING_HEIGHT, window.innerHeight - VIEWPORT_MARGIN * 2);
    const rawW = state.rtl ? state.originWidth + dx : state.originWidth - dx;
    const rawH = state.originHeight + dy;
    const width = Math.round(Math.min(maxW, Math.max(MIN_FLOATING_WIDTH, rawW)));
    const height = Math.round(Math.min(maxH, Math.max(MIN_FLOATING_HEIGHT, rawH)));
    const rawLeft = state.rtl ? state.originLeft : state.originRight - width;
    const left = Math.min(Math.max(VIEWPORT_MARGIN, rawLeft), Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN));
    const top = Math.min(Math.max(VIEWPORT_MARGIN, state.originTop), Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN));
    setCustomSize({ width, height });
    setDragPos({ left, top });
  }, []);

  const handleResizePointerUp = useCallback((e) => {
    const state = resizeStateRef.current;
    if (!state || e.pointerId !== state.pointerId) return;
    resizeStateRef.current = null;
    setIsInteracting(Boolean(dragStateRef.current));
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }, []);

  const handleLeave = useCallback((_destination, opts = {}) => {
    if (!activeMeeting) return;
    const skipIframeEnd = Boolean(opts?.fromZoomSdk);
    if (activeMeeting.portal === 'teacher') {
      closeMeeting({ endTeacherSession: true, navigateTo: '/dashboard/teacher/live?stage=after', skipIframeEnd });
    } else if (activeMeeting.portal === 'student') {
      closeMeeting({ navigateTo: '/dashboard/student/schedule', skipIframeEnd });
    } else {
      closeMeeting({ skipIframeEnd });
    }
  }, [activeMeeting, closeMeeting]);

  if (!activeMeeting) return null;

  const isAdmin = activeMeeting.portal === 'admin';
  const elapsedLabel = formatElapsed(elapsedSeconds);

  let effectiveMode;
  if (isAdmin) {
    effectiveMode = viewMode; // 'docked' | 'floating' | 'compact'
  } else if (viewMode === 'docked' && isDockSlotMatched) {
    effectiveMode = 'docked';
  } else if (viewMode === 'compact') {
    effectiveMode = 'compact';
  } else {
    effectiveMode = 'floating';
  }

  const isAdminModalDocked = isAdmin && effectiveMode === 'docked';
  const isPortalDocked = !isAdmin && effectiveMode === 'docked';
  const isCompact = effectiveMode === 'compact';
  const isFloating = effectiveMode === 'floating';
  const isSideDock = isFloating && floatingPreset === 'side';

  const dragHandleProps =
    (isFloating && !isSideDock) || isCompact
      ? {
          onPointerDown: handlePointerDown,
          onPointerMove: handlePointerMove,
          onPointerUp: handlePointerUp,
          onPointerCancel: handlePointerUp,
        }
      : undefined;

  const resizeHandleProps = isFloating
    ? {
        onPointerDown: handleResizePointerDown,
        onPointerMove: handleResizePointerMove,
        onPointerUp: handleResizePointerUp,
        onPointerCancel: handleResizePointerUp,
      }
    : undefined;

  let shellStyle;
  let shellClassName;

  if (isAdminModalDocked) {
    shellClassName = 'fixed inset-0 z-[9990] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm cursor-pointer';
    shellStyle = undefined;
  } else if (isPortalDocked && dockRect) {
    shellClassName = 'fixed z-[45] flex flex-col';
    shellStyle = {
      top: `${dockRect.top}px`,
      left: `${dockRect.left}px`,
      width: `${dockRect.width}px`,
      height: `${dockRect.height}px`,
    };
  } else if (isCompact) {
    shellClassName = 'fixed z-[9990] flex flex-col';
    const maxW = Math.min(COMPACT_WIDTH, typeof window !== 'undefined' ? window.innerWidth - VIEWPORT_MARGIN * 2 : COMPACT_WIDTH);
    shellStyle = dragPos
      ? {
          top: `${Math.min(dragPos.top, window.innerHeight - COMPACT_HEIGHT - VIEWPORT_MARGIN)}px`,
          left: `${Math.min(dragPos.left, window.innerWidth - maxW - VIEWPORT_MARGIN)}px`,
          width: `${maxW}px`,
        }
      : {
          bottom: `${VIEWPORT_MARGIN}px`,
          ...(isRtl ? { left: `${VIEWPORT_MARGIN}px` } : { right: `${VIEWPORT_MARGIN}px` }),
          width: `${maxW}px`,
        };
  } else if (isSideDock) {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const clampedSideW = Math.max(SIDE_MIN_WIDTH, Math.min(sideWidth, Math.min(SIDE_MAX_WIDTH, vw - 120)));
    shellClassName = 'fixed z-[9990] flex flex-col';
    shellStyle = {
      top: `${SIDE_INSET}px`,
      bottom: `${SIDE_INSET}px`,
      width: `${clampedSideW}px`,
      ...(isRtl ? { left: `${SIDE_INSET}px` } : { right: `${SIDE_INSET}px` }),
    };
  } else {
    const baseSize = customSize || FLOATING_PRESETS[floatingPreset] || FLOATING_PRESETS.md;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const maxW = Math.min(baseSize.width, Math.max(MIN_FLOATING_WIDTH, vw - VIEWPORT_MARGIN * 2));
    const maxH = Math.min(baseSize.height, Math.max(MIN_FLOATING_HEIGHT, vh - VIEWPORT_MARGIN * 2));
    shellClassName = 'fixed z-[9990] flex flex-col';
    shellStyle = dragPos
      ? {
          top: `${Math.min(Math.max(VIEWPORT_MARGIN, dragPos.top), Math.max(VIEWPORT_MARGIN, vh - maxH - VIEWPORT_MARGIN))}px`,
          left: `${Math.min(Math.max(VIEWPORT_MARGIN, dragPos.left), Math.max(VIEWPORT_MARGIN, vw - maxW - VIEWPORT_MARGIN))}px`,
          width: `${maxW}px`,
          height: `${maxH}px`,
        }
      : {
          bottom: `${VIEWPORT_MARGIN}px`,
          ...(isRtl ? { left: `${VIEWPORT_MARGIN}px` } : { right: `${VIEWPORT_MARGIN}px` }),
          width: `${maxW}px`,
          height: `${maxH}px`,
        };
  }

  return (
    <div
      data-global-meeting-shell="true"
      data-meeting-portal={activeMeeting.portal}
      data-meeting-mode={effectiveMode}
      data-meeting-preset={isFloating ? floatingPreset : effectiveMode}
      className={shellClassName}
      style={shellStyle}
      dir={isRtl ? 'rtl' : 'ltr'}
      onClick={
        isAdminModalDocked
          ? (e) => {
              if (e.target === e.currentTarget) minimizeMeeting();
            }
          : undefined
      }
    >
      <div
        ref={adminCardRef}
        className={
          isAdminModalDocked
            ? `relative w-full bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col cursor-default ${
                isFullscreen ? 'h-full max-h-none rounded-none' : 'max-w-6xl max-h-[92vh] h-[85vh]'
              }`
            : 'w-full h-full flex flex-col min-h-0'
        }
      >
        {isAdminModalDocked && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950 text-white shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="relative flex h-3.5 w-3.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-500" />
              </span>
              <div className="min-w-0 text-start">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black text-white truncate">
                    {isRtl ? 'مراقبة وإشراف الحصة المباشرة' : 'Live Session Supervision'}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-black">
                    <Radio size={12} className="animate-pulse" />
                    <span>{isRtl ? 'مباشر الآن' : 'LIVE'}</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-1">
                  <span className="font-bold text-emerald-400">
                    {activeMeeting.groupName || (isRtl ? 'مجموعة دراسية' : 'Study Group')}
                  </span>
                  {activeMeeting.sessionTitle && (
                    <span className="text-slate-400">• {activeMeeting.sessionTitle}</span>
                  )}
                  {activeMeeting.teacherName && (
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <GraduationCap size={13} className="text-amber-400" />
                      <span>{activeMeeting.teacherName}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-slate-400 font-mono">
                    <Clock size={12} />
                    <span>{elapsedLabel}</span>
                  </span>
                  {activeMeeting.studentsCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Users size={12} />
                      <span>{activeMeeting.studentsCount} {isRtl ? 'طلاب' : 'Students'}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={minimizeMeeting}
                data-meeting-minimize="true"
                title={isRtl ? 'تصغير المراقبة للتنقل في المنصة' : 'Minimize monitor to browse'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-300 hover:text-white transition-colors border border-slate-700 text-xs font-bold cursor-pointer"
              >
                <Minimize size={15} />
                <span className="hidden sm:inline">{isRtl ? 'تصغير للتصفح' : 'Minimize'}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleAdminFullscreen}
                title={isFullscreen ? (isRtl ? 'إنهاء وضع ملء الشاشة' : 'Exit Fullscreen') : (isRtl ? 'ملء الشاشة' : 'Fullscreen')}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors border border-slate-800 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
              <button
                type="button"
                onClick={() => closeMeeting()}
                data-meeting-leave="true"
                title={isRtl ? 'إغلاق المراقبة' : 'Close Monitor'}
                className="p-2 rounded-xl bg-slate-900 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 transition-colors border border-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Single persistent ZoomMeetingPlayer instance across all layout modes */}
        <ZoomMeetingPlayer
          key={activeMeeting.sessionId}
          meetingId={activeMeeting.meetingId}
          passcode={activeMeeting.passcode}
          role={activeMeeting.role ?? 0}
          sdkSignature={activeMeeting.sdkSignature}
          startUrl={activeMeeting.startUrl}
          joinUrl={activeMeeting.joinUrl}
          zakToken={activeMeeting.zakToken}
          leaveUrl={activeMeeting.leaveUrl}
          userName={activeMeeting.userName}
          userEmail={activeMeeting.userEmail}
          sessionTitle={activeMeeting.sessionTitle}
          className={isCompact ? 'w-full' : 'w-full flex-1 min-h-0 h-full'}
          onRefreshJoinData={refreshJoinData}
          isRefreshing={isRefreshing}
          showExternalJoinButton={activeMeeting.showExternalJoinButton !== false}
          layoutMode={effectiveMode}
          onMinimize={minimizeMeeting}
          onExpand={expandMeeting}
          onToggleCompact={toggleCompactMode}
          onLeaveMeeting={handleLeave}
          elapsedLabel={elapsedLabel}
          dragHandleProps={dragHandleProps}
          portal={activeMeeting.portal}
          floatingPreset={floatingPreset}
          onChangeFloatingPreset={handleChangeFloatingPreset}
          isInteracting={isInteracting}
          resizeHandleProps={resizeHandleProps}
        />

        {isAdminModalDocked && (
          <div className="px-5 py-3 border-t border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold text-slate-300">
                {isRtl ? 'وضع إشراف الإدارة (دور المراقب)' : 'Admin Supervisory Mode (Observer)'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
