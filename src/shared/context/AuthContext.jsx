import { useCallback, useMemo, useState, useEffect, useRef } from 'react'
import { AuthContext, AuthActionsContext } from './AuthContextValue.jsx'
import api, { clearApiCache } from '@/shared/services/api/axiosConfig'
import { authApi } from '@/shared/services/api/authApi'
import { parentApi } from '@/shared/services/api/parentApi'
import useLocalStorage from '@/shared/hooks/useLocalStorage.jsx'
import { getCookie, setCookie, deleteCookie } from '@/shared/utils/cookieUtils.js'
import { sanitizeErrorMessage } from '@/shared/utils/errorHandler.js'

function readStoredUser() {
    try {
        const token = getCookie('access_token')
        if (!token) {
            deleteCookie('authUser')
            return null
        }
        const saved = getCookie('authUser')
        return saved ? (typeof saved === 'string' ? JSON.parse(saved) : saved) : null
    } catch (error) {
        console.error('Error parsing stored user:', error)
        return null
    }
}

function normalizeRole(roleStr) {
    if (!roleStr) return 'Parent';
    let target = roleStr;
    if (typeof target === 'object' && target !== null) {
        target = target.name || target.role || target.slug || target.key || 'Parent';
    }
    if (typeof target !== 'string') return 'Parent';
    const r = target.toLowerCase();
    if (r === 'super_admin' || r === 'superadmin') return 'super_admin';
    if (r.includes('admin')) return 'Admin';
    if (r.includes('manager') || r.includes('supervisor')) return 'Manager';
    if (r.includes('teach') || r.includes('معلم') || r.includes('استاذ')) return 'Teacher';
    if (r.includes('stud') || r.includes('طالب') || r.includes('تلميذ')) return 'Student';
    if (r.includes('parent') || r.includes('guard') || r.includes('wali') || r.includes('ولي') || r.includes('أمر')) return 'Parent';
    return target.charAt(0).toUpperCase() + target.slice(1).toLowerCase();
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => readStoredUser())
    const [loading, setLoading] = useState(false)
    const [theme, setTheme] = useLocalStorage('theme', 'light')
    const refreshProfile = useCallback(async (baseUser, cookieDays = 7) => {
        try {
            const res = await api.get('/api/v1/profile');
            const data = res.data?.data || res.data;
            if (data) {
                const updated = {
                    ...baseUser,
                    name: data.name || baseUser.name,
                    image: data.image || data.avatar || data.photo || data.photoUrl || baseUser.image,
                    avatar: data.avatar || data.image || data.photo || data.photoUrl || baseUser.avatar,
                    email: data.email || baseUser.email,
                    role: data.role ? normalizeRole(data.role) : baseUser.role,
                    permission: data.permission || baseUser.permission || null,
                    permissionId: data.permissionId || data.permission?.id || data.permission?._id || (typeof data.permission === 'string' ? data.permission : (baseUser.permissionId || null)),
                    permissions: data.permissions || data.permission?.permissions || data.permission?.keys || baseUser.permissions || null,
                    isGoogleLinked: Boolean(data.googleId || data.isGoogleLinked || baseUser.isGoogleLinked),
                    googleId: data.googleId || baseUser.googleId || null,
                    isImpersonated: Boolean(data.isImpersonated ?? baseUser.isImpersonated),
                    impersonatedByParentId: data.impersonatedByParentId ?? baseUser.impersonatedByParentId ?? null
                };
                setUser(updated);
                setCookie('authUser', updated, cookieDays);
                return updated;
            }
        } catch (err) {
            console.error("Error fetching latest profile:", err);
        }
        return baseUser;
    }, []);
    const refreshedTokenRef = useRef(null);
    useEffect(() => {
        const token = getCookie('access_token');
        if (token && user && refreshedTokenRef.current !== token) {
            refreshedTokenRef.current = token;
            Promise.resolve().then(() => refreshProfile(user));
        }
    }, [refreshProfile, user]);
    const login = useCallback(async (email, password, remember) => {
        setLoading(true)
        try {
            const res = await api.post('/api/v1/auth/login', {
                email: email.trim(),
                password: password
            }, { skipGlobalErrorToast: true })
            const data = res.data?.data || res.data
            const accessToken = res.data?.token || res.data?.accessToken || res.data?.access_token || data?.token || data?.accessToken || data?.access_token
            const refreshToken = res.data?.refresh_token || res.data?.refreshToken || data?.refresh_token || data?.refreshToken
            const cookieDays = remember ? 7 : null
            if (accessToken) setCookie('access_token', accessToken, cookieDays)
            if (refreshToken) setCookie('refresh_token', refreshToken, cookieDays)
            try {
                sessionStorage.clear()
            } catch (err) {
                void err;
            }
            const userDetails = data.user || data
            let authUser = {
                id: userDetails.id || 1,
                name: userDetails.name || 'User',
                email: userDetails.email || email,
                role: normalizeRole(userDetails.role),
                image: userDetails.image || userDetails.avatar || userDetails.photo || userDetails.photoUrl || null,
                avatar: userDetails.avatar || userDetails.image || userDetails.photo || userDetails.photoUrl || null,
                permission: userDetails.permission || null,
                permissionId: userDetails.permissionId || userDetails.permission?.id || userDetails.permission?._id || (typeof userDetails.permission === 'string' ? userDetails.permission : null),
                permissions: userDetails.permissions || userDetails.permission?.permissions || userDetails.permission?.keys || null,
            }
            setUser(authUser)
            setCookie('authUser', authUser, cookieDays)
            const fullProfile = await refreshProfile(authUser, cookieDays)
            if (fullProfile) authUser = fullProfile
            setLoading(false)
            return authUser
        } catch (error) {
            setLoading(false)
            const isArabic = (localStorage.getItem('appLanguage') || 'ar') === 'ar'
            const status = error.response?.status
            const data = error.response?.data
            const rawMsg = (Array.isArray(data?.message) ? data.message[0] : data?.message) || data?.error || error.message
            const safeMsg = sanitizeErrorMessage(rawMsg, status, isArabic)
            const err = new Error(safeMsg, { cause: error })
            err.response = error.response
            err.status = status
            err._isServerError = error._isServerError
            throw err
        }
    }, [refreshProfile])
    const signup = useCallback(async (signupData) => {
        setLoading(true)
        try {
            const res = await api.post('/api/v1/auth/signup', signupData, { skipGlobalErrorToast: true })
            const data = res.data?.data || res.data
            const accessToken = res.data?.token || res.data?.accessToken || res.data?.access_token || data?.token || data?.accessToken || data?.access_token
            const refreshToken = res.data?.refresh_token || res.data?.refreshToken || data?.refresh_token || data?.refreshToken
            if (accessToken) setCookie('access_token', accessToken, 7)
            if (refreshToken) setCookie('refresh_token', refreshToken, 7)
            const userDetails = data.user || data
            let authUser = {
                id: userDetails.id || userDetails._id || 1,
                name: signupData.name || userDetails.name || 'User',
                email: userDetails.email || signupData.email,
                role: normalizeRole(userDetails.role || 'Student'),
                image: userDetails.image || userDetails.avatar || null,
                avatar: userDetails.avatar || userDetails.image || null,
            }
            setUser(authUser)
            setCookie('authUser', authUser, 7)
            try {
                const fullProfile = await refreshProfile(authUser, 7)
                if (fullProfile) authUser = fullProfile
            } catch (err) {
                void err;
            }
            setLoading(false)
            return authUser
        } catch (error) {
            setLoading(false)
            const isArabic = (localStorage.getItem('appLanguage') || 'ar') === 'ar'
            const status = error.response?.status
            const data = error.response?.data
            const rawMsg = (Array.isArray(data?.message) ? data.message[0] : data?.message) || data?.error || error.message
            const safeMsg = sanitizeErrorMessage(rawMsg, status, isArabic)
            const err = new Error(safeMsg, { cause: error })
            err.response = error.response
            err.status = status
            err._isServerError = error._isServerError
            throw err
        }
    }, [refreshProfile])
    const loginWithGoogle = useCallback(async (googlePayload) => {
        setLoading(true);
        try {
            const googleId = typeof googlePayload === 'string'
                ? googlePayload
                : (googlePayload?.googleId || googlePayload?.sub);
            /* Temporarily disabled Access Token flow:
            const googleAccessToken = typeof googlePayload === 'string' ? googlePayload : googlePayload?.accessToken;
            const responseData = await authApi.googleLogin({ accessToken: googleAccessToken });
            */
            const responseData = await authApi.googleLogin({ googleId });
            const data = responseData?.data || responseData;
            const accessToken = responseData?.token || responseData?.accessToken || responseData?.access_token || data?.token || data?.accessToken || data?.access_token;
            const refreshToken = responseData?.refresh_token || responseData?.refreshToken || data?.refresh_token || data?.refreshToken;
            if (accessToken) setCookie('access_token', accessToken, 7);
            if (refreshToken) setCookie('refresh_token', refreshToken, 7);
            try {
                sessionStorage.clear();
            } catch (err) {
                void err;
            }
            const userDetails = data.user || data;
            let authUser = {
                id: userDetails.id || userDetails._id || 1,
                name: userDetails.name || 'User',
                email: userDetails.email || '',
                role: normalizeRole(userDetails.role),
                image: userDetails.image || userDetails.avatar || userDetails.photo || null,
                avatar: userDetails.avatar || userDetails.image || userDetails.photo || null,
                permission: userDetails.permission || null,
                permissionId: userDetails.permissionId || userDetails.permission?.id || userDetails.permission?._id || (typeof userDetails.permission === 'string' ? userDetails.permission : null),
                permissions: userDetails.permissions || userDetails.permission?.permissions || userDetails.permission?.keys || null,
                isGoogleLinked: true,
                googleId: userDetails.googleId || null,
            };
            setUser(authUser);
            setCookie('authUser', authUser, 7);
            const fullProfile = await refreshProfile(authUser, 7);
            if (fullProfile) authUser = fullProfile;
            setLoading(false);
            return authUser;
        } catch (error) {
            setLoading(false);
            const isArabic = (localStorage.getItem('appLanguage') || 'ar') === 'ar';
            const status = error.response?.status;
            const data = error.response?.data;
            const rawMsg = (Array.isArray(data?.message) ? data.message[0] : data?.message) || data?.error || error.message;
            const safeMsg = sanitizeErrorMessage(rawMsg, status, isArabic);
            throw new Error(safeMsg, { cause: error });
        }
    }, [refreshProfile]);
    const linkGoogle = useCallback(async (googlePayload) => {
        const googleId = typeof googlePayload === 'string'
            ? googlePayload
            : (googlePayload?.googleId || googlePayload?.sub);
        /* Temporarily disabled Access Token flow:
        const accessToken = typeof googlePayload === 'string' ? googlePayload : googlePayload?.accessToken;
        const res = await authApi.linkGoogle({ accessToken });
        */
        const res = await authApi.linkGoogle({ googleId });
        if (user) {
            const updated = { ...user, isGoogleLinked: true, googleId };
            setUser(updated);
            setCookie('authUser', updated, 7);
            await refreshProfile(updated, 7);
        }
        return res;
    }, [user, refreshProfile]);
    const unlinkGoogle = useCallback(async () => {
        const res = await authApi.unlinkGoogle();
        if (user) {
            const updated = { ...user, isGoogleLinked: false, googleId: null };
            setUser(updated);
            setCookie('authUser', updated, 7);
            await refreshProfile(updated, 7);
        }
        return res;
    }, [user, refreshProfile]);
    const logout = useCallback(async (options = {}) => {
        const redirectPath = (typeof options === 'string')
            ? options
            : (options && typeof options.redirectPath === 'string' ? options.redirectPath : '/login')
        try {
            await authApi.logout()
        } catch (err) {
            console.warn('API logout error:', err)
        } finally {
            setUser(null)
            deleteCookie('authUser')
            deleteCookie('access_token')
            deleteCookie('refresh_token')
            if (api?.defaults?.headers?.common) {
                delete api.defaults.headers.common['Authorization']
            }
            try {
                localStorage.removeItem('access_token')
                localStorage.removeItem('refresh_token')
                localStorage.removeItem('authUser')
            } catch (err) {
                void err;
            }
            try {
                sessionStorage.clear();
            } catch (err) {
                void err;
            }
            if (redirectPath && typeof redirectPath === 'string') {
                window.location.href = redirectPath
            }
        }
    }, [])
    const updateUser = useCallback((newData) => {
        setUser((prev) => {
            if (!prev) return prev;
            const updated = { ...prev, ...newData };
            setCookie('authUser', updated, 7);
            return updated;
        });
    }, []);
    const impersonateStudent = useCallback(async (studentId) => {
        const res = await parentApi.impersonateStudent(studentId);
        const accessToken = res?.token || res?.accessToken || res?.data?.token;
        const studentInfo = res?.data || {};
        clearApiCache();
        try {
            sessionStorage.clear();
        } catch (err) {
            void err;
        }
        if (accessToken) {
            setCookie('access_token', accessToken, 7);
            if (api?.defaults?.headers?.common) {
                api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
            }
            try {
                localStorage.setItem('access_token', accessToken);
            } catch (err) {
                void err;
            }
        }
        let studentUser = {
            id: studentInfo.id || studentInfo.student_id || studentId,
            student_id: studentInfo.student_id || studentId,
            name: studentInfo.name || 'Student',
            email: studentInfo.email || '',
            role: normalizeRole(studentInfo.role || 'Student'),
            image: studentInfo.image || null,
            avatar: studentInfo.image || null,
            isImpersonated: true,
            impersonatedByParentId: studentInfo.impersonatedByParentId || user?.id || null,
        };
        refreshedTokenRef.current = accessToken || null;
        setUser(studentUser);
        setCookie('authUser', studentUser, 7);
        const fullProfile = await refreshProfile(studentUser, 7);
        if (fullProfile) studentUser = fullProfile;
        return studentUser;
    }, [refreshProfile, user?.id]);
    const switchBackToParent = useCallback(async () => {
        const res = await parentApi.switchBackToParent();
        const accessToken = res?.accessToken || res?.token || res?.data?.accessToken;
        const refreshToken = res?.refreshToken || res?.refresh_token || res?.data?.refreshToken;
        const userDetails = res?.data?.user || res?.data || {};
        clearApiCache();
        try {
            sessionStorage.clear();
        } catch (err) {
            void err;
        }
        if (accessToken) {
            setCookie('access_token', accessToken, 7);
            if (api?.defaults?.headers?.common) {
                api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
            }
            try {
                localStorage.setItem('access_token', accessToken);
            } catch (err) {
                void err;
            }
        }
        if (refreshToken) {
            setCookie('refresh_token', refreshToken, 7);
            try {
                localStorage.setItem('refresh_token', refreshToken);
            } catch (err) {
                void err;
            }
        }
        let parentUser = {
            id: userDetails.id || userDetails._id || user?.impersonatedByParentId || 1,
            name: userDetails.name || 'Parent',
            email: userDetails.email || '',
            role: normalizeRole(userDetails.role || 'Parent'),
            image: userDetails.image || userDetails.avatar || userDetails.photo || userDetails.photoUrl || null,
            avatar: userDetails.avatar || userDetails.image || userDetails.photo || userDetails.photoUrl || null,
            isImpersonated: false,
            impersonatedByParentId: null,
        };
        refreshedTokenRef.current = accessToken || null;
        setUser(parentUser);
        setCookie('authUser', parentUser, 7);
        const fullProfile = await refreshProfile(parentUser, 7);
        if (fullProfile) parentUser = fullProfile;
        return parentUser;
    }, [refreshProfile, user?.impersonatedByParentId]);
    const toggleTheme = useCallback(() => {
        setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
    }, [setTheme])
    const userValue = useMemo(
        () => ({ user, loading }),
        [user, loading],
    )
    const actionsValue = useMemo(
        () => ({ login, signup, loginWithGoogle, linkGoogle, unlinkGoogle, logout, updateUser, impersonateStudent, switchBackToParent, theme, toggleTheme, setTheme }),
        [login, signup, loginWithGoogle, linkGoogle, unlinkGoogle, logout, updateUser, impersonateStudent, switchBackToParent, theme, toggleTheme, setTheme],
    )
    return (
        <AuthContext.Provider value={userValue}>
            <AuthActionsContext.Provider value={actionsValue}>
                {children}
            </AuthActionsContext.Provider>
        </AuthContext.Provider>
    )
}
