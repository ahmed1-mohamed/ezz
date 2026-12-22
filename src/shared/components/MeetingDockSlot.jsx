import { useEffect, useRef } from 'react';
import { Maximize2, Video } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useActiveMeeting } from '@/shared/context/useActiveMeeting.js';

export default function MeetingDockSlot({ sessionId, className = '' }) {
  const { i18n } = useTranslation();
  const isRtl = i18n?.language?.startsWith('ar') ?? true;
  const slotRef = useRef(null);
  const {
    activeMeeting,
    viewMode,
    registerDockSlot,
    unregisterDockSlot,
    expandMeeting,
  } = useActiveMeeting();

  useEffect(() => {
    const el = slotRef.current;
    if (!sessionId || !el) return undefined;
    registerDockSlot(sessionId, el);
    return () => {
      unregisterDockSlot(sessionId, el);
    };
  }, [sessionId, registerDockSlot, unregisterDockSlot]);

  const isMinimizedHere = Boolean(
    activeMeeting &&
    String(activeMeeting.sessionId) === String(sessionId) &&
    viewMode !== 'docked'
  );

  return (
    <div
      ref={slotRef}
      data-meeting-dock-slot={sessionId || ''}
      className={`relative rounded-3xl overflow-hidden bg-[#080d14] border border-slate-800 ${className}`}
    >
      {isMinimizedHere && (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white gap-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Video className="w-7 h-7" />
          </div>
          <p className="text-sm sm:text-base font-bold">
            {isRtl ? 'الحصة تعمل حالياً في النافذة العائمة' : 'Meeting is running in the floating window'}
          </p>
          <p className="text-xs text-slate-400 max-w-sm">
            {isRtl
              ? 'يمكنك إرجاع شاشة الحصة هنا في أي وقت بدون قطع الاتصال.'
              : 'You can return the video stream here anytime without disconnecting.'}
          </p>
          <button
            type="button"
            onClick={expandMeeting}
            className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0f7a6c] hover:bg-[#0c6156] text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
            <span>{isRtl ? 'إرجاع الفيديو هنا' : 'Dock Video Here'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
