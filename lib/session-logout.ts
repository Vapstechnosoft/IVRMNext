'use client';

import { AUTH_ROUTES } from '@/constants/routes';

export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes (1800 seconds)
export const LAST_ACTIVITY_STORAGE_KEY = 'vaps_last_activity_at';

let isRedirectingToSignIn = false;

export const AUTH_PUBLIC_PATHS = [
    AUTH_ROUTES.SIGN_IN,
    AUTH_ROUTES.FORGOT_PASSWORD,
    AUTH_ROUTES.TERMS,
    '/alumni-registration',
    '/school-admin/login',
    '/admission/preadmission/transactions/application-form/payment/'
];

export function isAuthOrPublicPath(pathname: string): boolean {
    if (!pathname) return false;
    return AUTH_PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`) || pathname.startsWith(path));
}

export function isInactivityExpired(): boolean {
    if (typeof window === 'undefined') return false;
    if (isAuthOrPublicPath(window.location.pathname)) return false;
    try {
        const raw = localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
        if (!raw) return false;
        const lastActivity = Number(raw);
        return !Number.isNaN(lastActivity) && lastActivity > 0 && Date.now() - lastActivity >= INACTIVITY_TIMEOUT_MS;
    } catch {
        return false;
    }
}

export function clearClientSessionStorage(): void {
    if (typeof window === 'undefined') return;
    try {
        sessionStorage.removeItem('isLoggedIn');
        localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
        localStorage.removeItem('activeNavigation');
        localStorage.removeItem('moduleFilter');
    } catch {
        // Ignore storage access errors
    }
}

export async function logoutToLoginPage(showExpiredAlert = true, onBeforeRedirect?: () => void): Promise<void> {
    if (typeof window === 'undefined') return;
    if (isRedirectingToSignIn) return;
    if (isAuthOrPublicPath(window.location.pathname)) return;

    isRedirectingToSignIn = true;
    try {
        onBeforeRedirect?.();
        clearClientSessionStorage();
        const { signOut } = await import('next-auth/react');
        await signOut({ redirect: false });

        if (showExpiredAlert) {
            try {
                const Swal = (await import('sweetalert2')).default;
                await Swal.fire({
                    icon: 'warning',
                    title: 'Session Expired',
                    text: 'Your session has expired. Please log in again.',
                    confirmButtonText: 'OK',
                    timer: 3000,
                    timerProgressBar: true,
                    allowOutsideClick: false
                });
            } catch {
                // Ignore alert loading failures and still redirect
            }
        }
    } catch {
        // Always proceed to login page even if signOut call fails
    } finally {
        window.location.href = AUTH_ROUTES.SIGN_IN;
    }
}
