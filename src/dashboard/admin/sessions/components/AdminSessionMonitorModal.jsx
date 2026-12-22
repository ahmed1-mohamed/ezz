import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Radio,
  ShieldAlert,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/shared/context/useAuth.jsx'
import { useActiveMeeting } from '@/shared/context/useActiveMeeting.js'
import Spinner from '@/shared/components/Spinner'
import { adminSessionsApi } from '@/shared/services/api/adminSessionsApi'

export default function AdminSessionMonitorModal({ session, isOpen, onClose }) {
  const { i18n } = useTranslation()
  const { user } = useAuth()
  const { activeMeeting, startMeeting, expandMeeting } = useActiveMeeting()
  const isRtl = i18n?.language?.startsWith('ar') ?? true
  const adminDisplayName = (() => {
    if (!user) return isRtl ? 'إدارة منارة العز (مراقبة)' : 'Manarat Al-Ezz Supervisor';
    if (typeof user.name === 'object' && user.name !== null) {
      return (isRtl ? user.name.ar || user.name.en : user.name.en || user.name.ar) || '';
    }
    return user.name || user.fullName || '';
  })();
  const finalAdminName = adminDisplayName
    ? `${adminDisplayName} ${isRtl ? '(إدارة)' : '(Admin)'}`
    : (isRtl ? 'إدارة منارة العز (مراقبة)' : 'Manarat Al-Ezz Supervisor');
  const finalAdminEmail = user?.email || 'manartalezzacademy1@gmail.com';
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)

  useEffect(() => {
    if (!isOpen || !session?.id) return
    if (
      activeMeeting?.portal === 'admin' &&
      String(activeMeeting.sessionId) === String(session.id)
    ) {
      expandMeeting()
      onClose?.()
      return
    }
    let isCancelled = false
    const loadMonitorPayload = async () => {
      setIsLoading(true)
      setFetchError(null)
      try {
        const res = await adminSessionsApi.fetchMonitorJoinData(session.id)
        if (isCancelled) return
        if (res.success && res.data) {
          const monitorData = res.data
          const resolvedJoinUrl =
            (typeof monitorData === 'string' && monitorData.startsWith('http') ? monitorData : null) ||
            monitorData?.joinUrl ||
            monitorData?.join_url ||
            monitorData?.url ||
            monitorData?.link ||
            monitorData?.startUrl ||
            monitorData?.start_url ||
            monitorData?.zoomJoinUrl ||
            monitorData?.data?.joinUrl ||
            monitorData?.data?.join_url ||
            monitorData?.data?.url ||
            session?.zoomJoinUrl ||
            session?.joinUrl ||
            ''
          const resolvedMeetingId =
            monitorData?.meetingNumber ||
            monitorData?.meetingId ||
            monitorData?.meeting_id ||
            monitorData?.data?.meetingNumber ||
            monitorData?.data?.meetingId ||
            session?.zoomMeetingId ||
            ''
          const resolvedPasscode =
            monitorData?.password ||
            monitorData?.passcode ||
            monitorData?.pwd ||
            monitorData?.data?.password ||
            monitorData?.data?.passcode ||
            session?.zoomPasscode ||
            ''
          const resolvedSdkSignature =
            monitorData?.signature ||
            monitorData?.sdkSignature ||
            monitorData?.sdk_signature ||
            monitorData?.data?.signature ||
            ''
          const resolvedZak =
            monitorData?.zak ||
            monitorData?.zakToken ||
            monitorData?.zak_token ||
            monitorData?.data?.zak ||
            ''
          if (resolvedMeetingId || resolvedJoinUrl) {
            startMeeting({
              portal: 'admin',
              sessionId: session.id,
              session,
              meetingId: resolvedMeetingId,
              passcode: resolvedPasscode,
              role: 0,
              sdkSignature: resolvedSdkSignature,
              zakToken: resolvedZak,
              joinUrl: resolvedJoinUrl,
              leaveUrl: '/dashboard/admin/sessions',
              returnPath: '/dashboard/admin/sessions',
              userName: finalAdminName,
              userEmail: finalAdminEmail,
              sessionTitle: session.title || session.groupName || (isRtl ? 'حصة دراسية' : 'Session'),
              groupName: session.groupName || (isRtl ? 'مجموعة دراسية' : 'Study Group'),
              teacherName: session.teacher || '',
              studentsCount: session.studentsCount || 0,
              showExternalJoinButton: true,
            })
            onClose?.()
            return
          }
          setFetchError(isRtl ? 'لا يوجد رابط بث متاح لهذه الحصة حالياً.' : 'No live stream link available for this session.')
        } else {
          setFetchError(res.message || 'Waiting for live monitor connection')
        }
      } catch (err) {
        if (!isCancelled) setFetchError(err.message || 'Waiting for live monitor connection')
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }
    loadMonitorPayload()
    return () => {
      isCancelled = true
    }
  }, [isOpen, session, finalAdminName, finalAdminEmail, isRtl, activeMeeting?.portal, activeMeeting?.sessionId, startMeeting, expandMeeting, onClose])

  if (!isOpen || !session || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 w-screen h-screen min-h-screen z-[99999] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-fade-in"
    >
      <div className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950 text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Radio size={18} className="text-rose-400 animate-pulse shrink-0" />
            <h2 className="text-base font-black text-white truncate">
              {isRtl ? 'مراقبة وإشراف الحصة المباشرة' : 'Live Session Supervision'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={isRtl ? 'إغلاق المراقبة' : 'Close Monitor'}
            className="p-2 rounded-xl bg-slate-900 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 transition-colors border border-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="bg-slate-950 relative flex flex-col items-center justify-center p-10 min-h-[300px]">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 text-slate-300">
              <Spinner size="lg" />
              <p className="text-sm font-semibold animate-pulse">
                {isRtl ? 'جاري الاتصال بنظام المراقبة المباشرة...' : 'Connecting to live supervision stream...'}
              </p>
            </div>
          ) : (
            <div className="max-w-xl mx-auto text-center text-slate-200 space-y-5">
              <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
                <ShieldAlert size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-black text-white">
                  {isRtl ? 'مراقبة الحصة المباشرة' : 'Live Session Monitoring'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {isRtl
                    ? 'جاري تجهيز اتصال المراقبة المباشرة داخل المنصة.'
                    : 'The in-platform live monitoring connection is preparing.'}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-start space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">{isRtl ? 'المجموعة:' : 'Group:'}</span>
                  <span className="font-bold text-white">{session.groupName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">{isRtl ? 'المعلم:' : 'Teacher:'}</span>
                  <span className="font-bold text-amber-300">{session.teacher}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">{isRtl ? 'معرّف الحصة:' : 'Session ID:'}</span>
                  <span className="font-mono text-slate-300">{session.id}</span>
                </div>
              </div>
              {fetchError && (
                <div className="text-xs text-slate-500 font-mono">
                  {fetchError}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

