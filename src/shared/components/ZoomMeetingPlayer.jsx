import { useState, useEffect, useRef } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Sliders,
  Maximize2,
  Minimize2,
  RotateCcw,
  ExternalLink,
  PictureInPicture2,
  Minimize,
  Minus,
  Plus,
  LogOut,
  GripHorizontal,
  PanelLeft,
  PanelRight,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import DevicePreviewModal from './DevicePreviewModal.jsx';

export default function ZoomMeetingPlayer({
  meetingId,
  passcode,
  role = 0,
  sdkSignature,
  startUrl,
  joinUrl,
  zakToken,
  leaveUrl,
  userName = '',
  userEmail = import.meta.env?.VITE_ZOOM_EMAIL || import.meta.env?.NEXT_PUBLIC_ZOOM_EMAIL || 'manartalezzacademy1@gmail.com',
  sessionTitle = '',
  className = '',
  onRefreshJoinData,
  isRefreshing = false,
  showExternalJoinButton = true,
  layoutMode = 'docked',
  onMinimize,
  onExpand,
  onToggleCompact,
  onLeaveMeeting,
  elapsedLabel = '',
  dragHandleProps,
  portal = 'teacher',
  floatingPreset = 'md',
  onChangeFloatingPreset,
  isInteracting = false,
  resizeHandleProps,
}) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isSafari = /Safari/i.test(userAgent) && !/(Chrome|Chromium|CriOS|Edg|OPR)/i.test(userAgent);
  const containerRef = useRef(null);
  const iframeRef = useRef(null);
  const mediaSyncTimerRef = useRef(null);
  const iframeLoadSyncTimerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeKey, setIframeKey] = useState(1);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isPipReady, setIsPipReady] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [mountedAt] = useState(() => Date.now());
  const [embedLang] = useState(() => (isRtl ? 'ar' : 'en'));
  const cleanMeetingId = String(meetingId || '').replace(/\s/g, '');
  const cleanPasscode = String(passcode || '');
  const isHost = Number(role) === 1;
  const isFloating = layoutMode === 'floating';
  const isCompact = layoutMode === 'compact';
  const isDocked = !isFloating && !isCompact;
  const isSideDock = isFloating && floatingPreset === 'side';
  const isSmallFloating = isFloating && floatingPreset === 'sm';
  const pipTitle = isSafari
    ? t('teacherLive.safariPipUnavailable', 'النافذة العائمة غير متاحة على Safari حاليًا')
    : isPipReady
      ? (isRtl ? 'فتح الحصة في نافذة عائمة' : 'Open meeting in a floating window')
      : (isRtl ? 'تتوفر بعد الاتصال بالحصة' : 'Available after joining the meeting');
  const candidateEmbedUrl = (() => {
    if (!cleanMeetingId && !startUrl && !joinUrl) return '';
    const params = new URLSearchParams();
    if (cleanMeetingId) params.set('meetingId', cleanMeetingId);
    if (cleanPasscode) params.set('passcode', cleanPasscode);
    params.set('role', String(role));
    const extractedSdkKey = (() => {
      try {
        if (!sdkSignature || !sdkSignature.includes('.')) return '';
        const payload = JSON.parse(atob(sdkSignature.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        return payload.sdkKey || payload.appKey || '';
      } catch {
        return '';
      }
    })();
    const finalSdkKey = extractedSdkKey || import.meta.env?.VITE_ZOOM_SDK_KEY || 'O3n0tKuQ0WS9yk0N9JeqQ';
    params.set('sdkKey', finalSdkKey);
    if (sdkSignature) params.set('sdkSignature', sdkSignature);
    const startUrlZak = (() => {
      try {
        return startUrl ? new URL(startUrl).searchParams.get('zak') || '' : '';
      } catch {
        return '';
      }
    })();
    const effectiveZak = zakToken || startUrlZak || '';
    if (effectiveZak) params.set('zak', effectiveZak);
    if (leaveUrl) params.set('leaveUrl', leaveUrl);
    if (userName) params.set('userName', userName);
    const effectiveEmail = userEmail || import.meta.env?.VITE_ZOOM_EMAIL || import.meta.env?.NEXT_PUBLIC_ZOOM_EMAIL || 'manartalezzacademy1@gmail.com';
    if (effectiveEmail) params.set('userEmail', effectiveEmail);
    if (startUrl) params.set('startUrl', startUrl);
    if (joinUrl) params.set('joinUrl', joinUrl);
    params.set('_v', '12');
    params.set('lang', embedLang);
    params.set('_t', String(mountedAt));
    params.set('_k', String(iframeKey));
    return `/zoom-embed.html?${params.toString()}`;
  })();
  const [latchedEmbed, setLatchedEmbed] = useState(() => ({
    meetingId: cleanMeetingId,
    key: iframeKey,
    url: candidateEmbedUrl,
  }));
  if (
    latchedEmbed.meetingId !== cleanMeetingId ||
    latchedEmbed.key !== iframeKey ||
    (!latchedEmbed.url && candidateEmbedUrl)
  ) {
    setLatchedEmbed({
      meetingId: cleanMeetingId,
      key: iframeKey,
      url: candidateEmbedUrl,
    });
  }
  const embedUrl = latchedEmbed.url;
  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };
  const scheduleMediaStateRequest = (delayMs = 600) => {
    if (mediaSyncTimerRef.current) clearTimeout(mediaSyncTimerRef.current);
    mediaSyncTimerRef.current = setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'ZOOM_REQUEST_MEDIA_STATE' },
        '*'
      );
    }, delayMs);
  };
  const handleIframeLoad = () => {
    if (iframeLoadSyncTimerRef.current) clearTimeout(iframeLoadSyncTimerRef.current);
    iframeLoadSyncTimerRef.current = setTimeout(() => {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'ZOOM_REQUEST_MEDIA_STATE' },
        '*'
      );
    }, 300);
  };
  const handleToggleMic = () => {
    const nextState = !isMicMuted;
    setIsMicMuted(nextState);
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'ZOOM_TOGGLE_AUDIO', mute: nextState },
        '*'
      );
      scheduleMediaStateRequest(600);
    }
  };
  const handleToggleCamera = () => {
    const nextState = !isCameraOff;
    setIsCameraOff(nextState);
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'ZOOM_TOGGLE_VIDEO', stopVideo: nextState },
        '*'
      );
      scheduleMediaStateRequest(1200);
    }
  };
  const handleOpenFloatingWindow = () => {
    const enterPictureInPicture = iframeRef.current?.contentWindow?.__zoomPiPAction;
    if (typeof enterPictureInPicture !== 'function') return;

    try {
      Promise.resolve(enterPictureInPicture({ action: 'enterpictureinpicture', reason: 'user' }))
        .catch((error) => console.error('[Zoom PiP] Could not open floating window:', error));
    } catch (error) {
      console.error('[Zoom PiP] Could not open floating window:', error);
    }
  };
  const handleReloadStream = () => {
    setIsPipReady(false);
    setIframeKey((prev) => prev + 1);
  };
  const handleRefreshServerData = async () => {
    if (onRefreshJoinData) {
      await Promise.resolve(onRefreshJoinData());
    }
    setIsPipReady(false);
    setIframeKey((prev) => prev + 1);
  };
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const handleZoomMessage = (event) => {
      if (event.data?.type === 'ZOOM_MEETING_LEFT') {
        const destination = event.data.leaveUrl || leaveUrl || (isHost ? '/dashboard/teacher/sessions' : '/dashboard/student/schedule');
        if (onLeaveMeeting) {
          onLeaveMeeting(destination, { fromZoomSdk: true });
        } else {
          window.location.href = destination;
        }
      } else if (
        event.data?.type === 'ZOOM_MEDIA_STATE' &&
        event.origin === window.location.origin &&
        event.source === iframeRef.current?.contentWindow
      ) {
        if (typeof event.data.isMuted === 'boolean') {
          setIsMicMuted(event.data.isMuted);
        }
        if (typeof event.data.isVideoOff === 'boolean') {
          setIsCameraOff(event.data.isVideoOff);
        }
      } else if (
        event.data?.type === 'ZOOM_PIP_ACTION_READY' &&
        event.origin === window.location.origin &&
        event.source === iframeRef.current?.contentWindow
      ) {
        setIsPipReady(Boolean(event.data.available));
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('message', handleZoomMessage);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('message', handleZoomMessage);
      if (mediaSyncTimerRef.current) clearTimeout(mediaSyncTimerRef.current);
      if (iframeLoadSyncTimerRef.current) clearTimeout(iframeLoadSyncTimerRef.current);
    };
  }, [isHost, leaveUrl, onLeaveMeeting]);
  const resolvedTitle = sessionTitle || t('teacherLive.liveSessionTitle', 'الحصة المباشرة');
  const leaveTooltip = portal === 'admin'
    ? (isRtl ? 'إغلاق المراقبة' : 'Close Monitor')
    : portal === 'teacher'
      ? (isRtl ? 'إنهاء الحصة ومغادرة الاجتماع' : 'End Session & Leave')
      : (isRtl ? 'مغادرة الحصة' : 'Leave Session');

  return (
    <div
      ref={containerRef}
      data-zoom-layout-mode={layoutMode}
      className={`relative bg-[#080d14] ${
        isCompact
          ? 'rounded-2xl border border-slate-700/80 shadow-2xl'
          : isFloating
            ? 'rounded-2xl border border-slate-700/80 shadow-2xl'
            : portal === 'admin'
              ? 'rounded-none border-0 shadow-none'
              : 'rounded-3xl border border-slate-800 shadow-2xl'
      } overflow-hidden flex flex-col text-white ${className}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {isDocked ? (
        <div className="bg-[#0b131e] px-4 sm:px-6 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black text-sm text-white truncate">
                  {resolvedTitle}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {showExternalJoinButton && (joinUrl || startUrl || cleanMeetingId) && (
              <button
                type="button"
                onClick={() => {
                  const target = isHost ? (startUrl || joinUrl) : (joinUrl || startUrl);
                  if (target) {
                    window.open(target, '_blank', 'noopener,noreferrer');
                  } else if (cleanMeetingId) {
                    const fallbackZoom = `https://zoom.us/j/${cleanMeetingId}${cleanPasscode ? `?pwd=${cleanPasscode}` : ''}`;
                    window.open(fallbackZoom, '_blank', 'noopener,noreferrer');
                  }
                }}
                className="px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-1.5"
                title={isRtl ? 'انضمام مباشر للحصة' : 'Join Meeting'}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isRtl ? 'انضمام' : 'Join'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleMic}
              className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 ${
                isMicMuted
                  ? 'bg-rose-600/90 hover:bg-rose-700 text-white border border-rose-500/40'
                  : 'bg-emerald-600/90 hover:bg-emerald-700 text-white border border-emerald-500/40'
              }`}
              title={isMicMuted ? (isRtl ? 'تشغيل المايك' : 'Unmute Mic') : (isRtl ? 'كتم المايك' : 'Mute Mic')}
            >
              {isMicMuted ? <MicOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" /> : <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />}
              <span className="font-extrabold text-xs">
                {isMicMuted ? (isRtl ? 'المايك مكتوم' : 'Mic Muted') : (isRtl ? 'المايك يعمل' : 'Mic On')}
              </span>
            </button>
            <button
              type="button"
              onClick={handleToggleCamera}
              data-meeting-docked-cam-btn="true"
              aria-pressed={isCameraOff}
              className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 ${
                isCameraOff
                  ? 'bg-rose-600/90 hover:bg-rose-700 text-white border border-rose-500/40'
                  : 'bg-blue-600/90 hover:bg-blue-700 text-white border border-blue-500/40'
              }`}
              title={isCameraOff ? (isRtl ? 'تشغيل الكاميرا' : 'Start Video') : (isRtl ? 'إيقاف الكاميرا' : 'Stop Video')}
            >
              {isCameraOff ? <VideoOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" /> : <Video className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />}
              <span className="font-extrabold text-xs">
                {isCameraOff ? (isRtl ? 'الكاميرا مغلقة' : 'Camera Off') : (isRtl ? 'الكاميرا تعمل' : 'Camera On')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsPreviewModalOpen(true)}
              className="px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 hover:text-amber-200 border border-amber-500/30 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              title={isRtl ? 'فحص وتجهيز الكاميرا والمايك' : 'Check Devices'}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isRtl ? 'فحص الأجهزة' : 'Check Devices'}</span>
            </button>
            {onMinimize && portal !== 'admin' && (
              <button
                type="button"
                onClick={onMinimize}
                data-meeting-minimize="true"
                className="px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-200 hover:text-white border border-emerald-400/30 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
                title={isRtl ? 'تصغير الحصة للتنقل في المنصة' : 'Minimize to browse platform'}
              >
                <Minimize className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isRtl ? 'تصغير للتصفح' : 'Minimize'}</span>
              </button>
            )}
            <span className="inline-flex" title={pipTitle}>
              <button
                type="button"
                onClick={handleOpenFloatingWindow}
                disabled={isSafari || !isPipReady}
                className="px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 text-teal-200 hover:text-teal-100 border border-teal-400/30 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
                title={pipTitle}
                aria-label={isRtl ? 'نافذة عائمة' : 'Picture-in-Picture'}
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{isRtl ? 'نافذة عائمة' : 'Picture-in-Picture'}</span>
              </button>
            </span>
            {onRefreshJoinData && (
              <button
                type="button"
                onClick={handleRefreshServerData}
                disabled={isRefreshing}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                title={t('teacherLive.refreshLinkFromServer', 'تحديث رابط الحصة من الخادم')}
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={handleReloadStream}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title={isRtl ? 'إعادة تحميل البث' : 'Reload stream'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title={isFullscreen ? (isRtl ? 'تصغير' : 'Exit fullscreen') : (isRtl ? 'ملء الشاشة' : 'Fullscreen')}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      ) : (
        <div
          {...(isSideDock ? {} : (dragHandleProps || {}))}
          className={`bg-[#0b131e] ${isSmallFloating ? 'px-2 py-1.5' : 'px-3 py-2'} flex items-center justify-between gap-1.5 shrink-0 select-none touch-none ${
            isFloating ? 'border-b border-slate-800' : ''
          } ${isSideDock ? '' : 'cursor-grab active:cursor-grabbing'}`}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {!isSideDock && !isSmallFloating && (
              <GripHorizontal className="w-4 h-4 text-slate-500 shrink-0" />
            )}
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500" />
            </span>
            <span className="font-bold text-xs text-white truncate" title={resolvedTitle}>
              {resolvedTitle}
            </span>
            {elapsedLabel && !isSmallFloating && (
              <span className="font-mono text-[11px] font-bold text-emerald-400 shrink-0">
                {elapsedLabel}
              </span>
            )}
          </div>
          <div
            className="flex items-center gap-1 shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {isFloating && onChangeFloatingPreset && (
              <div
                className="flex items-center bg-white/5 border border-white/10 rounded-lg p-0.5 gap-0.5 shrink-0"
                role="group"
                aria-label={isRtl ? 'حجم النافذة' : 'Window size'}
              >
                {[
                  { key: 'sm', label: 'S', title: isRtl ? 'صغير (فيديو فقط)' : 'Small (Video only)' },
                  { key: 'md', label: 'M', title: isRtl ? 'متوسط' : 'Medium' },
                  { key: 'lg', label: 'L', title: isRtl ? 'كبير' : 'Large' },
                ].map((preset) => {
                  const active = floatingPreset === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      data-meeting-preset-btn={preset.key}
                      aria-pressed={active}
                      onClick={() => onChangeFloatingPreset(preset.key)}
                      title={preset.title}
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold leading-none h-5 min-w-[20px] flex items-center justify-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  data-meeting-preset-btn="side"
                  aria-pressed={floatingPreset === 'side'}
                  onClick={() => onChangeFloatingPreset('side')}
                  title={isRtl ? 'تثبيت كلوحة جانبية' : 'Dock as side panel'}
                  className={`px-1 py-0.5 rounded-md h-5 min-w-[22px] flex items-center justify-center transition-colors cursor-pointer ${
                    floatingPreset === 'side'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {isRtl ? <PanelLeft className="w-3 h-3" /> : <PanelRight className="w-3 h-3" />}
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={handleToggleMic}
              data-meeting-mic-btn="true"
              aria-pressed={isMicMuted}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isMicMuted ? 'bg-rose-600/90 text-white' : 'bg-emerald-600/80 hover:bg-emerald-600 text-white'
              }`}
              title={isMicMuted ? (isRtl ? 'تشغيل المايك' : 'Unmute Mic') : (isRtl ? 'كتم المايك' : 'Mute Mic')}
            >
              {isMicMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
            {isFloating && (
              <button
                type="button"
                onClick={handleToggleCamera}
                data-meeting-cam-btn="true"
                aria-pressed={isCameraOff}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isCameraOff ? 'bg-rose-600/90 text-white' : 'bg-blue-600/80 hover:bg-blue-600 text-white'
                }`}
                title={isCameraOff ? (isRtl ? 'تشغيل الكاميرا' : 'Start Video') : (isRtl ? 'إيقاف الكاميرا' : 'Stop Video')}
              >
                {isCameraOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
              </button>
            )}
            {onToggleCompact && (
              isCompact ? (
                <button
                  type="button"
                  onClick={onToggleCompact}
                  data-meeting-compact-toggle="true"
                  className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 hover:text-white border border-sky-400/30 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  title={isRtl ? 'إظهار النافذة المصغّرة' : 'Restore mini window'}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إظهار' : 'Show'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleCompact}
                  data-meeting-compact-toggle="true"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
                  title={isRtl ? 'طي لشريط صوت فقط' : 'Collapse to audio bar'}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
              )
            )}
            {onExpand && (
              <button
                type="button"
                onClick={onExpand}
                data-meeting-expand="true"
                className="p-1.5 rounded-lg bg-[#0f7a6c] hover:bg-[#0c6156] text-white transition-colors cursor-pointer"
                title={isRtl ? 'العودة للحصة' : 'Return to meeting'}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onLeaveMeeting && (
              <button
                type="button"
                onClick={() => onLeaveMeeting(leaveUrl)}
                data-meeting-leave="true"
                className="p-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white transition-colors cursor-pointer"
                title={leaveTooltip}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
      {/* Single persistent iframe container — NEVER unmounted or moved across layout modes */}
      <div
        className={
          isCompact
            ? 'absolute w-px h-px overflow-hidden opacity-0 pointer-events-none -z-10'
            : isFloating
              ? 'relative w-full flex-1 min-h-0 bg-[#020508] overflow-hidden flex flex-col justify-center items-center'
              : 'relative w-full flex-1 min-h-[320px] sm:min-h-[360px] bg-[#020508] overflow-hidden flex flex-col justify-center items-center'
        }
      >
        {!embedUrl && !cleanMeetingId ? (
          <div className="max-w-md mx-6 text-center flex flex-col items-center gap-3 p-6 rounded-3xl bg-[#0f172a] border border-white/10">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
              <Video className="w-6 h-6" />
            </div>
            <div className="font-black text-base">
              {t('teacherLive.noMeetingLink', 'لا يوجد رابط للحصة')}
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              {t('teacherLive.noMeetingLinkHint', 'لم يُرسل الخادم رابط الحصة بعد. انقر على الزر أدناه لجلب رابط الحصة من الخادم.')}
            </p>
            <button
              type="button"
              onClick={handleRefreshServerData}
              disabled={isRefreshing}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{t('teacherLive.fetchLinkNow', 'تحديث بيانات الحصة')}</span>
            </button>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            key={iframeKey}
            src={embedUrl}
            onLoad={handleIframeLoad}
            title="Zoom Live Meeting Stream"
            className={`w-full h-full border-0 relative z-10 flex-1 ${isInteracting ? 'pointer-events-none' : ''}`}
            allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write; speaker-selection; picture-in-picture; unload"
          />
        )}
      </div>
      {isDocked && (
        <div className="bg-[#0b131e] px-4 sm:px-6 py-2.5 border-t border-slate-800 text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {isHost
                ? t('teacherLive.hostLiveHint', 'أنت متصل الآن كمعلّم رئيسي (Host). يمكنك الشرح ومشاركة الشاشة وتقييم الطلاب في نفس الوقت.')
                : (userName.includes('إدارة') || userName.includes('Admin'))
                ? (isRtl ? 'أنت متصل الآن بوضع المراقبة والإشراف المباشر.' : 'You are connected in live supervisory mode.')
                : t('studentDashboard.live.participantLiveHint', 'أنت متصل الآن بالحصة المباشرة. يمكنك متابعة الشرح والتفاعل مع المعلم.')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMic}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                isMicMuted ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {isMicMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{isMicMuted ? (isRtl ? 'المايك مكتوم' : 'Muted') : (isRtl ? 'المايك يعمل' : 'Mic Active')}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleCamera}
              data-meeting-docked-cam-btn="true"
              aria-pressed={isCameraOff}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                isCameraOff ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
              }`}
            >
              {isCameraOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
              <span>{isCameraOff ? (isRtl ? 'الكاميرا مغلقة' : 'Off') : (isRtl ? 'الكاميرا تعمل' : 'Video Active')}</span>
            </button>
          </div>
        </div>
      )}
      <DevicePreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        isRtl={isRtl}
      />
      {isFloating && resizeHandleProps && (
        isSideDock ? (
          <div
            {...resizeHandleProps}
            data-meeting-resize-handle="side"
            aria-label={isRtl ? 'تغيير عرض اللوحة الجانبية' : 'Resize side panel'}
            className={`absolute top-0 bottom-0 w-2.5 z-30 cursor-ew-resize touch-none group flex items-center justify-center ${
              isRtl ? 'right-0' : 'left-0'
            } hover:bg-emerald-500/25 transition-colors`}
          >
            <span className="w-0.5 h-12 rounded-full bg-slate-500/60 group-hover:bg-emerald-400 transition-colors" />
          </div>
        ) : (
          <div
            {...resizeHandleProps}
            data-meeting-resize-handle="corner"
            aria-label={isRtl ? 'تغيير حجم النافذة' : 'Resize window'}
            className={`absolute bottom-0 w-5 h-5 z-30 touch-none flex items-end justify-center p-0.5 ${
              isRtl ? 'right-0 cursor-nwse-resize' : 'left-0 cursor-nesw-resize'
            }`}
          >
            <svg
              viewBox="0 0 12 12"
              className={`w-3.5 h-3.5 text-slate-400 hover:text-emerald-400 transition-colors ${isRtl ? '' : '-scale-x-100'}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <path d="M10.5 3.5L3.5 10.5M10.5 7.5L7.5 10.5" />
            </svg>
          </div>
        )
      )}
    </div>
  );
}
